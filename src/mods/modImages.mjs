// Copied from marineverse-frontend/src/globe3d/mods/modImages.mjs by scripts/copy-mods.mjs. Change it there.
// The images of a mod: images.json, { "wood": "https://example.com/wood.png" }. CSS uses them as var(--image-wood), a script as mv.images.wood. The mod
// itself loads nothing: we fetch each address once, without cookies or our address, and only from sites the person allowed. So what is loaded can't depend on what
// the view shows, and no site hears of someone who didn't agree. A site must let others read its images (CORS), or the picture is a data: address

const MAX_IMAGES = 12;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PIXELS = 4096;
const TYPES = /^image\/(png|jpeg|webp|avif|gif)\b/;

// { images: [{ name, url, host: null for data: }], problems }
export function readImages(text) {
  if (!text.trim()) return { images: [], problems: [] };
  let given;
  try { given = JSON.parse(text); } catch (error) { return { images: [], problems: [`images.json: ${error.message}. Look for a missing quote, or a comma after the last line.`] }; }
  if (!given || typeof given !== 'object' || Array.isArray(given)) return { images: [], problems: ['images.json must look like { "wood": "https://example.com/wood.png" }.'] };
  const images = [];
  const problems = [];
  for (const [name, address] of Object.entries(given)) {
    const problem = (why) => problems.push(`images.json: "${name.slice(0, 30)}" ${why}`);
    if (images.length >= MAX_IMAGES) { problem(`is one too many: a mod has up to ${MAX_IMAGES} images.`); break; }
    if (!/^[a-z0-9-]{1,30}$/.test(name)) { problem('can\'t be a name. Use small letters, digits and -.'); continue; }
    if (typeof address === 'string' && /^data:image\/(png|jpeg|webp|avif|gif);base64,[a-z0-9+/=]+$/i.test(address)) { images.push({ name, url: address, host: null }); continue; }
    const url = URL.canParse(address) ? new URL(address) : null;
    // A site on the web: no address in someone's own network, no login in it
    if (url?.protocol !== 'https:' || url.username || url.port || !/\.[a-z]{2,}$/i.test(url.hostname) || /\.(local|localhost|internal|test|lan|home|arpa)$/i.test(url.hostname)) { problem('needs an address that starts with https://.'); continue; }
    images.push({ name, url: url.href, host: url.hostname });
  }
  return { images, problems };
}

export const hostsOf = images => [...new Set(images.map(({ host }) => host).filter(Boolean))];

async function load({ name, url }, signal) {
  const response = await fetch(url, { signal, mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
  const blob = await response.blob();
  if (!response.ok || !TYPES.test(blob.type) || blob.size > MAX_BYTES) throw new Error('Not an image we can use');
  const bitmap = await createImageBitmap(blob);
  if (Math.max(bitmap.width, bitmap.height) > MAX_PIXELS) throw new Error('Too big');
  return { name, bitmap, address: URL.createObjectURL(blob) };
}

// { loaded: [{ name, bitmap, address }], failed: [name] }. release(loaded) when they are no longer used
export async function loadImages(images, signal) {
  const results = await Promise.allSettled(images.map(image => load(image, signal)));
  return { loaded: results.filter(({ status }) => status === 'fulfilled').map(({ value }) => value), failed: images.filter((image, at) => results[at].status === 'rejected').map(({ name }) => name) };
}
export const releaseImages = loaded => loaded.forEach(({ bitmap, address }) => { URL.revokeObjectURL(address); bitmap.close(); });

export const imagesCss = loaded => (loaded.length ? `[data-mod] { ${loaded.map(({ name, address }) => `--image-${name}: url("${address}");`).join(' ')} }\n` : '');
