// Copied from marineverse-frontend/src/globe3d/mods/modWidgets.mjs by scripts/copy-mods.mjs. Change it there.
// Instruments a mod adds to the view: widgets.json, { "compass": { "use": "compass", "at": "bottom", "size": 220 } }. They are made by others (OpenBridge) and
// picked by us (openbridge/), so a mod only says which one, where, and what feeds it: names, numbers and choices that are checked here, never markup.
// Each is a part of the view, "widget-compass", so the layout and the CSS of a mod work on it as on ours. The code of the instruments is loaded with the first one.

import { PLACES } from './modPlaces.mjs';

const PRIORITY = ['regular', 'enhanced'];
// A number a mod may set, as text for the guide and for what is wrong. The instruments draw a tick for each interval of a scale and a digit for each they are told to,
// on the page's own thread: without bounds a mod could make it stand still
const number = (min, max) => ({ min, max, toString: () => `number from ${min} to ${max}` });
const whole = (min, max) => ({ min, max, whole: true, toString: () => `whole number from ${min} to ${max}` });
const INTERVAL = number(0.01, 100000);
const SCALE = { minValue: number(-100000, 100000), maxValue: number(-100000, 100000), primaryTickmarkInterval: INTERVAL, secondaryTickmarkInterval: INTERVAL };
const MAX_TICKS = 100; // of each kind on a scale

// What the instruments can take of what feeds them: a script's tile can say any number, and they count from one to another
const within = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = value => ((value % 360) + 360) % 360;
const beaufort = value => Math.round(within(value, 0, 12));
const onScale = (value, { minValue = 0, maxValue }) => within(value, minValue, maxValue);
const TAKES = { heading: wrap, courseOverGround: wrap, headingSetpoint: wrap, windFromDirection: wrap, currentWindFromDirection: wrap, currentFromDirection: wrap, vesselHeadingDeg: wrap,
  windSpeed: beaufort, currentWindSpeedBeaufort: beaufort, currentSpeed: value => Math.round(within(value, 0, 4)) }; // it has a picture for each

