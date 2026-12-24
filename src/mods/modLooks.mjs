// Copied from marineverse-frontend/src/globe3d/mods/modLooks.mjs by scripts/copy-mods.mjs. Change it there.
import { MOD_EXAMPLES } from './modExamples.mjs';
import { partsOf, PICTURE_FIELDS, PICTURE_GROUPS, PICTURE_PARTS, readPicture, shapeOf, slidersOf, UNTOUCHED, withPart, withPicture, withSlider } from './modPicture.mjs';

// The looks for the picture of the 3D view, and changing one thing of a mod by its name: for the editor (ModPicture), the website's console and the CLI.
// part: 'sky', 'sea', 'boats' or 'land', or null for the whole picture

// Those with only water() are for the sea, those with only sky() for the sky, the rest is for any part
const paints = ({ mod: { wgsl } }, hook) => new RegExp(`\\bfn\\s+${hook}\\s*\\(`).test(wgsl);
const LOOKS = MOD_EXAMPLES.filter(({ group }) => ['looksPicture', 'looksSea', 'looksSky'].includes(group));
export function looksFor(part) {
  const own = LOOKS.filter(look => (part === 'sea' ? paints(look, 'water') && !paints(look, 'sky') : part === 'sky' ? paints(look, 'sky') && !paints(look, 'water') : !part && paints(look, 'water') && paints(look, 'sky')));
  return [...own, ...LOOKS.filter(({ group }) => group === 'looksPicture')];
}

// { glsl, wgsl } of a part
export const shaderFor = ({ glsl, wgsl }, part) => ({ glsl: partsOf(glsl)[part ?? 'all'] ?? '', wgsl: partsOf(wgsl)[part ?? 'all'] ?? '' });
export const withShader = (mod, part, { glsl, wgsl }) => ({ glsl: withPart(mod.glsl, part, glsl), wgsl: withPart(mod.wgsl, part, wgsl) });
// The same but for where its sliders are, and the lines around it
const sameAs = text => shapeOf(text).trim();
export const isSameShader = (one, other) => sameAs(one.glsl) === sameAs(other.glsl) && sameAs(one.wgsl) === sameAs(other.wgsl);
export const isPlain = ({ glsl, wgsl }) => !glsl.trim() && !wgsl.trim();
export const exampleOf = shader => (isPlain(shader) ? null : MOD_EXAMPLES.find(({ mod }) => (mod.wgsl || mod.glsl) && isSameShader(mod, shader))?.mod ?? null);
// A slider that both languages have is one
export function slidersFor(shader) {
  const all = slidersOf(shader.wgsl);
  return [...all, ...slidersOf(shader.glsl).filter(({ name }) => all.every(other => other.name !== name))];
}
export const withSliderIn = ({ glsl, wgsl }, part, name, value) => ({ glsl: withSlider(glsl, name, value, part), wgsl: withSlider(wgsl, name, value, part) });

// ---------- By name, as typed. What can't be done is an error with a text for the person: { mod } or { error } ----------

const same = (one, other) => one.toLowerCase().replace(/[\s_-]/g, '') === other.toLowerCase().replace(/[\s_-]/g, '');
const EVERYTHING = 'everything';
const partNames = [EVERYTHING, ...PICTURE_PARTS];
const readPart = name => (name === undefined || same(name, EVERYTHING) ? { part: null } : PICTURE_PARTS.some(part => same(part, name)) ? { part: PICTURE_PARTS.find(part => same(part, name)) }
  : { error: `There is no part "${name}". Choose one of: ${partNames.join(', ')}.` });
const FIELDS = Object.assign({}, ...Object.values(PICTURE_GROUPS));
const NONE = 'as it is', SAME = 'same as everything';
const onPart = part => part ?? EVERYTHING;

