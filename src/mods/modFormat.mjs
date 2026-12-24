// Copied from marineverse-frontend/src/globe3d/mods/modFormat.mjs by scripts/copy-mods.mjs. Change it there.
import { readImages } from './modImages.mjs';
import { PLACES } from './modPlaces.mjs';
import { readWidgets, WIDGET_PREFIX } from './modWidgets.mjs';

// A mod of the Globe boat's 3D view: what is shown, where and how big (layout), its look (css), shortcuts (keys), a script, images, and instruments
// it adds (widgets). It is kept in this
// browser (modStore.mjs) and shared as one text (modToText, modFromText). css, keys and script stay as the person wrote them; what is not
// allowed in them is left out when they are used: modCss.mjs, readKeys, modScript.mjs, modImages.mjs, modWidgets.mjs.

// data-part in the view's markup: these names are what mods are written against, so they stay
export const MOD_PARTS = ['boat-card', 'clock', 'races', 'camera', 'camera-hint', 'photo', 'fullscreen', 'instruments', 'motor', 'anchor', 'sails', 'helm', 'joystick', 'minimap'];
// Those of the mod itself, too: the part "widget-compass" is "compass" of its widgets.json
export const isPart = id => MOD_PARTS.includes(id) || (id.startsWith(WIDGET_PREFIX) && /^[a-z0-9-]{1,40}$/.test(id));
// data-reading: what the instruments can show, in the bar and after a click
export const MOD_READINGS = ['hdg', 'stw', 'cog', 'sog', 'awa', 'aws', 'twa', 'tws', 'twd', 'point-of-sail', 'current', 'sails', 'anchor', 'motor', 'battery', 'land', 'port', 'waypoint', 'fps'];
export const MOD_SCREENS = ['desktop', 'phone'];
// The view's own phone breakpoint (ViewerControls.module.scss, SailingHud.module.scss)
export const PHONE_MAX_WIDTH = 700;
export const MOD_SIZE = { min: 0.5, max: 3, step: 0.1 };
export const MOD_FILES = ['layout.json', 'style.css', 'keys.json', 'script.js', 'images.json', 'widgets.json'];
const MAX_CHARACTERS = 60000;
const MAX_KEYS = 60;

// The view as it is without a mod
export const defaultScreen = () => ({ bar: ['hdg', 'sog', 'awa'], details: MOD_READINGS.filter(id => id !== 'sails'), sizes: {}, parts: {} });
export const defaultLayout = () => ({ desktop: defaultScreen(), phone: defaultScreen() });
export const emptyMod = () => ({ name: '', layout: defaultLayout(), css: '', keys: '', script: '', images: '', widgets: '', scriptMaySail: false, imageHosts: [] });
// scriptMaySail and imageHosts (sites its images may come from) are what the person allowed: they are not part of what is shared

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const readSize = value => (Number.isFinite(value) ? Math.round(Math.min(MOD_SIZE.max, Math.max(MOD_SIZE.min, value)) * 100) / 100 : 1);
const isWidth = value => Number.isFinite(value) && value > 0 && value <= 10000;
const readMove = move => (Array.isArray(move) && move.length === 2 && move.every(value => Number.isFinite(value) && Math.abs(value) <= 5000) ? move.map(Math.round) : null);

// Only what a layout can say, whatever it is given. problems: what was left out, for the person who wrote it
export function readLayout(given, problems = []) {
  const readScreen = (screen, name) => {
    const base = defaultScreen();
    if (screen === undefined) return base;
    if (!isObject(screen)) { problems.push(`layout.json: "${name}" must be an object.`); return base; }
    const list = (key) => {
      if (screen[key] === undefined) return base[key];
      if (!Array.isArray(screen[key])) { problems.push(`layout.json: ${name}.${key} must be a list.`); return base[key]; }
      const unknown = screen[key].filter(id => !MOD_READINGS.includes(id));
      if (unknown.length) problems.push(`layout.json: ${name}.${key} has unknown readings: ${unknown.map(id => String(id).slice(0, 30)).join(', ')}.`);
      return [...new Set(screen[key].filter(id => MOD_READINGS.includes(id)))];
    };
    const sizes = Object.fromEntries(Object.entries(isObject(screen.sizes) ? screen.sizes : {}).filter(([id]) => MOD_READINGS.includes(id)).map(([id, size]) => [id, readSize(size)]).filter(([, size]) => size !== 1));
    const parts = {};
    for (const [id, part] of Object.entries(isObject(screen.parts) ? screen.parts : {})) {
      if (!isPart(id) || !isObject(part)) { problems.push(`layout.json: ${name}.parts has no part "${id.slice(0, 30)}".`); continue; }
      const kept = { ...(part.hidden === true && { hidden: true }), ...(isWidth(part.minWidth) && { minWidth: Math.round(part.minWidth) }), ...(isWidth(part.maxWidth) && { maxWidth: Math.round(part.maxWidth) }),
        ...(readSize(part.size) !== 1 && { size: readSize(part.size) }), ...(PLACES.includes(part.at) && { at: part.at }), ...(readMove(part.move) && { move: readMove(part.move) }) };
      if (part.at !== undefined && !kept.at) problems.push(`layout.json: "at" of ${name}.parts.${id} can be ${PLACES.join(', ')}.`);
      if (Object.keys(kept).length) parts[id] = kept;
    }
    return { bar: list('bar'), details: list('details'), sizes, parts };
  };
  if (!isObject(given)) { if (given !== undefined) problems.push('layout.json must be an object with "desktop" and "phone".'); return defaultLayout(); }
  return { desktop: readScreen(given.desktop, 'desktop'), phone: readScreen(given.phone, 'phone') };
}

