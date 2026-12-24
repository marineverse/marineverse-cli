// Copied from marineverse-frontend/src/globe3d/mods/modPicture.mjs by scripts/copy-mods.mjs. Change it there.
// The whole picture of the 3D view as a photo is adjusted: a mod's picture.json, { "temperature": 20, "contrast": 15 }. What it doesn't name stays as it is.
// It comes after a mod's screen() (modShader.mjs), in the same pass, and works without one. "sky": { "temperature": 30 } is for that part of the picture alone, PICTURE_PARTS.
//
// And the sliders of a shader: constants of its own with a note, so that the number in the text is the one place where a value is:
//   const float BRUSH = 1.0; // slider 0.4 to 2.5: Brush size        in shader.glsl
//   const BRUSH = 1.0; // slider 0.4 to 2.5: Brush size              in shader.wgsl

// In the order of the floats the graphics card gets. min: -100 where a value goes both ways
export const PICTURE_GROUPS = {
  balance: { temperature: { min: -100 }, tint: { min: -100 } },
  light: { brightness: { min: -100 }, contrast: { min: -100 }, highlights: { min: -100 }, shadows: { min: -100 }, whites: { min: -100 }, blacks: { min: -100 } },
  color: { vibrance: { min: -100 }, saturation: { min: -100 }, invert: { min: 0, isSwitch: true } },
  film: { fade: { min: 0 }, vignette: { min: -100 }, grain: { min: 0 } },
  style: { strength: { min: 0, usual: 100 } },
};
const FIELDS = Object.assign({}, ...Object.values(PICTURE_GROUPS));
export const PICTURE_FIELDS = Object.keys(FIELDS);
// With what lives there: birds are sky, dolphins and whales are sea. Land has the piers and all that is built on it
export const PICTURE_PARTS = ['sky', 'sea', 'boats', 'land'];
const usual = name => FIELDS[name].usual ?? 0;
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

// { values: all of them, for the whole picture, parts: { sky: all of them for the sky, … } for those that have their own, problems }
export function readPicture(text) {
  const values = Object.fromEntries(PICTURE_FIELDS.map(name => [name, usual(name)]));
  const result = { values, parts: {}, problems: [] };
  if (!text?.trim()) return result;
  const { problems } = result;
  let given;
  try { given = JSON.parse(text); } catch (error) { problems.push(`picture.json: ${error.message}`); return result; }
  if (!isObject(given)) { problems.push('picture.json must look like { "contrast": 20 }.'); return result; }
  const take = (into, from, where) => {
    for (const [name, value] of Object.entries(from)) {
      if (!Object.hasOwn(FIELDS, name)) problems.push(`picture.json: there is no "${name}"${where}. There are ${PICTURE_FIELDS.join(', ')}${where ? '' : `, and the parts ${PICTURE_PARTS.join(', ')}`}.`);
      else if (!Number.isFinite(value) || value < FIELDS[name].min || value > 100) problems.push(`picture.json: "${name}"${where} is a number from ${FIELDS[name].min} to 100.`);
      else into[name] = value;
    }
  };
  const isPart = name => PICTURE_PARTS.includes(name);
  take(values, Object.fromEntries(Object.entries(given).filter(([name]) => !isPart(name))), '');
  for (const part of Object.keys(given).filter(isPart)) {
    if (!isObject(given[part])) problems.push(`picture.json: "${part}" must look like { "contrast": 20 }.`);
    else take(result.parts[part] = { ...values }, given[part], ` in "${part}"`);
  }
  return result;
}
// The text with one value changed, for a part or for all of the picture. What is as usual, or in a part as in the whole picture, is left out
export function withPicture(text, name, value, part = null) {
  const { values, parts } = readPicture(text);
  if (part) parts[part] = { ...(parts[part] ?? values), [name]: value };
  const all = part ? values : { ...values, [name]: value };
  const own = (some, base) => Object.fromEntries(Object.entries(some).filter(([other, one]) => one !== base[other]));
  // A part that was as the whole picture in this goes along with it
  const changed = { ...own(all, Object.fromEntries(PICTURE_FIELDS.map(other => [other, usual(other)]))),
    ...Object.fromEntries(PICTURE_PARTS.filter(other => parts[other]).map(other => [other, own(!part && parts[other][name] === values[name] ? { ...parts[other], [name]: value } : parts[other], all)]).filter(([, some]) => Object.keys(some).length)) };
  return Object.keys(changed).length ? `${JSON.stringify(changed, null, 2)}\n` : '';
}
export const isAdjusted = values => PICTURE_FIELDS.some(name => values[name] !== usual(name));
// For the graphics card: four at a time, 1 for 100
export const PICTURE_VECTORS = Math.ceil(PICTURE_FIELDS.length / 4);
export const pictureFloats = values => Float32Array.from({ length: PICTURE_VECTORS * 4 }, (_, i) => (values[PICTURE_FIELDS[i]] ?? 0) / 100);