// tag: the element. shape: its height for a width of 1. main: without this value it shows as off. bind: what feeds its properties; of a list the first there is. set: what it starts with.
// options: what a mod may set. scale: which of them are its ends; a dial draws ticks from 0, wherever it starts. takes: as TAKES, of its own. about: for the guide
export const WIDGETS = {
  compass: { tag: 'obc-compass', shape: 1, main: 'heading', about: 'round compass with heading, course, wind and current',
    bind: { heading: 'hdg', courseOverGround: ['cog', 'hdg'], windFromDirection: 'twd', windSpeed: 'windForce', currentFromDirection: 'currentFrom', currentSpeed: 'currentKnots', headingSetpoint: 'setHeading' },
    set: { direction: 'headingUp', showLabels: true, priority: 'enhanced' }, options: { direction: ['northUp', 'headingUp', 'courseUp'], showLabels: 'boolean', tickmarksInside: 'boolean', priority: PRIORITY } },
  'compass-flat': { tag: 'obc-compass-flat', shape: 1 / 3, main: 'heading', about: 'heading and course on a strip', bind: { heading: 'hdg', courseOverGround: ['cog', 'hdg'] },
    set: { priority: 'enhanced' }, options: { minFOV: number(10, 180), tickInterval: number(5, 90), priority: PRIORITY } },
  'compass-sector': { tag: 'obc-compass-sector', shape: 1, main: 'heading', about: 'heading and course on an arc', bind: { heading: 'hdg', courseOverGround: ['cog', 'hdg'], headingSetpoint: 'setHeading' },
    set: { priority: 'enhanced', zoomToFitArc: true }, options: { minFOV: number(5, 180), tickmarksInside: 'boolean', zoomToFitArc: 'boolean', priority: PRIORITY } },
  wind: { tag: 'obc-wind', shape: 1, main: 'currentWindFromDirection', about: 'where the wind comes from, around the boat', bind: { currentWindFromDirection: 'twd', currentWindSpeedBeaufort: 'windForce', vesselHeadingDeg: 'hdg' }, set: {}, options: {} },
  'speed-gauge': { tag: 'obc-speed-gauge', shape: 1.12, main: 'speed', about: 'round speed gauge, whose readout says STW', bind: { speed: 'stw' }, set: { maxSpeed: 12, tickmarkInterval: 2, showLabels: true, showReadout: true, priority: 'enhanced' },
    scale: { min: 'minSpeed', max: 'maxSpeed', dial: true }, takes: { speed: value => within(value, -1000, 1000) },
    options: { minSpeed: number(-1000, 1000), maxSpeed: number(1, 1000), tickmarkInterval: INTERVAL, showLabels: 'boolean', showReadout: 'boolean', tickmarksInside: 'boolean', needleType: ['full', 'bar'], priority: PRIORITY } },
  gauge: { tag: 'obc-gauge-radial', shape: 1, main: 'value', about: 'round gauge for any reading', bind: { value: 'tws' }, set: { maxValue: 40, primaryTickmarkInterval: 10, secondaryTickmarkInterval: 5, showLabels: true, type: 'needle', priority: 'enhanced' },
    scale: { min: 'minValue', max: 'maxValue', dial: true }, takes: { value: onScale },
    options: { ...SCALE, maxValue: number(0.1, 100000), showLabels: 'boolean', tickmarksInside: 'boolean', type: ['filled', 'bar', 'needle'], priority: PRIORITY } },
  'gauge-horizontal': { tag: 'obc-gauge-horizontal', shape: 0.25, main: 'value', about: 'flat gauge for any reading', bind: { value: 'battery' }, set: { maxValue: 100, primaryTickmarkInterval: 50, secondaryTickmarkInterval: 10, side: 'bottom', fillMode: 'fill', priority: 'enhanced' },
    scale: { min: 'minValue', max: 'maxValue' }, takes: { value: onScale },
    options: { ...SCALE, side: ['top', 'bottom'], fillMode: ['fill', 'tint'], priority: PRIORITY } },
  'gauge-vertical': { tag: 'obc-gauge-vertical', shape: 3, main: 'value', about: 'upright gauge for any reading', bind: { value: 'stw' }, set: { maxValue: 12, primaryTickmarkInterval: 4, secondaryTickmarkInterval: 1, side: 'left', fillMode: 'fill', priority: 'enhanced' },
    scale: { min: 'minValue', max: 'maxValue' }, takes: { value: onScale },
    options: { ...SCALE, side: ['left', 'right'], fillMode: ['fill', 'tint'], priority: PRIORITY } },
  motor: { tag: 'obc-main-engine', shape: 2, main: 'thrust', about: 'the motor: its speed on the left, its thrust ahead or astern on the right, faint while it is off', bind: { thrust: 'throttle', speed: 'throttle' }, set: { priority: 'enhanced' },
    takes: { thrust: value => within(value, -100, 100), speed: value => within(value, 0, 100) }, options: { priority: PRIORITY } },
  readout: { tag: 'obc-instrument-field', shape: null, main: 'value', about: 'a number with its name', bind: { value: 'sog' }, set: { tag: 'SOG', unit: 'KN', fractionDigits: 1, maxDigits: 2, size: 'enhanced' },
    takes: { value: value => within(value, -100000, 100000) },
    options: { tag: 'text', unit: 'text', fractionDigits: whole(0, 4), maxDigits: whole(1, 8), showZeroPadding: 'boolean', horizontal: 'boolean', size: PRIORITY } },
};
export const WIDGET_PALETTES = ['day', 'dusk', 'night', 'bright'];
// The view's own controls are dark glass by day
export const paletteFor = palette => (palette === 'day' ? 'dusk' : palette);
const MAX_WIDGETS = 12;

const BEAUFORT = [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64];
// What can feed them, of the instruments' model (sailingHudModel). null: not known now
export const WIDGET_READINGS = {
  hdg: model => model.heading, setHeading: model => (model.turning ? model.setpoint : null), cog: model => model.cog, sog: model => model.sog, stw: model => model.stw,
  awa: model => model.awa, aws: model => model.aws, twa: model => model.twa, tws: model => model.tws, twd: model => model.twd,
  windForce: model => (model.tws === null ? null : BEAUFORT.filter(from => model.tws >= from).length),
  currentKnots: model => model.currentKts, currentTo: model => model.currentTo, currentFrom: model => (model.currentTo === null ? null : wrap(model.currentTo + 180)),
  throttle: model => (model.motor.on ? model.motor.throttle : null), battery: model => model.motor.battery, mainsail: model => model.sails.main * 100, jib: model => model.sails.jib * 100,
  landNm: model => model.landNm, portNm: model => model.portNm, waypointBearing: model => model.waypoint?.bearing ?? null, waypointNm: model => model.waypoint?.distanceNm ?? null,
  racePlace: model => model.race?.place ?? null, raceFinishNm: model => model.race?.finishNm ?? null, raceStartMinutes: model => model.race?.startMinutes ?? null,
  rode: model => model.anchor?.rode ?? 0, depth: model => model.anchor?.depth ?? null, fps: model => model.fps,
};

