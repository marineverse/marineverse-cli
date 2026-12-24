// Copied from marineverse-frontend/src/globe3d/mods/examples/radar.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Radar

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "cog", "awa"],
    "parts": {
      "camera-hint": { "hidden": true },
      "minimap": { "hidden": true },
      "button-range": { "at": "top-left", "move": [0, 160] },
      "button-up": { "at": "top-left", "move": [134, 160] },
      "button-map": { "at": "top-left", "move": [268, 160] }
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "awa"],
    "parts": { "minimap": { "maxWidth": 700 } }
  }
}

=== style.css
/* A dark wheelhouse: green light on black */
:root {
  --globe-ui-surface: #03120af2;
  --globe-ui-surface-strong: #03120a;
  --globe-ui-fg: #8dffb0;
  --globe-ui-muted: #4fc97a;
  --globe-ui-border: #1f6b3c;
  --hud-accent: #4dff88;
  --hud-accent-fg: #021008;
  --hud-radius: 4px;
}
:root[data-palette="night"] {
  --globe-ui-fg: #45b36a;
  --globe-ui-muted: #2f8a4e;
  --hud-accent: #45b36a;
}
:root[data-palette="bright"] { --globe-ui-surface: #000000; --globe-ui-fg: #d6ffe2; --globe-ui-muted: #9dffbb; --globe-ui-border: #4dff88; }
[data-picture] { filter: saturate(0.55) brightness(0.72) contrast(1.1); }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * {
  font-family: ui-monospace, Menlo, Consolas, "Courier New", monospace !important;
}
[data-part="boat-card"], [data-part="races"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"],
[data-part="minimap"], [data-part^="button-"] {
  border: 1px solid var(--globe-ui-border) !important;
  border-radius: 4px !important;
  box-shadow: inset 0 0 14px #1f6b3c55, 0 0 0 3px #0b0f0d !important;
}
[data-bar] strong { color: var(--hud-accent); }
[data-part^="button-"] { width: 126px; padding: 4px 6px; font-size: 13px; }
/* The stick is a small scope */
[data-part="joystick"] > div {
  background: repeating-radial-gradient(#03120ae0 0 15px, #1f6b3c 16px 17px) !important;
  border: 1px solid var(--hud-accent) !important;
}
[data-part="joystick"] > div > div:last-child { background: radial-gradient(var(--globe-ui-fg), #1f8a48) !important; }
[data-part="minimap"][data-state="expanded"] { filter: invert(1) grayscale(1) sepia(1) hue-rotate(75deg) saturate(3) brightness(var(--globe-ui-dim, 1)); }
[data-palette="night"] [data-part="minimap"][data-state="expanded"] { filter: brightness(var(--globe-ui-dim, 1)); }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { padding-inline: 9px; gap: 7px; }
/* The battery's line clear of the word above it */
[data-part="motor"] > span:last-child { bottom: 2px; }
/* A phone: the helm in one line */
@media (max-width: 700px) { [data-part="helm"] strong + span { display: none; } }
/* A tablet upright, a phone on its side: less at the top */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-part="menu"] { border: 0 !important; }
  [data-part="clock"], [data-bar] [data-reading="cog"] { display: none !important; }
}

=== keys.json
{
  "r": "script range",
  "n": "script up",
  "m": "toggle minimap"
}

=== script.js
// A radar with a round green screen. The echoes are the boats nearby, where they really are.
// R changes the range, N turns the picture: your bow up, or north up.

// ---- Change these ----
const ranges = [0.2, 0.4, 1, 2, 4, 8, 20, 40, 100, 200]; // nautical miles from the middle to the edge
const chosen = [null, 0.4, 2, 8, 40]; // what the button goes through. null: by itself
const FONT = 'px ui-monospace, Menlo, Consolas, "Courier New", monospace';

let choice = 0;
let headUp = true;
let range = 4;
let mapShown = false; // it takes the radar's place

const rad = Math.PI / 180;
const isPhone = view => view.width <= 700 || view.height <= 500;
const known = Number.isFinite;
const bearing = value => (known(value) ? String(Math.round(value + 360) % 360).padStart(3, '0') : '---') + '°T';
const miles = nm => (known(nm) ? nm.toFixed(nm < 10 ? 2 : 0) : '--') + ' nm';

// The boats nearby with their bearing and distance, the nearest first
function echoes(boat) {
  return mv.nearby.map((other) => {
    const north = (other.lat - boat.lat) * 60; // a minute of latitude is a nautical mile
    const east = ((other.lng - boat.lng + 540) % 360 - 180) * 60 * Math.cos(boat.lat * rad);
    return { ...other, nm: Math.hypot(north, east), bearing: (Math.atan2(east, north) / rad + 360) % 360 };
  }).sort((a, b) => a.nm - b.nm);
}
// The next mark of the race, else the waypoint
const goalOf = boat => mv.race?.next ?? boat.waypoint;

// ---- The buttons, but not on a phone ----
function showButtons() {
  if (!mv.view || isPhone(mv.view)) { ['range', 'up', 'map'].forEach(mv.removeButton); return; }
  mv.button('range', { label: chosen[choice] ? chosen[choice] + ' NM' : 'RANGE AUTO' });
  mv.button('up', { label: headUp ? 'HEAD UP' : 'NORTH UP' });
  mv.button('map', { label: mapShown ? 'RADAR' : 'MAP', command: 'toggle minimap' });
}
mv.on('view', showButtons);
mv.on('range', () => { choice = (choice + 1) % chosen.length; showButtons(); });
mv.on('up', () => { headUp = !headUp; showButtons(); });

// ---- Drawing. The middle of the screen is 0, 0 ----
const day = { glow: '77, 255, 136', text: '#8dffb0', dim: '#4fc97a', mark: '#ffe066' };
const night = { glow: '69, 179, 106', text: '#45b36a', dim: '#2f8a4e', mark: '#a8a850' };
const bright = { glow: '120, 255, 165', text: '#d6ffe2', dim: '#9dffbb', mark: '#ffee90' };
let color = day;
const glow = strength => 'rgba(' + color.glow + ', ' + strength + ')';

function write(ctx, text, x, y, size, fill, align = 'left') {
  ctx.font = '600 ' + size + FONT;
  ctx.textAlign = align;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function circle(ctx, radius, fill) {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 7);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

// A line outwards, at an angle on the screen
function ray(ctx, degrees, from, to) {
  const x = Math.sin(degrees * rad), y = -Math.cos(degrees * rad);
  ctx.beginPath();
  ctx.moveTo(x * from, y * from);
  ctx.lineTo(x * to, y * to);
  ctx.stroke();
}

// Keeps a drawing that stays the same
const kept = {};
function place(ctx, name, size, draw) {
  const key = [size, range, mv.palette].join();
  if (kept[name]?.key !== key) {
    const canvas = new OffscreenCanvas(size * 2, size * 2);
    const on = canvas.getContext('2d');
    on.setTransform(2, 0, 0, 2, size, size);
    draw(on, size, size / 2 - 24);
    kept[name] = { key, canvas };
  }
  ctx.drawImage(kept[name].canvas, -size / 2, -size / 2, size, size);
}

function drawGlass(ctx, size, radius) {
  circle(ctx, size / 2, '#39443d');
  circle(ctx, size / 2 - 3, '#020a05');
  const glass = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glass.addColorStop(0, '#0b3a1e');
  glass.addColorStop(1, '#031a0b');
  circle(ctx, radius, glass);
  // Four rings, the last is the edge, with their distance
  ctx.strokeStyle = glow(0.4);
  for (let ring = 1; ring <= 4; ring += 1) {
    circle(ctx, radius * ring / 4);
    ctx.stroke();
    if (ring < 4 && size > 240) write(ctx, +(range * ring / 4).toFixed(2), 4, radius * ring / 4 - 4, 12, color.dim);
  }
}

function drawDegrees(ctx, size, radius) {
  ctx.strokeStyle = color.dim;
  for (let at = 0; at < 360; at += 10) {
    ray(ctx, at, radius, radius + 5);
    if (at % (size > 240 ? 30 : 90)) continue;
    ctx.save();
    ctx.rotate(at * rad);
    write(ctx, at % 90 ? String(at).padStart(3, '0') : 'NESW'[at / 90], 0, -radius - 7, 12, at % 90 ? color.dim : color.text, 'center');
    ctx.restore();
  }
}

// The sweep, 24 turns a minute, and the light it leaves behind
let tail = null;
function drawSweep(ctx, angle, radius) {
  if (tail?.color !== color) {
    tail = { color, light: ctx.createConicGradient(-Math.PI / 2, 0, 0) };
    tail.light.addColorStop(0.65, glow(0));
    tail.light.addColorStop(1, glow(0.45));
  }
  ctx.save();
  ctx.rotate(angle * rad);
  circle(ctx, radius, tail.light);
  ctx.strokeStyle = glow(0.95);
  ctx.lineWidth = 2;
  ray(ctx, 0, 0, radius);
  ctx.restore();
}

// An echo is a short arc, as the beam is a few degrees wide. The sweep lights it up, then it fades
function drawEcho(ctx, away, at, sweep) {
  const age = ((sweep - at) % 360 + 360) % 360 / 360;
  const half = Math.max(2.2 * rad, 3 / Math.max(away, 6));
  const middle = (at - 90) * rad;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, away, middle - half, middle + half);
  // A wide weak line under a bright one glows
  for (const [wide, strong] of [[10, 0.25], [5, 1]]) {
    ctx.lineWidth = wide;
    ctx.strokeStyle = glow(strong * (0.35 + 0.65 * (1 - age) ** 2));
    ctx.stroke();
  }
}

function drawScope(ctx, size, boat, boats, time) {
  const radius = size / 2 - 24;
  const up = headUp && known(boat.hdg) ? boat.hdg : 0; // the bearing at the top
  const sweep = time * 144 % 360;
  // Draws at a bearing and distance
  const put = (degrees, nm, draw) => {
    ctx.save();
    ctx.translate(Math.sin((degrees - up) * rad) * nm / range * radius, -Math.cos((degrees - up) * rad) * nm / range * radius);
    draw();
    ctx.restore();
  };
  place(ctx, 'glass', size, drawGlass);
  ctx.save();
  ctx.rotate(-up * rad);
  place(ctx, 'degrees', size, drawDegrees);
  ctx.restore();
  drawSweep(ctx, sweep, radius);

  circle(ctx, radius);
  ctx.clip();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = color.text;
  if (known(boat.hdg)) ray(ctx, boat.hdg - up, 0, radius); // the heading line
  for (const { nm, bearing: at, heading, knots } of boats) {
    if (nm > range) break;
    drawEcho(ctx, nm / range * radius, at - up, sweep);
    // Where it will be in six minutes
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color.text;
    if (knots > 0.3) put(at, nm, () => ray(ctx, heading - up, 5, 5 + knots / 10 / range * radius));
  }
  // The nearest is in a square
  ctx.strokeStyle = color.mark;
  if (boats.length) put(boats[0].bearing, boats[0].nm, () => ctx.strokeRect(-10, -10, 20, 20));
  // A dashed line to the waypoint, a ring, or to the race's mark, a triangle
  const goal = goalOf(boat);
  if (!known(goal?.bearing)) return;
  ctx.setLineDash([7, 5]);
  ray(ctx, goal.bearing - up, 0, Math.min(goal.nm / range, 1) * radius);
  ctx.setLineDash([]);
  put(goal.bearing, goal.nm, () => {
    circle(ctx, 8);
    if (mv.race?.next) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(9, 6); ctx.lineTo(-9, 6); ctx.closePath(); }
    ctx.stroke();
  });
}

// What stands beside a big screen
function drawData(ctx, x, top, boat, boats) {
  const [near] = boats;
  const goal = goalOf(boat);
  const lines = [
    ['RANGE', range + ' nm', 16], [headUp ? 'HEAD UP' : 'NORTH UP', bearing(boat.hdg)],
    ['ECHOES', boats.filter(({ nm }) => nm <= range).length + ' of ' + boats.length],
    [near ? '□ ' + near.name : 'NO BOATS NEAR'],
    ...(near ? [['BRG', bearing(near.bearing), 16], ['RNG', miles(near.nm), 16], ['HDG', bearing(near.heading)], ['SPD', (known(near.knots) ? near.knots.toFixed(1) : '--') + ' kt']] : []),
    ...(goal ? [[(mv.race?.next ? '△ ' : '○ ') + (goal.name || 'WAYPOINT')], ['BRG', bearing(goal.bearing), 16], ['RNG', miles(goal.nm), 16]] : []),
  ];
  ctx.fillStyle = '#030e08ee';
  ctx.fillRect(x - 150, top, 332, lines.length * 21 + 24);
  lines.forEach(([label, value, size = 13], i) => {
    write(ctx, label.slice(0, 21), x, top + 26 + i * 21, 13, value ? color.dim : color.mark);
    if (value) write(ctx, value, x + 170, top + 26 + i * 21, size, color.text, 'right');
  });
}

// ---- The biggest screen that fits, with its numbers beside it or, on a phone, below it ----
mv.on('frame', ({ ctx, width, height, time, boat, photo }) => {
  if (photo || !boat || !known(boat.lat)) return;
  if (mapShown !== Boolean(mv.parts.minimap)) { mapShown = !mapShown; showButtons(); }
  const small = isPhone({ width, height });
  let size, spot;
  for (size of small ? [210, 190, 170, 150, 130, 116] : [480, 440, 400, 360, 330, 300]) {
    spot = mv.free({ width: small ? size : size + 190, height: small && size > 120 ? size + 36 : size, near: 'bottom-left' });
    if (spot) break;
  }
  if (!spot) return;
  color = { night, bright }[mv.palette] ?? day;
  const boats = echoes(boat);
  const { x, y } = spot;
  // By itself the range is such that the three nearest boats are on the screen
  const far = boats.length ? boats[Math.min(2, boats.length - 1)].nm * 1.15 : 4;
  range = chosen[choice] ?? ranges.find(nm => nm >= far) ?? 200;
  if (!small) drawData(ctx, x + size + 8, y, boat, boats);
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  drawScope(ctx, size, boat, boats, time);
  ctx.restore();
  if (!small || size < 120) return;
  ctx.fillStyle = '#030e08cc';
  ctx.fillRect(x, y + size + 2, size, 34);
  write(ctx, range + ' nm ' + (headUp ? 'HEAD UP' : 'NORTH UP'), x + size / 2, y + size + 16, 12, color.text, 'center');
  if (boats.length) write(ctx, '□ ' + bearing(boats[0].bearing) + ' ' + miles(boats[0].nm), x + size / 2, y + size + 31, 12, color.mark, 'center');
});
`;
