// Copied from marineverse-frontend/src/globe3d/mods/examples/tens.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Flat 2010s

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "awa", "battery"],
    "parts": { "camera-hint": { "hidden": true } }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #16181cb8;
  --globe-ui-surface-strong: #181a1de6;
  --globe-ui-fg: #fff;
  --globe-ui-muted: #ffffffcc;
  --globe-ui-border: #0000;
  --hud-accent: #fff;
  --hud-accent-fg: #16181c;
  --hud-radius: 2px;
  --globe-ui-font: "Helvetica Neue", "Segoe UI Light", "Segoe UI", Roboto, Arial, sans-serif;
  --hud-port: #ff7a7a;
  --hud-shadow: 0 0 #0000;
}
:root[data-palette="night"] {
  --globe-ui-surface: #0a0807d9; --globe-ui-surface-strong: #0a0807f5; --globe-ui-fg: #c8946a; --globe-ui-muted: #a67850;
  --hud-accent: #b8743c; --hud-accent-fg: #0a0807; --hud-port: #c8553f; --hud-stbd: #64803c;
}
:root[data-palette="dusk"] { --globe-ui-surface: #101215cc; --globe-ui-surface-strong: #101215f0; --globe-ui-fg: #dcdcdc; --globe-ui-muted: #b4b4b4; --hud-accent: #dcdcdc; }
:root[data-palette="bright"] { --globe-ui-surface: #000; --globe-ui-surface-strong: #000; --globe-ui-muted: #fff; }
[data-palette="bright"] [data-part] { opacity: 1 !important; }
[data-palette="bright"] [data-part]:not([data-part="minimap"]) * { font-weight: 500 !important; }
[data-palette="dusk"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: sepia(0.6) brightness(calc(0.7 * var(--globe-ui-dim, 1))); }
/* Pale and calm */
[data-picture] { filter: saturate(0.8) contrast(0.95) brightness(1.06); }
[data-palette="night"] [data-picture] { filter: saturate(0.8); }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * {
  font-family: var(--globe-ui-font) !important;
  font-weight: 300 !important;
}
/* Small letters need a little more weight */
[data-bar] span, [data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 11px !important; font-weight: 400 !important; }
/* Flat blocks: no border, no shadow, no blur */
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="minimap"],
[data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: var(--globe-ui-surface) !important;
  border: 0 !important;
  border-radius: 2px !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}
[data-part="instruments"] > [data-open] { background: var(--globe-ui-surface-strong) !important; }
[data-part][aria-expanded="true"] { background: var(--globe-ui-surface-strong) !important; box-shadow: inset 3px 0 0 var(--hud-accent) !important; }
[data-part="joystick"] > * { background: var(--globe-ui-surface) !important; backdrop-filter: none !important; }
[data-part="minimap"][data-state="expanded"] > :first-child * { background: var(--globe-ui-surface-strong) !important; color: var(--globe-ui-fg) !important; border-radius: 2px !important; }
/* On phones only who has the helm */
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
[data-screen="phone"] [data-part="helm"] > :last-child { min-width: 136px; }
/* The battery line stays clear of the words over it */
[data-part="motor"] > span:last-child { bottom: 3px !important; }
/* With a mouse the controls step back until you need them */
@media (hover: hover) and (min-width: 701px) {
  [data-part="boat-card"], [data-part="camera"], [data-part="photo"], [data-part="fullscreen"] { opacity: 0.88; transition: opacity 0.4s; }
  [data-part]:hover, [data-part]:focus-within { opacity: 1 !important; }
}

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
const RAD = Math.PI / 180;
// Colour only where it means something
const GOOD = '#7ed957', CARE = '#ffc145', BAD = '#ff5c5c', WIND = '#6cc8ff', GOAL = '#ffc145';
const NAMES = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };

function text(ctx, words, x, y, size, color = '#fff', align = 'left', weight = 300) {
  ctx.font = weight + ' ' + size + 'px "Helvetica Neue", "Segoe UI Light", "Segoe UI", Roboto, Arial, sans-serif';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
}
function block(ctx, x, y, w, h) {
  ctx.fillStyle = { bright: '#000', dusk: '#101215cc', night: '#0a0807e6' }[mv.palette] ?? '#16181c99';
  ctx.fillRect(x, y, w, h);
}
const known = (value, digits) => value == null ? '–' : Math.abs(value).toFixed(digits);

// Full strength when a text changes, then it steps back
const seen = {};
function fade(name, now, time) {
  if (seen[name]?.now !== now) seen[name] = { now, time };
  if (mv.palette === 'bright') return 1; // the sun is on the screen
  return 1 - 0.25 * Math.min(1, Math.max(0, time - seen[name].time - 5));
}

// Bearing to another boat, near enough for those in sight
const bearingTo = (from, to) => Math.atan2((to.lng - from.lng) * Math.cos(from.lat * RAD), to.lat - from.lat) / RAD;