// mod_adjust(styled, ours, at, size, time): styled is what screen() made of ours, at is 0 to 1 over the picture. Its numbers are in mod_adjusted, an array of vec4
const at = (name) => { const i = PICTURE_FIELDS.indexOf(name); return `mod_adjusted[${Math.floor(i / 4)}].${'xyzw'[i % 4]}`; };
const BODY = `
  vec3 c = mix(ours, styled, ${at('strength')});
  c = c * vec3(1.0 + 0.30 * ${at('temperature')} + 0.10 * ${at('tint')}, 1.0 + 0.04 * ${at('temperature')} - 0.20 * ${at('tint')}, 1.0 - 0.30 * ${at('temperature')} + 0.10 * ${at('tint')});
  c = c * exp2(1.3 * ${at('brightness')});
  float light = clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
  float low = (1.0 - light) * (1.0 - light);
  float high = light * light;
  c = c * (1.0 + 1.1 * ${at('shadows')} * low) * (1.0 + 0.5 * ${at('highlights')} * high);
  c = c + vec3(0.16 * ${at('blacks')} * low * low + 0.24 * ${at('whites')} * high * high);
  c = (c - vec3(0.5)) * exp2(1.4 * ${at('contrast')}) + vec3(0.5);
  c = clamp(c, vec3(0.0), vec3(1.0));
  light = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float strong = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  c = max(mix(vec3(light), c, (1.0 + ${at('saturation')}) * (1.0 + ${at('vibrance')} * (1.0 - strong))), vec3(0.0));
  c = mix(c, vec3(1.0) - c, ${at('invert')});
  c = mix(c, vec3(0.16) + c * 0.80, ${at('fade')});
  float rim = smoothstep(0.10, 0.60, dot(at - vec2(0.5), at - vec2(0.5)) * 1.6);
  c = mix(c * (1.0 - rim * max(${at('vignette')}, 0.0)), vec3(1.0), rim * max(-${at('vignette')}, 0.0));
  c = c + vec3((mod_hash(floor(at * size) + vec2(fract(time) * 61.0)) - 0.5) * 0.28 * ${at('grain')});
  return clamp(c, vec3(0.0), vec3(1.0));
}`;
// They need mod_hash of modShader.mjs. One text for both languages, so that both show the same
export const ADJUST = {
  glsl: `uniform vec4 mod_adjusted[${PICTURE_VECTORS}];\nvec3 mod_adjust(vec3 styled, vec3 ours, vec2 at, vec2 size, float time) {${BODY}`,
  // mod_adjusted is declared by the pass, with its binding: array<vec4f, PICTURE_VECTORS>
  wgsl: `fn mod_adjust(styled: vec3f, ours: vec3f, at: vec2f, size: vec2f, time: f32) -> vec3f {${BODY.replace(/^( *)(?:vec3|float) (\w+) =/gm, '$1var $2 =').replace(/\bvec([23])\(/g, 'vec$1f(')}`,
};

