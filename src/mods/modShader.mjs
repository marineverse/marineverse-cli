// Copied from marineverse-frontend/src/globe3d/mods/modShader.mjs by scripts/copy-mods.mjs. Change it there.
import { ADJUST, partsOf, slidersOf } from './modPicture.mjs';

// How a mod colours the sea, the sky and the whole picture: shader.glsl for WebGL and shader.wgsl for WebGPU, each with any of water(w, n), sky(s, n) and
// screen(p, n), and functions and constants of its own. water and sky give a colour for what our shaders have worked out: the waves, their normals, the foam, the
// shadows and the fog stay ours. screen changes the finished picture, in one more pass. After a line "// == sky" a part of the picture has a text of its own (partsOf in
// modPicture.mjs), with names of its own.
//
// Our shaders have the places for it as comments: "// mod water", or "// mod foam: whitecap" where a value of theirs is handed over. They are comments as long as no
// mod is on. A graphics card can't be stopped once it is at work, so what a mod's text can cost at most is counted before it runs (checkShader).

const FILES = { glsl: 'shader.glsl', wgsl: 'shader.wgsl' };
const MAX_TEXT = 20000;
// Steps for one pixel: operations and calls, times the loops they are in. Water has the sky's as well, for the fog at the horizon
export const MAX_STEPS = 6000;
const STEPS = { hash: 12, noise: 70, picture: 8 };
const MAX_READS = 32; // of picture(), for one pixel
const HELPERS = ['hash', 'noise', 'skyAt', 'picture'];
const HOOKS = ['water', 'sky', 'screen'];
const PLACES = { water: ['all', 'sea'], sky: ['all', 'sky'], screen: ['all', 'sky', 'sea', 'boats', 'land'] }; // the parts that can have each

// What they are given: the size of each value. n.haze is ours, for skyAt in a mod without a sky: the colour of the weather's fog
const NOW = { time: 1, wind: 1, waves: 1, rain: 1, snow: 1, cover: 1, gray: 1, daylight: 1, moonlight: 1, flash: 1, strike: 1, windWay: 2, sun: 3, moon: 3 };
const STRUCTS = {
  Now: { ...NOW, haze: 3 },
  Water: { place: 2, rest: 2, height: 1, normal: 3, crest: 1, foam: 1, wake: 1, far: 1, view: 3, sunlight: 3, shadow: 1, mirror: 3, ripples: 3, bubbles: 3, ours: 3 },
  Sky: { way: 3, cloud: 1, clouds: 3, clear: 3, ours: 3 },
  Screen: { at: 2, size: 2, color: 3, far: 1, sky: 1, sea: 1, boats: 1, land: 1 },
};
export const NOW_FIELDS = Object.keys(NOW);

// ---------- What a mod may write ----------