const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isNumber = (value, { min, max, whole: only }) => Number.isFinite(value) && value >= min && value <= max && (!only || Number.isInteger(value));
const fits = (value, kind) => (Array.isArray(kind) ? kind.includes(value) : kind === 'text' || kind === 'label' ? typeof value === 'string' && value.length <= (kind === 'text' ? 12 : 24) : isObject(kind) ? isNumber(value, kind) : typeof value === kind);
const isSource = source => typeof source === 'string' && (Object.hasOwn(WIDGET_READINGS, source) || /^x-[\w-]{1,30}$/.test(source));

// A scale goes up, and has no more ticks than fit, also with those we start with. What doesn't is taken out of set
function checkScale({ scale: { min, max, dial }, options, set: usual }, set, problem) {
  const now = name => set[name] ?? usual[name] ?? 0;
  const least = () => (dial ? Math.max(0, now(max)) - Math.min(0, now(min)) : now(max) - now(min)) / MAX_TICKS;
  const enough = () => `${Math.ceil(least() * 1000) / 1000} or more: a scale has up to ${MAX_TICKS} ticks.`;
  const refuse = (names, why) => { for (const name of names.filter(one => Object.hasOwn(set, one))) { problem(`has "${name}" in "set": ${why}`); delete set[name]; } };
  const intervals = Object.keys(options).filter(name => name.endsWith('Interval'));
  if (now(max) <= now(min)) refuse([min, max], `"${max}" must be more than "${min}".`);
  for (const name of intervals) if (set[name] < least()) refuse([name], `here it must be ${enough()}`);
  const ours = intervals.filter(name => now(name) < least());
  if (ours.length) refuse([min, max], `it also needs ${ours.map(name => `"${name}"`).join(' and ')} of ${enough()}`);
}

// { widgets: [{ id, use, at, size, move, palette, label, set, bind }], problems }
export function readWidgets(text) {
  if (!text.trim()) return { widgets: [], problems: [] };
  let given;
  try { given = JSON.parse(text); } catch (error) { return { widgets: [], problems: [`widgets.json: ${error.message}. Look for a missing quote, or a comma after the last line.`] }; }
  if (!isObject(given)) return { widgets: [], problems: ['widgets.json must look like { "compass": { "use": "compass", "at": "bottom" } }.'] };
  const widgets = [];
  const problems = [];
  for (const [id, widget] of Object.entries(given)) {
    const problem = (what) => problems.push(`widgets.json: "${id.slice(0, 30)}" ${what}`);
    if (widgets.length >= MAX_WIDGETS) { problem(`is one too many: a mod has up to ${MAX_WIDGETS} widgets.`); break; }
    if (!/^[a-z0-9-]{1,30}$/.test(id)) { problem("can't be a name. Use small letters, digits and -."); continue; }
    if (!isObject(widget) || typeof widget.use !== 'string' || !Object.hasOwn(WIDGETS, widget.use)) { problem(`needs "use": one of ${Object.keys(WIDGETS).join(', ')}.`); continue; }
    const { options, bind: feeds, main } = WIDGETS[widget.use];
    const choice = (key, choices, usual) => { if (widget[key] === undefined) return usual; if (choices.includes(widget[key])) return widget[key]; problem(`has "${key}": it can be ${choices.join(', ')}.`); return usual; };
    const set = {};
    for (const [name, value] of Object.entries(isObject(widget.set) ? widget.set : {})) {
      if (Object.hasOwn(options, name) && fits(value, options[name])) set[name] = value;
      else problem(Object.hasOwn(options, name) ? `has "${name}" in "set": it must be ${Array.isArray(options[name]) ? options[name].join(' or ') : `a ${options[name]}`}.` : `has no "${name.slice(0, 30)}" to set. There is ${Object.keys(options).join(', ') || 'nothing'}.`);
    }
    if (WIDGETS[widget.use].scale) checkScale(WIDGETS[widget.use], set, problem);
    const bind = {};
    // "bind": "tws" feeds the main value
    for (const [name, source] of Object.entries(typeof widget.bind === 'string' ? { [main]: widget.bind } : isObject(widget.bind) ? widget.bind : {})) {
      if (Object.hasOwn(feeds, name) && isSource(source)) bind[name] = source;
      else problem(Object.hasOwn(feeds, name) ? `can't be fed by ${typeof source === 'string' ? `"${source.slice(0, 30)}"` : 'that'}. There is ${Object.keys(WIDGET_READINGS).join(', ')}, or "x-vmg" for the tile "vmg" of your script.` : `has no "${name.slice(0, 30)}" to feed. There is ${Object.keys(feeds).join(', ')}.`);
    }
    const fed = bind[main] ?? [feeds[main]].flat()[0];
    // Those that can show anything say what it is
    if (widget.label !== undefined && !fits(widget.label, 'label')) problem('has a "label" that is no text of up to 24 letters.');
    const label = fits(widget.label, 'label') ? widget.label : widget.use.startsWith('gauge') ? fed.replace(/^x-/, '').toUpperCase() : widget.use === 'motor' ? 'MOTOR' : '';
    const size = Number.isFinite(widget.size) ? Math.round(Math.min(900, Math.max(40, widget.size))) : 200;
    const move = Array.isArray(widget.move) && widget.move.length === 2 && widget.move.every(value => Number.isFinite(value) && Math.abs(value) <= 5000) ? widget.move : [0, 0];
    widgets.push({ id, use: widget.use, at: choice('at', PLACES, 'bottom'), palette: choice('palette', WIDGET_PALETTES, null), label, size, move, set, bind });
  }
  return { widgets, problems };
}