// ---------- Commands: what a shortcut or a script may do ----------

// Those of the website console that sail the boat (src/utils/console/commands/globe-boat-page.mjs), with its checks of who may
const SAILING = ['tack', 'gybe', 'jibe', 'set-heading', 'set-wind-angle', 'raise-sails', 'lower-sails', 'set-sails', 'start-motor', 'stop-motor', 'set-throttle', 'drop-anchor', 'set-rode', 'retrieve-anchor', 'set-steering'];
// Actions of the view that already have a key: held as long as the key is
export const HELD_KEYS = { 'steer left': ['KeyA', 'a'], 'steer right': ['KeyD', 'd'], 'look left': ['KeyY', 'y'], 'look right': ['KeyI', 'i'], 'look behind': ['KeyJ', 'j'], 'look up': ['KeyU', 'u'], 'camera next': ['KeyV', 'v'] };
export const MOD_PANELS = { instruments: 'hud', motor: 'motor', anchor: 'anchor', sails: 'sails', steering: 'steering', brightness: 'brightness' };

// What a line does: { kind: 'sail' | 'camera', line } | { kind: 'held', key } | { kind: 'part', verb, part } | { kind: 'open', panel } | { kind: 'fullscreen' } |
// { kind: 'script', event } | { kind: 'none' }, or null when a mod may not do it
export function readCommand(given) {
  if (typeof given !== 'string' || given.length > 100) return null;
  const line = given.trim().replace(/\s+/g, ' ');
  if (line === '' || line === 'nothing') return { kind: 'none' };
  // One plain command: nothing that joins, pipes, quotes or saves
  if (!/^[a-z][a-z0-9 .-]*$/i.test(line)) return null;
  if (Object.hasOwn(HELD_KEYS, line)) return { kind: 'held', key: HELD_KEYS[line] };
  const [verb, ...rest] = line.split(' ');
  const about = rest.join(' ');
  if (['show', 'hide', 'toggle'].includes(verb)) return isPart(about) ? { kind: 'part', verb, part: about } : null;
  if (verb === 'open') return Object.hasOwn(MOD_PANELS, about) ? { kind: 'open', panel: MOD_PANELS[about] } : null;
  if (line === 'fullscreen') return { kind: 'fullscreen' };
  if (verb === 'script') return /^[a-z0-9-]{1,30}$/i.test(about) ? { kind: 'script', event: about } : null;
  if (verb === 'camera') return ['follow', 'first-person', 'orbit'].includes(about) ? { kind: 'camera', line } : null;
  return SAILING.includes(verb) ? { kind: 'sail', line } : null;
}

