// Copied from marineverse-frontend/src/globe3d/mods/modImages.mjs by scripts/copy-mods.mjs. Change it there.
// The images of a mod: images.json, { "wood": "https://example.com/wood.png" }. CSS uses them as var(--image-wood), a script as mv.images.wood. The mod
// itself loads nothing: we fetch each address once, without cookies or our address, and only from sites the person allowed. So what is loaded can't depend on what
// the view shows, and no site hears of someone who didn't agree. A site must let others read its images (CORS), or the picture is a data: address
// or drawn as SVG text. SVG is only ever a picture here: read tag by tag, with little more than shapes allowed, and drawn once by us to a PNG, which is what the CSS and the script get

const MAX_IMAGES = 12;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PIXELS = 4096; // a side
const MAX_PICTURE = 24e6; // pixels of all images of a mod: four bytes each once they are decoded, however small the files are
const LOAD_MS = 15000;
const TYPES = /^image\/(png|jpeg|webp|avif|gif)\b/;

// ---------- SVG ----------

const SVG_LENGTH = 30000;
const SVG_SIDE = 2048;
const SVG_ELEMENTS = ['g', 'defs', 'title', 'desc', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'linearGradient', 'radialGradient', 'stop', 'pattern'];
const MAX_ELEMENTS = 2000;
const MAX_LEVELS = 30;
const MAX_LETTERS = 2000;
// Each shape can cover the whole picture, and a browser may need 3 nanoseconds for a pixel of it: so many pixels all drawings of a mod may paint, about a second
const MAX_PAINT = 4e8;
const NOT_IN_SVG = /<script|<foreignobject|<image|<use|<style|<animate|<set|<filter|<a[\s>/]|<iframe|<!|<\?|href|javascript:|data:|@import|&|\\|url\s*\((?!\s*['"]?#[\w-]+['"]?\s*\))/i;
// Of these a few letters can mean hours of work (dashes, blur), or styles we don't read
const NOT_AN_ATTRIBUTE = /^on|^style$|^filter$|dash|^xmlns:/i;
const TAG = /([^<]*)<(\/?)([a-z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/iy;
const NAMESPACE = 'http://www.w3.org/2000/svg';

// { svg, width, height, paint: pixels it may take to draw }, or { why } it can't be used
export function readSvg(given) {
  const text = given.trim();
  if (text.length > SVG_LENGTH) return { why: `is an SVG of over ${SVG_LENGTH / 1000} KB.` };
  const bad = NOT_IN_SVG.exec(text)?.[0].trim();
  if (bad) return { why: `is an SVG with "${bad}", which is not allowed: only shapes, groups, gradients, patterns and text.` };
  const open = [];
  let root = null; // its attributes
  let inside = 0; // where what is in it starts
  let elements = 0;
  let inPatterns = 0;
  let letters = 0;
  let at = 0;
  while (at < text.length) {
    TAG.lastIndex = at;
    const [tag, before, closes, name, attributes, empty] = TAG.exec(text) ?? [];
    if (!tag || (root && !open.length) || (!root && (before || closes || name !== 'svg'))) return { why: `is an SVG that can't be read near "${text.slice(at, at + 30)}".` };
    at = TAG.lastIndex;
    letters += before.trim().length;
    if (elements > MAX_ELEMENTS || open.length > MAX_LEVELS || letters > MAX_LETTERS) return { why: `is an SVG of more than ${MAX_ELEMENTS} elements, ${MAX_LEVELS} levels or ${MAX_LETTERS} letters.` };
    if (closes) {
      if (open.pop() !== name) return { why: `is an SVG with a "</${name}>" that closes nothing.` };
      continue;
    }
    if (root && !SVG_ELEMENTS.includes(name)) return { why: `is an SVG with <${name.slice(0, 30)}>. There is ${SVG_ELEMENTS.join(', ')}.` };
    const named = [...attributes.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(([, key, double, single]) => [key, double ?? single]);
    const wrong = named.find(([key, value]) => NOT_AN_ATTRIBUTE.test(key) || (key === 'xmlns' && value !== NAMESPACE))?.[0];
    if (wrong) return { why: `is an SVG with ${wrong}="...", which is not allowed. Use attributes such as fill and stroke.` };
    // One in another multiplies
    const inPattern = open.includes('pattern');
    if ((inPattern || name === 'pattern') && /url\s*\(/i.test(attributes)) return { why: 'is an SVG with a pattern that uses url(...).' };
    elements += 1;
    inPatterns += inPattern ? 1 : 0;
    if (!root) { root = new Map(named); inside = at; }
    if (!empty) open.push(name);
  }
  if (!root || open.length || inside === text.length) return { why: 'is an SVG that does not end.' };

  const length = key => Number(/^\s*(\d+(?:\.\d*)?|\.\d+)(?:px)?\s*$/.exec(root.get(key) ?? '')?.[1]);
  const box = (root.get('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  const boxed = box.length === 4 && box.every(Number.isFinite);
  const size = length('width') > 0 && length('height') > 0 ? [length('width'), length('height')] : boxed ? box.slice(2) : [0, 0];
  if (!size.every(side => side > 0 && side <= 1e6)) return { why: 'is an SVG that needs a width and a height, or a viewBox.' };
  const scale = Math.min(1, SVG_SIDE / Math.max(...size));
  const [width, height] = size.map(side => Math.max(1, Math.round(side * scale)));
  root.set('xmlns', NAMESPACE);
  if (!boxed) root.set('viewBox', `0 0 ${size.join(' ')}`);
  root.set('width', width);
  root.set('height', height);
  // How much there is to draw: shapes, what their patterns repeat, letters and long outlines
  const work = elements + inPatterns * (text.match(/url\s*\(/gi)?.length ?? 0) + letters / 40 + text.length / 500;
  const svg = `<svg${[...root].map(([key, value]) => ` ${key}="${String(value).replaceAll('"', "'")}"`).join('')}>${text.slice(inside)}`;
  return { svg, width, height, paint: work * width * height };
}

// { images: [{ name, url, host: null for data: }, or { name, svg, width, height, host: null }], problems }
export function readImages(text) {
  if (!text.trim()) return { images: [], problems: [] };
  let given;
  try { given = JSON.parse(text); } catch (error) { return { images: [], problems: [`images.json: ${error.message}. Look for a missing quote, or a comma after the last line.`] }; }
  if (!given || typeof given !== 'object' || Array.isArray(given)) return { images: [], problems: ['images.json must look like { "wood": "https://example.com/wood.png" }.'] };
  const images = [];
  const problems = [];
  let paint = 0;
  for (const [name, address] of Object.entries(given)) {
    const problem = (why) => problems.push(`images.json: "${name.slice(0, 30)}" ${why}`);
    if (images.length >= MAX_IMAGES) { problem(`is one too many: a mod has up to ${MAX_IMAGES} images.`); break; }
    if (!/^[a-z0-9-]{1,30}$/.test(name)) { problem('can\'t be a name. Use small letters, digits and -.'); continue; }
    if (typeof address === 'string' && /^data:image\/(png|jpeg|webp|avif|gif);base64,[a-z0-9+/=]+$/i.test(address)) { images.push({ name, url: address, host: null }); continue; }
    if (typeof address === 'string' && /^\s*<svg\b/i.test(address)) {
      const { why, svg, width, height, paint: more } = readSvg(address);
      if (why) { problem(why); continue; }
      if (paint + more > MAX_PAINT) { problem('is too much to draw: make it smaller, or of fewer shapes. All SVGs of a mod count together.'); continue; }
      paint += more;
      images.push({ name, svg, width, height, host: null });
      continue;
    }
    const url = typeof address === 'string' && URL.canParse(address) ? new URL(address) : null;
    // A site on the web: no address in someone's own network, no login in it
    if (url?.protocol !== 'https:' || url.username || url.port || !/\.[a-z]{2,}$/i.test(url.hostname) || /\.(local|localhost|internal|test|lan|home|arpa)$/i.test(url.hostname)) { problem('needs an address that starts with https://.'); continue; }
    images.push({ name, url: url.href, host: url.hostname });
  }
  return { images, problems };
}

export const hostsOf = images => [...new Set(images.map(({ host }) => host).filter(Boolean))];

// No further than an image may be long
async function read(response) {
  const type = response.headers.get('content-type')?.toLowerCase() ?? '';
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    if (!response.ok || !TYPES.test(type)) throw new Error('Not an image we can use');
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      bytes += part.value.length;
      if (bytes > MAX_BYTES) throw new Error('Too big');
      chunks.push(part.value);
    }
  } finally { reader.cancel().catch(() => {}); }
  return new Blob(chunks, { type });
}

// An element knows how big its picture is before it is decoded
const elementOf = address => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('Not an image we can use'));
  image.src = address;
});

// An SVG as a PNG. Its own address is gone when it is drawn
async function drawSvg({ svg, width, height }) {
  const address = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(await elementOf(address), 0, 0, width, height);
    return await new Promise((resolve, reject) => { canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Not an image we can use'))), 'image/png'); });
  } finally { URL.revokeObjectURL(address); }
}

async function download(url, signal) {
  // Of our own: Safari forgets the timer of AbortSignal.any([signal, AbortSignal.timeout(...)])
  const ending = new AbortController();
  const end = () => ending.abort();
  const late = setTimeout(end, LOAD_MS);
  signal.addEventListener('abort', end);
  try {
    // A site that sends us on could send us to one the person did not allow
    return await read(await fetch(url, { signal: ending.signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' }));
  } finally {
    clearTimeout(late);
    signal.removeEventListener('abort', end);
  }
}

// left: the pixels it may have
async function load(image, signal, left) {
  signal.throwIfAborted();
  if (image.width * image.height > left) throw new Error('Too big');
  const blob = image.svg ? await drawSvg(image) : await download(image.url, signal);
  const address = URL.createObjectURL(blob);
  try {
    const { naturalWidth: width, naturalHeight: height } = await elementOf(address);
    if (Math.max(width, height) > MAX_PIXELS || width * height > left) throw new Error('Too big');
    return { name: image.name, bitmap: await createImageBitmap(blob), address };
  } catch (error) {
    URL.revokeObjectURL(address);
    throw error;
  }
}

// { loaded: [{ name, bitmap, address }], failed: [name] }. release(loaded) when they are no longer used. One after the other, so that they don't fill the memory at once
export async function loadImages(images, signal) {
  const loaded = [];
  const failed = [];
  let left = MAX_PICTURE;
  for (const image of images) {
    try {
      const one = await load(image, signal, left);
      left -= one.bitmap.width * one.bitmap.height;
      loaded.push(one);
    } catch { failed.push(image.name); }
  }
  return { loaded, failed };
}
export const releaseImages = loaded => loaded.forEach(({ bitmap, address }) => { URL.revokeObjectURL(address); bitmap.close(); });

export const imagesCss = loaded => (loaded.length ? `[data-mod] { ${loaded.map(({ name, address }) => `--image-${name}: url("${address}");`).join(' ')} }\n` : '');
