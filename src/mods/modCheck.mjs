// Copied from marineverse-frontend/src/globe3d/mods/modCheck.mjs by scripts/copy-mods.mjs. Change it there.
import { compileModCss, selectorsWithoutUse } from './modCss.mjs';
import { HELD_KEYS, readCommand, readKeys } from './modFormat.mjs';
import { hostsOf, readImages } from './modImages.mjs';
import { readPicture } from './modPicture.mjs';
import { checkShader } from './modShader.mjs';
import { readWidgets } from './modWidgets.mjs';

// Looks a mod over before it is used: what of it is left out, and what someone should know who got it from another person. In English, as the console's texts

// Not there for a script. It can do no harm by trying, but who does so wanted something else than a look
const MISSING = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|importScripts|localStorage|sessionStorage|indexedDB|document|window|parent|cookie|navigator|eval|Function|postMessage|Worker|SharedWorker|WebTransport|BroadcastChannel|self|globalThis)\b/g;
const withoutTexts = code => code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\$]|\$(?!\{))*`/g, ' ');

// Whether a script asks for a command that sails the boat, as far as its text tells
export const scriptSails = code => [...code.matchAll(/\bcommand\(\s*['"`]([^'"`]*)/g)].some(([, line]) => readCommand(line.replace(/\$\{[^}]*\}/g, '1'))?.kind === 'sail')
  // One that puts its words together, or gets at it another way, may. A button's { command: 'tack' } is pressed by the person
  || /\bcommand\b(?!\(\s*['"`][^'"`$]*['"`]\s*\))/.test(withoutTexts(code).replace(/\bcommand(?:\(\s*\)|\s*:\s*(?=[,}]))/g, '')) || /\[\s*['"`]command/.test(code);

export function scriptWarnings(code) {
  const missing = [...new Set([...withoutTexts(code).matchAll(MISSING)].map(([word]) => word))];
  return [
    ...(missing.length ? [`script.js uses ${missing.join(', ')}, which a mod doesn't have: it can't reach the page, the internet or your login. If someone sent you this mod, ask why.`] : []),
    ...(scriptSails(code) ? ['script.js wants to sail your boat. It can only do so if you allow it.'] : []),
  ];
}

// Keys that sail the boat, and those that take the place of a key of the view
const OWN_KEYS = Object.values(HELD_KEYS).map(([, key]) => key);
export function keyWarnings(text) {
  const keys = [...readKeys(text).keys];
  const sailing = keys.filter(([, { kind }]) => kind === 'sail').map(([key, { line }]) => `${key} (${line})`);
  const taken = keys.map(([key]) => key).filter(key => OWN_KEYS.includes(key) || key.startsWith('arrow'));
  return [
    ...(sailing.length ? [`keys.json: these keys sail your boat: ${sailing.join(', ')}.`] : []),
    ...(taken.length ? [`keys.json: these take the place of keys of the view: ${taken.join(', ')}.`] : []),
  ];
}

// What to show of a mod that was pasted, before it is used. found: readShared's answer, with a mod. { problems, skipped: rules of its CSS, as compileModCss gives them, hosts: sites it wants images from }
export function checkShared({ mod, files, problems }) {
  return {
    problems: [...problems, ...(files.includes('keys.json') ? keyWarnings(mod.keys) : []), ...(files.includes('script.js') ? scriptWarnings(mod.script) : [])],
    skipped: files.includes('style.css') ? compileModCss(mod.css).skipped : [],
    hosts: files.includes('images.json') ? hostsOf(readImages(mod.images).images) : [],
  };
}

// Themes that a shortcut asks for and nothing in the mod knows
export function themeWarnings({ keys, layout, css, script }) {
  const names = [...readKeys(keys).keys.values()].filter(({ kind, name }) => kind === 'theme' && !['none', 'next'].includes(name)).map(({ name }) => name);
  return [...new Set(names)].filter(name => !layout.themes?.[name] && !`${css}${script}`.includes(name)).map(name => `keys.json: nothing changes with "theme ${name}". Say what it does in "themes" of layout.json, or in style.css with [data-theme="${name}"].`);
}

// What can be said of the shaders before a graphics card has seen them
export const shaderProblems = ({ glsl, wgsl }) => [...checkShader(glsl, 'glsl').problems, ...checkShader(wgsl, 'wgsl').problems];

// allowed: sites the person lets images come from
export function checkMod(mod, allowed = []) {
  const { skipped, selectors } = compileModCss(mod.css);
  const { images, problems } = readImages(mod.images);
  const waiting = hostsOf(images).filter(host => !allowed.includes(host));
  return [
    ...skipped.map(({ rule, reason }) => `style.css: left out "${rule}", ${reason === 'loads' ? 'because it loads from the web by itself. Put images in images.json.' : 'which is not allowed in a mod.'}`),
    ...selectorsWithoutUse(selectors).map(selector => `style.css: "${selector.slice(0, 80)}" finds nothing in the view as it is now.`),
    ...readKeys(mod.keys).problems, ...themeWarnings(mod), ...problems, ...readWidgets(mod.widgets).problems, ...scriptWarnings(mod.script), ...readPicture(mod.picture).problems, ...shaderProblems(mod),
    ...waiting.map(host => `images.json: images from ${host} load once the person allows that site, under Images in the mod editor.`),
  ];
}
