// Copied from marineverse-frontend/src/globe3d/mods/examples/twenties.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Now 2020s

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "awa"],
    "parts": { "camera-hint": { "hidden": true } }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #0b1c26a6;
  --globe-ui-surface-strong: #0b1c26e6;
  --globe-ui-fg: #fff;
  --globe-ui-muted: #cfe3ea;
  --globe-ui-border: #ffffff2e;
  --hud-accent: #7df0d0;
  --hud-accent-fg: #06231c;
  --hud-radius: 18px;
  --globe-ui-font: ui-rounded, "SF Pro Rounded", system-ui, "Segoe UI", Roboto, sans-serif;
  --hud-port: #ff8a7e;
  --hud-shadow: 0 6px 20px #0003;
}
:root[data-palette="night"] {
  --globe-ui-surface: #0c0a09d9; --globe-ui-surface-strong: #0c0a09f5; --globe-ui-fg: #cc9a76; --globe-ui-muted: #a5795a; --globe-ui-border: #cc9a762e;
  --hud-accent: #b87048; --hud-accent-fg: #0c0a09; --hud-port: #c8553f; --hud-stbd: #64803c;
}
:root[data-palette="dusk"] { --globe-ui-surface: #081319cc; --globe-ui-surface-strong: #081319f0; --globe-ui-fg: #d6e0e3; --globe-ui-muted: #a5b8bf; --hud-accent: #5cb8a0; }
:root[data-palette="bright"] { --globe-ui-surface: #04121a; --globe-ui-surface-strong: #04121a; --globe-ui-muted: #fff; --globe-ui-border: #fff; }
[data-palette="dusk"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: sepia(0.6) brightness(calc(0.7 * var(--globe-ui-dim, 1))); }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * { font-family: var(--globe-ui-font) !important; }
/* Soft glass, with a thin light edge */
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: var(--globe-ui-surface) !important;
  border: 1px solid var(--globe-ui-border) !important;
  border-radius: 18px !important;
  box-shadow: 0 6px 20px #0003 !important;
}
[data-part="instruments"] > [data-open] { background: var(--globe-ui-surface-strong) !important; }
[data-part="minimap"] { background: var(--globe-ui-surface-strong) !important; border: 1px solid var(--globe-ui-border) !important; border-radius: 18px !important; }
[data-part="minimap"][data-state="expanded"] > :first-child * { background: var(--globe-ui-surface-strong) !important; color: var(--globe-ui-fg) !important; border-radius: 12px !important; }
[data-part][aria-expanded="true"] { border-color: var(--hud-accent) !important; }
/* Room for "Down 25 m" */
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { font-size: 13px !important; }
[data-part="anchor"] > span { margin: 0 !important; }
[data-bar] span, [data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 11px !important; }
[data-part="boat-card"] { max-width: 400px !important; }
/* Phones: only who has the helm */
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
/* The battery line stays clear of the words over it */
[data-part="motor"] > span:last-child { bottom: 3px !important; }

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
const RAD = Math.PI / 180;
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const known = (value, digits) => value == null ? '–' : Math.abs(value).toFixed(digits);

// Is this box clear of all controls?
const clear = (x, y, w, h) => Object.entries(mv.parts ?? {}).every(([name, p]) => name === 'boat' ||
  x + w < p.left - 6 || x > p.left + p.width + 6 || y + h < p.top - 6 || y > p.top + p.height + 6);

// A glass pill with a big number and a small word. It stays away where a control is
function pill(ctx, x, y, big, small, color, size) {
  const face = 'ui-rounded, "SF Pro Rounded", system-ui, "Segoe UI", Roboto, sans-serif';
  const largeFont = '700 ' + size + 'px ' + face, smallFont = '600 ' + Math.max(12, size * 0.5) + 'px ' + face;
  ctx.font = largeFont;
  const first = ctx.measureText(big).width;
  ctx.font = smallFont;
  const w = first + ctx.measureText(small).width + size * 1.3, h = size * 1.6;
  x -= w / 2;
  y -= h / 2;
  if (!clear(x, y, w, h)) return;
  ctx.fillStyle = { bright: '#04121a', night: '#0c0a09e6' }[mv.palette] ?? '#0b1c26b8';
  ctx.strokeStyle = '#ffffff40';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  ctx.font = largeFont;
  ctx.fillText(big, x + size * 0.5, y + h * 0.72);
  ctx.fillStyle = '#e4f1f5';
  ctx.font = smallFont;
  ctx.fillText(small, x + size * 0.8 + first, y + h * 0.7);
}

// The sea as a flat disc round the boat: a compass bearing and a distance become a place
// in the picture. 1 is the ring; what is farther off is drawn smaller
function sea(x, y, camera, ring) {
  const tilt = Math.max(8, Math.abs(camera.pitch)) * RAD;
  return (bearing, distance) => {
    const a = (bearing - camera.bearing) * RAD;
    const ahead = Math.cos(a) * distance, near = 1 / (1 + ahead * Math.cos(tilt) / 4);
    return [x + Math.sin(a) * distance * ring * near, y - ahead * Math.sin(tilt) * ring * near];
  };
}
function arc(ctx, at, from, to, distance) {
  for (let b = from; b <= to; b += 5) ctx.lineTo(...at(b, distance));
}

// A ring on the water, open towards the wind: the red part is too close to it to sail there
function ringOf(ctx, box, camera, twd, width, height) {
  const ring = Math.min(width, height) * 0.3, middle = box.left + box.width / 2;
  const at = sea(middle, box.top + box.height * 0.8, camera, ring); // round the hull
  const [, top] = at(camera.bearing, 1), [, bottom] = at(camera.bearing + 180, 1);
  if (!clear(middle - ring, top, ring * 2, bottom - top)) return; // no room, as on a phone in the page
  ctx.save();
  // It goes behind the boat: nothing is drawn where hull and sail are
  const half = box.height * 0.13;
  ctx.beginPath();
  ctx.rect(0, 0, middle - half, height);
  ctx.rect(middle + half, 0, width, height);
  ctx.rect(middle - half, box.top + box.height * 0.94, half * 2, height);
  ctx.clip();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff99';
  ctx.beginPath(); arc(ctx, at, 0, 360, 1); ctx.stroke();
  if (twd != null) {
    ctx.fillStyle = '#ff6b5e59';
    ctx.beginPath(); ctx.moveTo(...at(0, 0)); arc(ctx, at, twd - 40, twd + 40, 1); ctx.fill();
    ctx.strokeStyle = '#ff8a7e';
    ctx.lineWidth = 4;
    ctx.beginPath(); arc(ctx, at, twd - 40, twd + 40, 1); ctx.stroke();
  }
  ctx.restore();
  if (twd == null) return;
  // Where the wind comes from
  ctx.fillStyle = '#8fe3ff';
  ctx.beginPath(); ctx.moveTo(...at(twd, 1.08)); ctx.lineTo(...at(twd - 6, 1.5)); ctx.lineTo(...at(twd + 6, 1.5)); ctx.fill();
}

// Something far away stands on the horizon at its bearing
function onHorizon(ctx, width, height, camera, bearing, big, small, color, down) {
  const off = ((bearing - camera.bearing) % 360 + 540) % 360 - 180;
  if (Math.abs(off) > 70) return;
  const x = width / 2 + Math.tan(off * RAD) * height / (2 * Math.tan(camera.fov * RAD / 2));
  const y = camera.horizon * height;
  if (x < 70 || x > width - 70) return;
  // Beside the mast rather than over the sail
  const mast = Math.abs(x - width / 2) < 110;
  ctx.fillStyle = color;
  if (!mast) ctx.fillRect(x - 1, y - 12, 2, 24);
  pill(ctx, mast ? width / 2 - 110 : x, y + down, big, small, color, 18);
}

mv.on('frame', ({ ctx, width, height, boat, camera, photo }) => {
  if (photo || !boat || !camera) return; // photos stay clean
  const onBoard = camera.mode === 'first-person';
  // mv.parts.boat is the box round the boat in the picture
  const box = mv.parts?.boat ?? { left: width / 2 - 90, top: height * 0.2, width: 180, height: height * 0.4 };
  if (!onBoard) ringOf(ctx, box, camera, boat.twd, width, height);
  if (width <= 700 || height <= 500) return; // on a phone the bar has the numbers

  // Speed beside the boat; on board there is no boat to stand by
  pill(ctx, onBoard ? width / 2 : box.left + box.width + 70, onBoard ? height * 0.8 : box.top + box.height * 0.5, known(boat.sog, 1), 'kt', '#7df0d0', 30);
  if (boat.twd != null) onHorizon(ctx, width, height, camera, boat.twd, known(boat.tws, 0), 'kt ' + POINTS[Math.round(boat.twd / 22.5) % 16], '#8fe3ff', 28);
  if (boat.waypoint) onHorizon(ctx, width, height, camera, boat.waypoint.bearing, known(boat.waypoint.nm, 1), 'nm ' + (boat.waypoint.name ?? ''), '#ffd479', -28);
});

// At dusk and at night all of the above gets darker. mv.palette is what the person chose, or the sun
const SHADE = { dusk: '#00000040', night: '#1c0a0070' };
mv.on('frame', ({ ctx, width, height, photo }) => {
  if (photo || !SHADE[mv.palette]) return;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-atop'; // only where something is drawn
  ctx.fillStyle = SHADE[mv.palette];
  ctx.fillRect(0, 0, width, height);
});
`;