// "Starry night" on the sky. "as it is": without a look; "same as everything": the part has none of its own
export function withLook(mod, name, partName) {
  const { part, error } = readPart(partName);
  if (error) return { error };
  if (same(name, NONE)) return { mod: { ...mod, ...withShader(mod, part, part ? UNTOUCHED : { glsl: '', wgsl: '' }) }, done: `${onPart(part)}: ${NONE}.` };
  if (part && same(name, SAME)) return { mod: { ...mod, ...withShader(mod, part, { glsl: '', wgsl: '' }) }, done: `${part}: ${SAME}.` };
  const looks = looksFor(part);
  const look = looks.find(({ mod: { name: other } }) => same(other, name))?.mod;
  if (look) return { mod: { ...mod, ...withShader(mod, part, look) }, done: `${onPart(part)}: ${look.name}.` };
  const elsewhere = partNames.filter(other => looksFor(other === EVERYTHING ? null : other).some(({ mod: { name: one } }) => same(one, name)));
  return { error: elsewhere.length ? `${name} is a look for ${elsewhere.join(' and ')}. Say so after its name.` : `There is no look "${name}" for ${onPart(part)}. Choose one of: ${[NONE, ...(part ? [SAME] : []), ...looks.map(({ mod: { name: one } }) => one)].join(', ')}.` };
}

// A slider of the look that is there, by its name or its words, or a value of picture.json
export function withSetting(mod, name, given, partName) {
  const { part, error } = readPart(partName);
  if (error) return { error };
  const value = Number(given);
  const settings = settingsOf(mod, part);
  const setting = settings.find(one => same(one.name, name) || same(one.label, name));
  if (!setting) return { error: `There is no "${name}" for ${onPart(part)}. Choose one of: ${settings.map(({ label }) => label).join(', ')}.` };
  if (given === undefined || String(given).trim() === '' || !Number.isFinite(value) || value < setting.min || value > setting.max) return { error: `${setting.label} is a number from ${setting.min} to ${setting.max}. It is ${setting.value} now.` };
  const change = setting.look ? withSliderIn(mod, part, setting.name, value) : { picture: withPicture(mod.picture, setting.name, value, part) };
  return { mod: { ...mod, ...change }, done: `${onPart(part)}: ${setting.label} ${value} (was ${setting.value}).` };
}
// All that can be set for a part, with where it is: { name, label, value, min, max, look: whether it is the look's }
export function settingsOf(mod, part = null) {
  const { values, parts } = readPicture(mod.picture);
  const now = (part && parts[part]) || values;
  return [...slidersFor(shaderFor(mod, part)).map(slider => ({ ...slider, look: true })), ...PICTURE_FIELDS.map(name => ({ name, label: name, value: now[name], min: FIELDS[name].min, max: 100, look: false }))];
}

// ---------- As text ----------

const lookOf = (mod, part) => {
  const shader = shaderFor(mod, part);
  if (isPlain(shader)) return part ? SAME : NONE;
  return part && isSameShader(shader, UNTOUCHED) ? NONE : exampleOf(shader)?.name ?? 'a shader of its own';
};
const namesOf = looks => looks.map(({ mod: { name } }) => name).join(', ');
export const looksText = mod => ['Now:', ...partNames.map((name) => `  ${name}: ${lookOf(mod, name === EVERYTHING ? null : name)}`), '', 'Looks to choose from:',
  ...[[null, 'sea and sky at once'], ['sea', 'only for sea'], ['sky', 'only for sky']].map(([part, title]) => `  ${title}: ${namesOf(looksFor(part).filter(({ group }) => group !== 'looksPicture'))}`),
  `  for any part, or everything: ${namesOf(looksFor('land'))}`, `  "${NONE}", and for a part "${SAME}"`].join('\n');
export function settingsText(mod, partName) {
  const { part, error } = readPart(partName);
  if (error) return { error };
  const lines = look => settingsOf(mod, part).filter(one => one.look === look).map(({ label, value, min, max }) => `  ${label}: ${value} (${min} to ${max})`);
  const own = lines(true);
  return { text: [`For ${onPart(part)}, ${lookOf(mod, part)}:`, ...own, ...(own.length ? ['The picture:'] : []), ...lines(false)].join('\n') };
}