// What its properties are now. tiles: the script's, whose number a widget can show
export function widgetValues({ use, set, bind }, model, tiles) {
  const { bind: feeds, set: usual, main, takes } = WIDGETS[use];
  const read = (source) => {
    const value = source.startsWith('x-') ? parseFloat(tiles.find(({ id }) => `x-${id}` === source)?.value) : WIDGET_READINGS[source](model);
    return Number.isFinite(value) ? value : null;
  };
  const values = { ...usual, ...set };
  for (const [name, sources] of Object.entries({ ...feeds, ...bind })) values[name] = [sources].flat().map(read).find(value => value !== null) ?? null;
  const off = values[main] === null;
  // These draw nothing for null; the others need a number
  for (const name of Object.keys(feeds)) if (values[name] === null && !/^(wind|current|headingSetpoint)/.test(name)) values[name] = 0;
  if (use === 'wind' && off) values.currentWindFromDirection = 0;
  if (use === 'wind' && values.currentWindSpeedBeaufort === null) values.currentWindSpeedBeaufort = 0;
  for (const [name, take] of Object.entries({ ...TAKES, ...takes })) if (Object.hasOwn(feeds, name) && values[name] !== null) values[name] = take(values[name], values);
  return { values, off };
}

// What a press on a widget opens: the panel for what it shows, and the control that is in the view for those who may use it. The others open the instruments
const PANELS = { throttle: ['motor', 'motor'], battery: ['motor', 'motor'], rode: ['anchor', 'anchor'], depth: ['anchor', 'anchor'], mainsail: ['sails', 'sails'], jib: ['sails', 'sails'], hdg: ['steering', 'joystick'] };
export const panelOf = ({ use, bind }) => PANELS[bind[WIDGETS[use].main] ?? [WIDGETS[use].bind[WIDGETS[use].main]].flat()[0]] ?? ['hud', 'instruments'];

export const WIDGET_PREFIX = 'widget-';
// The sides of the view a widget sticks to, and the shift that keeps it in the middle
export function placeStyle({ at, size, move: [x, y], use }) {
  const { shape } = WIDGETS[use];
  const across = at.includes('left') ? { left: 16 } : at.includes('right') ? { right: 16 } : { left: '50%' };
  const down = at.startsWith('top') ? { top: 16 } : at.startsWith('bottom') ? { bottom: 16 } : { top: '50%' };
  const middle = `translate(${across.left === '50%' ? '-50%' : '0px'}, ${down.top === '50%' ? '-50%' : '0px'})`;
  return { ...across, ...down, ...(shape && { width: size, height: Math.round(size * shape) }), transform: `${middle} translate(${x}px, ${y}px)` };
}