// ---------- The parts of a shader ----------

// A line "// == sky" in a shader starts what is for the sky alone, up to the next such line: a screen() or sky() of its own (for the sea water()), with functions,
// constants and sliders of its own. What stands before the first of them is for the whole picture
const PART = new RegExp(`^//[ \\t]*==+[ \\t]*(${PICTURE_PARTS.join('|')})\\b.*$`, 'gm');
function sectionsOf(text) {
  const starts = [{ part: null, from: 0, body: 0 }, ...[...text.matchAll(PART)].map(({ 1: part, 0: line, index }) => ({ part, from: index, body: Math.min(text.length, index + line.length + 1) }))];
  return starts.map((start, i) => ({ ...start, to: starts[i + 1]?.from ?? text.length }));
}
// { all, sky, … }: the text for each, those it has. Its lines have the numbers they have in the whole text
export function partsOf(text) {
  const given = text ?? '';
  const parts = {};
  for (const { part, body, to } of sectionsOf(given)) if (!Object.hasOwn(parts, part ?? 'all')) parts[part ?? 'all'] = given.slice(0, body).replace(/[^\n]/g, '') + given.slice(body, to);
  return parts;
}
// The text with another shader for a part, or for the whole picture (part: null). '' takes it away: a part is then as the whole picture
export function withPart(text, part, shader) {
  const parts = Object.fromEntries(Object.entries(partsOf(text)).map(([name, one]) => [name, one.trim()]));
  parts[part ?? 'all'] = shader.trim();
  const written = [parts.all, ...PICTURE_PARTS.filter(name => parts[name]).map(name => `// == ${name}\n${parts[name]}`)].filter(Boolean);
  return written.length ? `${written.join('\n\n')}\n` : '';
}
// For a part that stays as it is while the rest is changed
export const UNTOUCHED = { glsl: 'vec3 screen(Screen p, Now n) { return p.color; }', wgsl: 'fn screen(p: Screen, n: Now) -> vec3f { return p.color; }' };

// ---------- The sliders of a shader ----------

const NUMBER = '-?\\d+(?:\\.\\d*)?';
const SLIDER = new RegExp(`^([ \\t]*const\\s+(?:float\\s+)?)([A-Za-z]\\w*)(\\s*(?::\\s*f32\\s*)?=\\s*)(${NUMBER})(f?\\s*;[ \\t]*//[ \\t]*slider[ \\t]+)(${NUMBER})[ \\t]+to[ \\t]+(${NUMBER})[ \\t]*(?::[ \\t]*(.*\\S))?[ \\t]*$`, 'gm');
const written = (value) => { const text = String(Math.round(value * 1000) / 1000); return /\./.test(text) ? text : `${text}.0`; };
// [{ name, value, min, max, label }]
export const slidersOf = text => [...(text ?? '').matchAll(SLIDER)].map(([, , name, , value, , min, max, label]) => ({ name, value: Number(value), min: Number(min), max: Number(max), label: label ?? name }))
  .filter(({ min, max }) => min < max);
// The text whatever its sliders are at: the same shader for the graphics card
export const shapeOf = text => (text ?? '').replace(SLIDER, (all, before, name, equals) => `${before}${name}${equals};`);
const setSlider = (text, name, value) => text.replace(SLIDER, (all, before, other, equals, old, note) => (other === name ? all.replace(`${before}${other}${equals}${old}${note}`, `${before}${other}${equals}${written(value)}${note}`) : all));
// part: whose slider it is, null for the whole picture's. Only the number changes in the text
export function withSlider(text, name, value, part = null) {
  const section = sectionsOf(text).find(one => one.part === part);
  return section ? text.slice(0, section.body) + setSlider(text.slice(section.body, section.to), name, value) + text.slice(section.to) : text;
}