// Not for a mod: they leave dialogs, move the focus or open the console, and Shift+M always turns the mod on or off
const KEY_NAME = /^(shift\+)?([a-z0-9]|space|arrow(up|down|left|right)|[-=[\];',./\\])$/;
export const MOD_SWITCH_KEY = 'shift+m';

// The name of a pressed key, as in keys.json. Letters by what they type, so AZERTY works, and by place where the keyboard types no Latin letters
export function keyName(event) {
  const typed = event.key === ' ' ? 'space' : String(event.key).toLowerCase();
  const digit = /^Digit(\d)$/.exec(event.code)?.[1];
  const place = /^Key([A-Z])$/.exec(event.code)?.[1].toLowerCase();
  const name = digit ?? (/^[a-z]$/.test(typed) ? typed : place ?? typed);
  return `${event.shiftKey ? 'shift+' : ''}${name}`;
}

// keys.json: { "t": "tack" }. { keys: Map of key name to what it does, problems }
export function readKeys(text) {
  const keys = new Map();
  if (!text.trim()) return { keys, problems: [] };
  let given;
  try { given = JSON.parse(text); } catch (error) { return { keys, problems: [`keys.json: ${error.message}. Look for a missing quote, or a comma after the last line.`] }; }
  if (!isObject(given)) return { keys, problems: ['keys.json must look like { "t": "tack" }.'] };
  const problems = [];
  for (const [key, line] of Object.entries(given).slice(0, MAX_KEYS)) {
    const name = key.trim().toLowerCase();
    const command = readCommand(line);
    if (name === MOD_SWITCH_KEY || !KEY_NAME.test(name)) problems.push(`keys.json: "${key.slice(0, 30)}" can't be a shortcut.`);
    else if (!command) problems.push(`keys.json: "${String(line).slice(0, 60)}" is not something a mod can do.`);
    else keys.set(name, command);
  }
  return { keys, problems };
}

// ---------- As one text ----------

// What starts with this line is a whole mod: files it doesn't have are empty. Without it, as in an answer of an AI, they stay as they are
const HEADER = 'MarineVerse mod 1';
const oneLine = text => String(text).replace(/[^\p{L}\p{N}\p{P}\p{Zs}\p{S}]/gu, '').trim().slice(0, 60);

export function modToText(mod) {
  const files = { 'layout.json': JSON.stringify(mod.layout, null, 2), 'style.css': mod.css, 'keys.json': mod.keys, 'script.js': mod.script, 'images.json': mod.images, 'widgets.json': mod.widgets };
  return [`${HEADER}: ${oneLine(mod.name) || 'My mod'}`, ...MOD_FILES.filter(name => files[name].trim()).map(name => `=== ${name}\n${files[name].trim()}`)].join('\n\n') + '\n';
}

// { mod, files: the names it had, problems: what is left out, error: why it is no mod }. before: the mod it changes, when it isn't a whole one. A script from outside never brings along that it may sail the boat
export function modFromText(text, mine = emptyMod()) {
  if (text.length > MAX_CHARACTERS) return { error: 'tooLong' };
  const parts = text.replace(/\r\n?/g, '\n').split(/^===\s*([\w.-]+)[ =]*$/m);
  const found = {};
  const problems = [];
  for (let at = 1; at < parts.length; at += 2) {
    const name = parts[at].toLowerCase();
    // Chats put files in ``` fences
    if (MOD_FILES.includes(name)) found[name] = parts[at + 1].replace(/^\s*```[^\n]*\n/, '').replace(/\n```[\s\S]*$/, '\n').trim();
    else problems.push(`"${name.slice(0, 40)}" is not a file of a mod.`);
  }
  const name = /^.*MarineVerse mod \d+:(.*)$/m.exec(parts[0])?.[1];
  const before = name === undefined ? mine : { ...emptyMod(), imageHosts: mine.imageHosts, ...(found['script.js'] === mine.script.trim() && { script: mine.script, scriptMaySail: mine.scriptMaySail }) };
  const files = MOD_FILES.filter(file => Object.hasOwn(found, file));
  if (!files.length) return { error: 'noMod' };
  let layout = before.layout;
  if (found['layout.json'] !== undefined) {
    try { layout = readLayout(JSON.parse(found['layout.json']), problems); } catch (error) { problems.push(`layout.json: ${error.message}`); }
  }
  problems.push(...readKeys(found['keys.json'] ?? '').problems, ...readImages(found['images.json'] ?? '').problems, ...readWidgets(found['widgets.json'] ?? '').problems);
  return {
    files, problems,
    mod: { name: name === undefined ? before.name : oneLine(name), layout, css: found['style.css'] ?? before.css, keys: found['keys.json'] ?? before.keys, script: found['script.js'] ?? before.script,
      images: found['images.json'] ?? before.images, widgets: found['widgets.json'] ?? before.widgets, imageHosts: before.imageHosts,
      scriptMaySail: found['script.js'] === undefined || found['script.js'] === before.script.trim() ? before.scriptMaySail : false },
  };
}

// What was kept in this browser, whatever is in it
export function readMod(given) {
  const text = value => (typeof value === 'string' ? value.slice(0, MAX_CHARACTERS) : '');
  if (!isObject(given)) return emptyMod();
  return { name: oneLine(text(given.name)), layout: readLayout(isObject(given.layout) ? given.layout : undefined), css: text(given.css), keys: text(given.keys), script: text(given.script), images: text(given.images), widgets: text(given.widgets),
    scriptMaySail: given.scriptMaySail === true, imageHosts: (Array.isArray(given.imageHosts) ? given.imageHosts : []).filter(host => typeof host === 'string') };
}