// 140 degrees of the compass and what lies there
function strip(ctx, x, y, w, boat, middle) {
  const place = bearing => {
    const off = ((bearing - middle) % 360 + 540) % 360 - 180;
    return Math.abs(off) < 62 ?x + w / 2 + off * w / 140 : null;
  };
  const mark = (bearing, color, label) => {
    const at = place(bearing);
    if (at == null) return;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(at, y + 28); ctx.lineTo(at - 5, y + 36); ctx.lineTo(at + 5, y + 36); ctx.fill();
    if (label) text(ctx, label, at, y + 48, 11, color, 'center', 400);
  };
  block(ctx, x, y, w, 52);
  for (let b = 0; b < 360; b += 15) {
    const at = place(b);
    if (at == null) continue;
    if (NAMES[b]) text(ctx, NAMES[b], at, y + 18, 14, '#fff', 'center', b % 90 ? 300 : 500);
    else { ctx.fillStyle = '#ffffff80'; ctx.fillRect(at, y + 10, 1, 7); }
  }
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w / 2 - 1, y, 2, 5);
  (mv.nearby ?? []).slice(0, 8).forEach(other => mark(bearingTo(boat, other), '#ffffffa0'));
  if (boat.twd != null) mark(boat.twd, WIND, 'wind');
  if (boat.waypoint) mark(boat.waypoint.bearing, GOAL, known(boat.waypoint.nm, 1) + ' nm');
}

// Speed and wind, with the point of sail in the colour of how well it goes
function numbers(ctx, x, y, boat, time) {
  const speed = known(boat.sog, 1), wind = known(boat.tws, 0), angle = Math.abs(boat.twa ?? 90);
  const [word, color] = boat.twa == null ? ['–', '#fff'] : angle < 35 ? ['into the wind', BAD] : angle < 60 ? ['close-hauled', CARE] : angle < 160 ? ['reaching', GOOD] : ['running', CARE];
  block(ctx, x, y, 276, 84);
  ctx.globalAlpha = fade('speed', speed, time);
  text(ctx, speed, x + 90, y + 58, 50, '#fff', 'right', 200);
  text(ctx, 'kt', x + 95, y + 58, 16);
  ctx.globalAlpha = fade('wind', wind + word, time);
  text(ctx, wind, x + 168, y + 40, 30, WIND, 'right', 200);
  text(ctx, 'kt wind', x + 173, y + 40, 14, WIND, 'left', 400);
  text(ctx, word, x + 135, y + 63, 14, color, 'left', 400);
  // The arrow flies with the wind, bow up
  if (boat.twa != null) {
    ctx.save();
    ctx.translate(x + 250, y + 42);
    ctx.rotate(boat.twa * RAD);
    ctx.fillStyle = WIND;
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-8, -12); ctx.lineTo(0, -6); ctx.lineTo(8, -12); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 81, 276 * Math.min(1, (boat.sog ?? 0) / 10), 3);
}

// A short message slides in when the wind has changed
let last = null, news = null;
mv.on('boat', boat => {
  if (boat.tws == null || boat.twd == null) return;
  if (!last) last = boat;
  const turn = ((boat.twd - last.twd) % 360 + 540) % 360 - 180, more = boat.tws - last.tws;
  if (Math.abs(turn) < 10 && Math.abs(more) < 3) return;
  const words = Math.abs(turn) >= 10 ? 'Wind ' + (turn > 0 ? 'veers ' : 'backs ') + known(turn, 0) + '°' : 'Wind ' + (more > 0 ? 'up' : 'down') + ' to ' + known(boat.tws, 0) + ' kt';
  news = { words, age: 0 };
  last = boat;
});

mv.on('frame', ({ ctx, width, height, dt, time, boat, camera, photo }) => {
  if (photo || !boat) return;
  const phone = width <= 700 || height <= 500; // upright, or on its side
  const w = Math.min(phone ? 360 : 560, width - 32);
  // Right under the top controls: over the mast, but over no button
  const x = (width - w) / 2;
  const y = 8 + Math.max(8, ...Object.entries(mv.parts).filter(([name, p]) => name !== 'boat' && p.top < height * 0.35 && p.left < x + w && p.left + p.width > x).map(([, p]) => p.top + p.height));
  if (y < height * 0.3) strip(ctx, x, y, w, boat, camera?.bearing ?? boat.hdg ?? 0);
  if (phone) return; // the bar has the numbers
  const low = mv.free({ width: 276,height: 84, near: 'bottom' });
  if (low) numbers(ctx, low.x, low.y, boat, time);
  if (!news || (news.age += dt) > 6) return;
  const side = mv.free({ width: 200, height: 40, near: 'left' });
  if (!side) return;
  const slide = Math.min(1, news.age * 4, (6 - news.age) * 4);
  ctx.globalAlpha = slide;
  block(ctx, side.x, side.y, 200, 40);
  ctx.fillStyle = WIND;
  ctx.fillRect(side.x, side.y, 3, 40);
  text(ctx, news.words, side.x + 34 - slide * 18, side.y + 25, 15);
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