const WORDS = {
  glsl: /(?<![.\w])(?:while|do|discard|goto|out|inout|uniform|varying|attribute|sampler\w*|texture\w*|texel\w*|gl_\w*|\w*__\w*)\b/,
  wgsl: /(?<![.\w])(?:while|loop|discard|ptr|texture\w*|sampler\w*|atomic\w*|__\w*)\b|(?<!&)&(?!&)/,
};
const FUNCTION = {
  glsl: /\b(?:void|float|int|uint|bool|[iub]?vec[234]|mat[234])\s+([a-z]\w*)\s*\(([^(){};]*)\)\s*\{/gi,
  wgsl: /\bfn\s+([a-z]\w*)\s*\(([^(){};]*)\)\s*(?:->\s*[\w<>]+\s*)?\{/gi,
};
const CONSTANT = {
  glsl: /\bconst\s+(?:float|int|uint|bool|[iub]?vec[234]|mat[234])\s+([a-z]\w*)\s*(?:\[\s*\d{0,2}\s*\])?\s*=([^;{}]*);/gi,
  wgsl: /\bconst\s+([a-z]\w*)\s*(?::\s*[\w<>, ]+)?=([^;{}]*);/gi,
};
const LOOP = {
  glsl: /\bfor\s*\(\s*int\s+(\w+)\s*=\s*(-?\w+)\s*;\s*(\w+)\s*(<=?)\s*(-?\w+)\s*;\s*(\w+)\s*\+\+\s*\)\s*\{/g,
  wgsl: /\bfor\s*\(\s*var\s+(\w+)\s*(?::\s*[iu]32\s*)?=\s*(-?\w+)\s*;\s*(\w+)\s*(<=?)\s*(-?\w+)\s*;\s*(\w+)\s*\+\+\s*\)\s*\{/g,
};
const EXAMPLE = { glsl: 'for (int i = 0; i < 8; i++) {', wgsl: 'for (var i = 0; i < 8; i++) {' };
const ASKED = Object.fromEntries(HOOKS.map((name) => {
  const type = name[0].toUpperCase() + name.slice(1);
  const letter = name === 'screen' ? 'p' : name[0];
  return [name, {
    glsl: [new RegExp(`\\bvec3\\s+${name}\\s*\\(\\s*${type}\\s+\\w+\\s*,\\s*Now\\s+\\w+\\s*\\)`), `vec3 ${name}(${type} ${letter}, Now n)`],
    wgsl: [new RegExp(`\\bfn\\s+${name}\\s*\\(\\s*\\w+\\s*:\\s*${type}\\s*,\\s*\\w+\\s*:\\s*Now\\s*,?\\s*\\)\\s*->\\s*vec3(?:f|<f32>)\\s*\\{`), `fn ${name}(${letter}: ${type}, n: Now) -> vec3f`],
  }];
}));

const blank = text => text.replace(/[^\n]/g, ' ');
const withoutComments = text => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, blank);
const lineAt = (text, index) => text.slice(0, index).split('\n').length;
export const shaderProblem = (language, line, message) => `${FILES[language]}: ${line ? `line ${line}: ` : ''}${message}`;

// Its functions and constants. rest: what is neither
function piecesOf(text, language) {
  const functions = [];
  let rest = text;
  const find = new RegExp(FUNCTION[language]);
  for (let found = find.exec(text); found; found = find.exec(text)) {
    let [depth, at] = [1, find.lastIndex];
    for (; at < text.length && depth; at++) depth += text[at] === '{' ? 1 : text[at] === '}' ? -1 : 0;
    functions.push({ name: found[1], index: found.index, from: find.lastIndex, to: at - 1, open: depth > 0 });
    rest = rest.slice(0, found.index) + blank(rest.slice(found.index, at)) + rest.slice(at);
    find.lastIndex = at;
  }
  const constants = [...rest.matchAll(CONSTANT[language])].map(({ 0: all, 1: name, 2: value, index }) => ({ name, value: value.trim(), index, length: all.length }));
  for (const { index, length } of constants) rest = rest.slice(0, index) + blank(rest.slice(index, index + length)) + rest.slice(index + length);
  return { functions, constants, rest };
}

// Each part of a file by itself: { all: { has: { water, sky, screen }, problems: at most one, steps }, sky: ... }. Water counts with the sky that is used, whichever part has it
export function checkParts(text, language) {
  const { all = '', ...own } = partsOf(text);
  const checks = Object.fromEntries(Object.entries({ all, ...own }).map(([part, one]) => [part, checkPart(one, language, part)]));
  const { skySteps } = checks.sky?.has.sky ? checks.sky : checks.all;
  for (const [part, one] of Object.entries({ all, sea: own.sea })) if (checks[part]?.has.water) checks[part] = checkPart(one, language, part, skySteps);
  return checks;
}
// The whole file: { has: { water, sky, screen }, problems: at most one for each part, steps: of the part that costs the most }
export function checkShader(text, language) {
  const checks = Object.values(checkParts(text, language));
  return { has: Object.fromEntries(HOOKS.map(hook => [hook, checks.some(({ has }) => has[hook])])), problems: checks.flatMap(({ problems }) => problems), steps: Math.max(...checks.map(({ steps }) => steps)) };
}
// "shader.glsl: line 4 (sky): ..."
export const inPart = (problem, part) => (part === 'all' ? problem : problem.replace(/^(shader\.\w+): (?:line (\d+): )?/, (_, file, line) => `${file}: ${line ? `line ${line} ` : ''}(${part}): `));

// One problem at a time: what comes after it may only follow from it. skySteps: what the sky costs that water has around it, when it isn't in this text
function checkPart(given, language, part, skySteps = 1) {
  const none = Object.fromEntries(HOOKS.map(hook => [hook, false]));
  if (!given.trim()) return { has: none, problems: [], steps: 0, skySteps: 1 };
  const text = withoutComments(given);
  const refuse = (message, index) => ({ has: none, problems: [inPart(shaderProblem(language, index === undefined ? 0 : lineAt(text, index), message), part)], steps: 0, skySteps: 1 });
  if (given.length > MAX_TEXT) return refuse(`it is longer than ${MAX_TEXT} characters.`);
  const strange = /[^\x20-\x7e\s]|[#\\"'`@]/.exec(text);
  if (strange) return refuse(`"${strange[0]}" can't be in a mod's shader.`, strange.index);
  const word = WORDS[language].exec(text);
  if (word) return refuse(`"${word[0]}" can't be in a mod's shader.`, word.index);

  const { functions, constants, rest } = piecesOf(text, language);
  const open = functions.find(one => one.open);
  if (open) return refuse(`the function ${open.name} has no end: a } is missing.`, open.index);
  const other = rest.search(/\S/);
  if (other >= 0) return refuse('only functions and constants can stand here, outside of functions.', other);
  const names = [...functions, ...constants];
  const twice = names.find(({ name }, at) => HELPERS.includes(name) || names.findIndex(one => one.name === name) !== at);
  if (twice) return refuse(`${twice.name} is there already. Take another name.`, twice.index);
  const has = Object.fromEntries(HOOKS.map(hook => [hook, functions.some(({ name }) => name === hook)]));
  for (const hook of HOOKS) if (has[hook] && !ASKED[hook][language][0].test(text)) return refuse(`write it as ${ASKED[hook][language][1]}.`, functions.find(({ name }) => name === hook).index);
  const allowed = HOOKS.filter(hook => PLACES[hook].includes(part));
  const elsewhere = functions.find(({ name }) => HOOKS.includes(name) && !allowed.includes(name));
  if (elsewhere) return refuse(`${elsewhere.name}() goes before the first // == line, or after // == ${PLACES[elsewhere.name][1]}.`, elsewhere.index);
  if (!allowed.some(hook => has[hook])) return refuse(`it needs ${allowed.map(hook => ASKED[hook][language][1]).join(', or ')}.`);

  // The sliders become values that change while the shader runs, so nothing that has to be known before can come from them
  for (const { name } of slidersOf(given)) {
    const fixed = constants.find(one => one.name !== name && new RegExp(`(?<![.\\w])${name}\\b`).test(one.value));
    if (fixed) return refuse(`${name} is a slider, so the constant ${fixed.name} can't be made of it. Write it in the function that uses it.`, fixed.index);
    const size = new RegExp(`\\[\\s*${name}\\s*\\]`).exec(text);
    if (size) return refuse(`${name} is a slider, so it can't be the size of an array. Write a number.`, size.index);
    const loop = [...text.matchAll(LOOP[language])].find(([, , from, , , to]) => from === name || to === name);
    if (loop) return refuse(`${name} is a slider, so a loop can't start or end at it. Write a number.`, loop.index);
  }

  // Loops with written ends, whose counter nothing else changes: so they do end
  const written = value => (/^-?\d+[iu]?$/.test(value) ? parseInt(value, 10) : NaN);
  const count = value => { const known = written(value); return Number.isNaN(known) ? written(constants.find(({ name }) => name === value)?.value) : known; };
  const times = new Map(); // where the { of a loop is: how often it runs
  const loops = [...text.matchAll(LOOP[language])];
  const outside = loops.reduce((left, { 0: head, index }) => left.slice(0, index) + blank(head) + left.slice(index + head.length), text);
  const wrong = /\bfor\b/.exec(outside);
  if (wrong) return refuse(`a loop has to look like ${EXAMPLE[language]}`, wrong.index);
  for (const { 0: head, 1: name, 2: from, 3: tested, 4: sign, 5: to, 6: raised, index } of loops) {
    const rounds = count(to) - count(from) + (sign === '<=' ? 1 : 0);
    if (name !== tested || name !== raised || Number.isNaN(rounds)) return refuse(`a loop has to look like ${EXAMPLE[language]}`, index);
    const changed = new RegExp(`(?<![.\\w])${name}\\s*\\)*\\s*(?:(?:[-+*/%&|^]|<<|>>)?=(?!=)|\\+\\+|--)|(?:\\+\\+|--)[\\s(]*${name}\\b`).exec(outside);
    if (changed) return refuse(`${name} counts a loop, so nothing else can change it.`, changed.index);
    times.set(index + head.length - 1, Math.max(0, rounds));
  }

  // What each function costs, with those it calls: [steps, reads of the picture]
  const cost = new Map(Object.entries(STEPS).map(([name, steps]) => [name, [steps, name === 'picture' ? 1 : 0]]));
  const under = [];
  let circle = null;
  const costOf = (name) => {
    if (cost.has(name)) return cost.get(name);
    if (name === 'skyAt') return skySteps > 1 ? [skySteps, 0] : has.sky ? costOf('sky') : [1, 0];
    const one = functions.find(given => given.name === name);
    if (!one) return [1, 0]; // the language's own
    if (under.includes(name)) { circle ??= one; return [0, 0]; }
    under.push(name);
    let [steps, reads] = [1, 0];
    const rounds = [1];
    for (const { 0: token, index } of text.slice(one.from, one.to).matchAll(/[{}]|[a-z]\w*(?=\s*\()|[-+*/=<>?%]/gi)) {
      if (token === '{') rounds.push(rounds.at(-1) * (times.get(one.from + index) ?? 1));
      if (token === '}') { rounds.pop(); continue; }
      const [each, read] = /^\w/.test(token) ? costOf(token) : [1, 0];
      steps += rounds.at(-1) * each;
      reads += rounds.at(-1) * read;
    }
    under.pop();
    cost.set(name, [steps, reads]);
    return cost.get(name);
  };
  // Also of one that nothing calls: compilers go through it
  const costs = functions.map(one => ({ ...one, steps: costOf(one.name)[0] + (one.name === 'water' ? costOf('skyAt')[0] : 0), reads: costOf(one.name)[1] }));
  if (circle) return refuse(`the function ${circle.name} calls itself.`, circle.index);
  const most = costs.reduce((one, other) => (other.steps > one.steps ? other : one));
  const { steps } = most;
  if (steps > MAX_STEPS) return refuse(`${most.name} takes ${Math.round(steps).toLocaleString('en-US')} steps for each pixel, and ${MAX_STEPS.toLocaleString('en-US')} is the most. Loops and noise() cost the most.`, most.index);
  const reader = costs.find(({ name, reads }) => reads > MAX_READS || (reads && ['water', 'sky'].includes(name)));
  if (reader) return refuse(reader.reads > MAX_READS ? `${reader.name} reads picture() ${reader.reads} times for each pixel, and ${MAX_READS} is the most.` : `picture() is only there for screen, not for ${reader.name}.`, reader.index);
  return { has, problems: [], steps, skySteps: has.sky ? costOf('sky')[0] : 1 };
}

// ---------- The text around it ----------

// A slider's constant as something that gets its value from outside: a uniform, or for WebGPU a variable that is set before the mod's functions are called
const SLIDER = {
  glsl: name => [new RegExp(`\\bconst\\s+float\\s+${name}\\s*=[^;]*;`), `uniform float ${name};`],
  wgsl: name => [new RegExp(`\\bconst\\s+${name}\\s*(?::\\s*f32\\s*)?=[^;]*;`), `var<private> ${name}: f32;`],
};
const withoutValues = (text, language) => slidersOf(text).reduce((left, { name }) => left.replace(...SLIDER[language](name)), text);
// The same for texts that differ only in the values of their sliders: they are one shader
export const shaderKey = withoutValues;

// Its own names get a prefix: our shaders and those of three.js have a noise() and an fbm() as well
const PREFIX = 'mod_';
const OTHER = 'sky_'; // of a second text in the same program: that of the sky, when water has another
function withOwnNames(given, language, prefix = PREFIX) {
  const { functions, constants } = piecesOf(withoutComments(given), language);
  const own = new Set([...HELPERS, ...functions.map(({ name }) => name), ...constants.map(({ name }) => name)]);
  return withoutValues(given, language).replace(/(?<![.\w])[a-z]\w*/gi, word => (own.has(word) ? (HELPERS.includes(word) ? PREFIX : prefix) + word : word));
}

const TYPES = { glsl: ['float', 'vec2', 'vec3'], wgsl: ['f32', 'vec2f', 'vec3f'] };
const structs = {
  glsl: () => Object.entries(STRUCTS).map(([name, fields]) => `struct ${name} { ${Object.entries(fields).map(([field, size]) => `${TYPES.glsl[size - 1]} ${field};`).join(' ')} };`).join('\n'),
  wgsl: () => Object.entries(STRUCTS).map(([name, fields]) => `struct ${name} { ${Object.entries(fields).map(([field, size]) => `${field}: ${TYPES.wgsl[size - 1]}`).join(', ')} }`).join('\n'),
};
// The mod's text with what it uses. From outside: mod_water(w, n), mod_sky(s, n), mod_screen(p, n), and mod_hazeAt(way, n), the colour of the horizon that way,
// without lightning. sky: the name of the sky's function, or null. mod_sane(color, ours): what we take from a mod. picture: the function that reads the picture, for screen. line: where its own first line is
const AROUND = {
  glsl: (sky, picture = 'vec3 mod_picture(vec2 at) { return vec3(0.0); }') => `${structs.glsl()}
float mod_hash(vec2 at) { vec3 p = fract(vec3(at.xyx) * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float mod_noise(vec2 at) {
  vec2 i = floor(at), f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mod_hash(i), mod_hash(i + vec2(1.0, 0.0)), f.x), mix(mod_hash(i + vec2(0.0, 1.0)), mod_hash(i + vec2(1.0)), f.x), f.y);
}
vec3 mod_sane(vec3 color, vec3 ours) { float sum = dot(color, vec3(1.0)); return sum < 1e6 && sum > -1e6 ? clamp(color, 0.0, 20.0) : ours; }
${picture}
${sky ? `vec3 ${sky}(Sky s, Now n);` : ''}
vec3 mod_skyAt(vec3 way, Now n) { return ${sky ? `mod_sane(${sky}(Sky(normalize(vec3(way.x, max(way.y, 0.0), way.z + 0.00001)), 0.0, n.haze, n.haze, n.haze), n), n.haze)` : 'n.haze'}; }
vec3 mod_hazeAt(vec3 way, Now n) { n.flash = 0.0; return mod_skyAt(vec3(way.x, 0.012 * length(way.xz), way.z), n); }
#line 1
`,
  wgsl: (sky, picture = 'fn mod_picture(at: vec2f) -> vec3f { return vec3f(0.0); }') => `${structs.wgsl()}
fn mod_hash(at: vec2f) -> f32 { var p = fract(vec3f(at.xyx) * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
fn mod_noise(at: vec2f) -> f32 {
  let i = floor(at); var f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mod_hash(i), mod_hash(i + vec2f(1.0, 0.0)), f.x), mix(mod_hash(i + vec2f(0.0, 1.0)), mod_hash(i + vec2f(1.0)), f.x), f.y);
}
fn mod_sane(color: vec3f, ours: vec3f) -> vec3f { let sum = dot(color, vec3f(1.0)); if (sum < 1e6 && sum > -1e6) { return clamp(color, vec3f(0.0), vec3f(20.0)); } return ours; }
${picture}
fn mod_skyAt(way: vec3f, n: Now) -> vec3f { return ${sky ? `mod_sane(${sky}(Sky(normalize(vec3f(way.x, max(way.y, 0.0), way.z + 0.00001)), 0.0, n.haze, n.haze, n.haze), n), n.haze)` : 'n.haze'}; }
fn mod_hazeAt(way: vec3f, given: Now) -> vec3f { var n = given; n.flash = 0.0; return mod_skyAt(vec3f(way.x, 0.012 * length(way.xz), way.z), n); }
`,
};
const hasIn = (text, language) => { const { functions } = piecesOf(withoutComments(text), language); return Object.fromEntries(HOOKS.map(hook => [hook, functions.some(({ name }) => name === hook)])); };
const around = (text, language, picture, other = '') => {
  const has = hasIn(text, language);
  const before = AROUND[language](other ? `${OTHER}sky` : has.sky ? `${PREFIX}sky` : null, picture);
  return { has, line: before.split('\n').length, code: `${before}${withOwnNames(text, language)}\n${other && `${withOwnNames(other, language, OTHER)}\n`}`, sliders: slidersOf(text) };
};
// Of a text that was checked. picture: as above. other: another text, whose sky it has around it instead of its own
export const modWgsl = (text, picture, other) => around(text, 'wgsl', picture, other);
const modGlsl = (text, picture, other) => { const { has, code } = around(text, 'glsl', picture, other); return { has, code: `${code}#line ${MAX_TEXT + 1}\n` }; };
// The variables and uniforms of its sliders in there. sliders: { BRUSH: { value } }
export const slotsOf = (sliders, otherSliders = {}) => Object.fromEntries([[PREFIX, sliders], [OTHER, otherSliders]].flatMap(([prefix, some]) => Object.entries(some).map(([name, slot]) => [prefix + name, slot])));
// Whether screen() asks what is the sky, the sea, a boat or land
export const readsParts = text => /\.\s*(?:sky|sea|boats|land)\b/.test(withoutComments(text));
// What a compiler says, in the names the creator knows
export const inTheirWords = message => message.replaceAll(PREFIX, '').trim();

// ---------- In our shaders for WebGL ----------

// What n holds are uniforms now_time and so on, the same slots for all materials
const uniforms = `${NOW_FIELDS.map(field => `uniform ${TYPES.glsl[NOW[field] - 1]} now_${field};`).join(' ')}\n`;
export const nowUniforms = now => Object.fromEntries(NOW_FIELDS.map(field => [`now_${field}`, now[field]]));
const nowWith = haze => `Now(${NOW_FIELDS.map(field => `now_${field}`).join(', ')}, ${haze})`;
const atMarks = (source, marks) => source.replace(/\/\/ mod (\w+)(?:: (.+))?$/gm, (all, name, value) => marks[name]?.(value) ?? all);

// The sea, with waves or flat. other: the text whose sky is used, when it isn't text. fields: what Water has there, in the shader's own words, and haze; foam, wake and mirror are handed over at the marks
export function waterWithMod(source, { text, other }, fields) {
  const { has, code } = modGlsl(text, undefined, other);
  const values = { ...fields, foam: 'modFoam', wake: 'modWake', mirror: 'modMirror' };
  return `${uniforms}${code}vec3 modMirror = vec3(0.0); float modFoam = 0.0, modWake = 0.0;\n${atMarks(source, {
    mirror: value => `modMirror = ${value};`,
    foam: value => `modFoam = clamp(${value}, 0.0, 1.0);`,
    wake: value => `modWake = clamp(max(modWake, ${value}), 0.0, 1.0);`,
    water: value => `Now modNow = ${nowWith(fields.haze)};
      vec3 modColor = ${has.water ? `mod_sane(mod_water(Water(${Object.keys(STRUCTS.Water).map(field => values[field] ?? value).join(', ')}), modNow), ${value})` : value};`,
    fog: value => `${value} = mix(modColor, mod_hazeAt(-(${fields.view}), modNow), weatherFogAmount);`,
  })}`;
}

// The sky. Our lightning is not added over a mod's sky: it has n.flash
export const skyWithMod = (source, { text }) => `${uniforms}${modGlsl(text).code}${atMarks(source, {
  clear: value => `vec3 modClear = ${value}; vec4 modClouds = weatherLayer;`,
  ours: value => `vec3 modOurs = ${value};`,
  sky: value => `Now modNow = ${nowWith('weatherFogColor')};
      ${value} = mod_sane(mod_sky(Sky(normalize(vec3(direction.x, max(direction.y, 0.0), direction.z)), modClouds.a, modClouds.rgb, modClear, modOurs), modNow), modOurs);
      ${value} = mix(${value}, mod_hazeAt(direction, modNow), skyFog);`,
})}`;

// The whole picture, read from the texture "shown", which has its first line at the bottom: through the mod's screen() when it has one, and adjusted (modPicture.mjs)
export function screenWithMod(text) {
  const { has, code } = modGlsl(text, 'vec3 mod_picture(vec2 at) { return textureLod(shown, vec2(at.x, 1.0 - at.y), 0.0).rgb; }');
  return `${uniforms}uniform sampler2D shown; uniform vec2 size; uniform vec4 part; varying vec2 at;
${code}
${ADJUST.glsl}
void main() {
  vec3 ours = texture2D(shown, at).rgb;
  vec2 place = vec2(at.x, 1.0 - at.y);
  vec3 styled = ${has.screen ? `mod_sane(mod_screen(Screen(place, size, ours, 0.0, part.x, part.y, part.z, part.w), ${nowWith('vec3(0.5)')}), ours)` : 'ours'};
  gl_FragColor = vec4(mod_adjust(styled, ours, place, size, now_time), 1.0);
}`;
}

// ---------- Tried by itself first, as one that doesn't compile takes our sea and sky with it ----------

// A program of its own with the mod's text, for WebGL 2: three vertices without data, over the whole canvas
export function glslTrial(text) {
  const { has, code } = modGlsl(text, 'uniform sampler2D shown; vec3 mod_picture(vec2 at) { return textureLod(shown, at, 0.0).rgb; }');
  const values = fields => Object.values(fields).map(size => ['at.x', 'at.xy', 'at.xyz'][size - 1]).join(', ');
  const call = (hook) => { const type = hook[0].toUpperCase() + hook.slice(1); return `color.rgb += mod_${hook}(${type}(${values(STRUCTS[type])}), n);`; };
  return {
    vertex: '#version 300 es\nout vec4 at;\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); at = vec4(p, 1.0 - p.x, 1.0); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }',
    fragment: `#version 300 es\nprecision highp float; precision highp int;\nin vec4 at; out vec4 color;\n${code}
void main() { Now n = Now(${values(STRUCTS.Now)}); color = vec4(mod_hazeAt(at.xyz, n), 1.0); ${HOOKS.filter(hook => has[hook]).map(call).join(' ')} }`,
  };
}
export function glslProblems(log, text) {
  const lines = text.split('\n').length;
  const found = [...String(log).matchAll(/^ERROR: \d+:(\d+): (.+)$/gm)].map(([, line, message]) => shaderProblem('glsl', Number(line) <= lines ? Number(line) : 0, inTheirWords(message)));
  return found.length ? [...new Set(found)] : [shaderProblem('glsl', 0, inTheirWords(String(log ?? '')) || 'this graphics card does not take it.')];
}
