// Copied from marineverse-frontend/src/globe3d/mods/examples/nineties.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Shareware 90s

=== layout.json
{
  "desktop": {
    "bar": ["stw", "land"],
    "parts": {
      "camera-hint": { "hidden": true },
      "minimap": { "move": [0, -100] },"helm": { "move": [0, -100] }, "joystick": { "move": [0, -100] },
      "motor": { "move": [0, -100] }, "anchor": { "move": [0, -100] }, "sails": { "move": [0, -100] }
    }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #5f5a53;
  --globe-ui-surface-strong: #5f5a53;
  --globe-ui-fg: #fff3d6;
  --globe-ui-muted: #e0d3b4;
  --globe-ui-border: #3a362f;
  --hud-accent: #ffb000;
  --hud-accent-fg: #1a0f00;
  --hud-radius: 0px;
  --globe-ui-font: Verdana, Tahoma, sans-serif;
  --hud-port: #ff9a8a;
  --hud-stbd: #6fd98a;
  --hud-shadow: inset 3px 3px 0 #a8a294, inset -3px -3px 0 #35312b, 0 0 0 1px #000;
}
[data-picture] { filter: sepia(0.25) saturate(1.25) contrast(1.25) brightness(0.9); }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * { font-family: var(--globe-ui-font) !important; }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="joystick"] > *, [data-part="minimap"],
[data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: #5f5a53 !important;
  border: 0 !important;
  box-shadow: var(--hud-shadow) !important;
}
/* Pressed in while its panel is open */
[data-part][aria-expanded="true"] { background: #3f3b35 !important; box-shadow: inset 3px 3px 0 #26231f, inset -3px -3px 0 #a8a294 !important; }
[data-part="joystick"] > * > :last-child { background: #ffb000 !important; box-shadow: var(--hud-shadow) !important; }
[data-reading] strong { color: #ffb000; text-shadow: 1px 1px 0 #000; }
/* The map lies over an inner edge, so it has a border */
[data-part="minimap"] { border: 3px outset #8f897c !important; box-shadow: 0 0 0 1px #000 !important; }
/* An opened panel comes to where the helm was moved to, so the helm makes way */
[data-screen="desktop"] div:has(> div > [data-part][aria-expanded="true"]) [data-part="helm"] { visibility: hidden; }
[data-part="minimap"][data-state="expanded"] > :last-child { filter: sepia(0.5) contrast(1.1); }
[data-part="minimap"][data-state="expanded"] > :first-child * { background: #5f5a53 !important; color: #fff3d6 !important; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 10px !important; font-size: 12px !important; }
[data-bar] span, [data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 11px !important; }
[data-part="camera"] button * { background: none !important; color: #fff3d6 !important; }
/* Phones: only who has the helm */
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
[data-screen="phone"] [data-part="helm"] > :last-child { gap: 6px; padding: 4px 8px !important; font-size: 12px !important; }
[data-part="motor"] > span:last-child { bottom: 4px !important; }
/* Wide letters need a wider card */
[data-part="boat-card"] { max-width: 420px !important; }

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
// Stone, painted once: grey with random grains
const tile = new OffscreenCanvas(96, 96);
const grain = tile.getContext('2d');
grain.fillStyle = '#6f6a62';
grain.fillRect(0, 0, 96, 96);
for (let i = 0; i < 2600; i++) {
  grain.fillStyle = ['#7d776d', '#645f57', '#58544c', '#8a8478'][i % 4];
  grain.fillRect(Math.floor(Math.random() * 48) * 2, Math.floor(Math.random() * 48) * 2, 2, 2);
}

// Light over dark looks raised, dark over light looks sunk
function edges(ctx, x, y, w, h, light, dark) {
  for (const [color, a, b] of [[light, x, y], [dark, x + w - 3, y + h - 3]]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, b, w, 3);
    ctx.fillRect(a, y, 3, h);
  }
}
function stone(ctx, x, y, w, h) {
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(x, y, w, h);
  edges(ctx, x, y, w, h, '#a8a294', '#35312b');
}
function hole(ctx, x, y, w, h, color) {
  ctx.fillStyle = color ?? '#120c08';
  ctx.fillRect(x, y, w, h);
  edges(ctx, x, y, w, h, '#35312b', '#a8a294');
}
function label(ctx, text, x, y, color = '#fff3d6', align = 'center') {
  ctx.font = 'bold 12px Verdana, Tahoma, sans-serif';
  ctx.textAlign = align;
  ctx.fillStyle = '#000'; // a hard shadow
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// Numbers of seven lamps, a to g: top, two right, bottom, two left, middle
const LAMPS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g', ' ': '' };
const BARS = { a: [0.14, 0, 0.72, 0.1], b: [0.86, 0.06, 0.16, 0.4], c: [0.86, 0.54, 0.16, 0.4], d: [0.14, 0.9, 0.72, 0.1], e: [0, 0.54, 0.16, 0.4], f: [0, 0.06, 0.16, 0.4], g: [0.14, 0.45, 0.72, 0.1] };
function lamps(ctx, text, right, y, h, color) {
  const w = h * 0.52;
  let x = right;
  for (const sign of [...text].reverse()) {
    if (sign === '.') { ctx.fillStyle = color; ctx.fillRect(x - h * 0.13, y + h * 0.9, h * 0.1, h * 0.1); continue; }
    x -= w * 1.3;
    for (const bar in BARS) {
      const [bx, by, bw, bh] = BARS[bar];
      ctx.fillStyle = LAMPS[sign].includes(bar) ? color : '#ffffff12'; // unlit lamps still show a little
      ctx.fillRect(x + bx * w, y + by * h, bw * w, bh * h);
    }
  }
}
const known = (value, digits, signs) => (value == null ? '--' : Math.abs(value).toFixed(digits)).padStart(signs, ' ');

function number(ctx, x, y, w, h, name, text, color) {
  stone(ctx, x, y, w, h);
  hole(ctx, x + 8, y + 8, w - 16, h - 28);
  lamps(ctx, text, x + w - 14, y + 15, h - 42, color);
  label(ctx, name, x + w / 2, y + h - 8);
}

// A strip of the compass
function strip(ctx, x, y, w, h, heading) {
  hole(ctx, x, y, w, h);
  if (heading == null) return;
  for (let b = Math.ceil((heading - 50) / 5) * 5; b < heading + 50; b += 5) {
    const at = x + w / 2 + (b - heading) * w / 110;
    const name = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(b + 360) % 360 / 45];
    if (name) label(ctx, name, at, y + h / 2 + 4, '#ffb000');
    else { ctx.fillStyle = '#b07a10'; ctx.fillRect(at - 1, y + h / 2 - 3, 2, 7); }
  }
  ctx.fillStyle = '#ff3a1c';
  ctx.fillRect(x + w / 2 - 1, y + 3, 2, 9);
}

// Your boat and the wind on it. Red: into the wind
function portrait(ctx, x, y, w, h, twa) {
  stone(ctx, x, y, w, h);
  hole(ctx, x + 7, y + 7, w - 14, h - 14, twa != null && Math.abs(twa) < 30 ? '#6b1a10' : '#1d4a5c');
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(h / 96, h / 96);
  ctx.fillStyle = '#c98b4a';
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(9, -6); ctx.lineTo(9, 16); ctx.lineTo(-9, 16); ctx.lineTo(-9, -6);
  ctx.fill();
  if (twa != null) {
    ctx.rotate(twa * Math.PI / 180);
    ctx.fillStyle = '#ffd84a';
    ctx.fillRect(-2, -38, 4, 8);
    ctx.beginPath(); ctx.moveTo(-7, -31); ctx.lineTo(7, -31); ctx.lineTo(0, -22); ctx.fill();
  }
  ctx.restore();
}

function lights(ctx, x, y, w, h, boat) {
  stone(ctx, x, y, w, h);
  [['ANCHOR', boat.anchor?.depth, '#ffb000'], ['MOTOR', boat.motor?.on, '#5dd83a'], ['GUSTS', mv.weather?.gustKnots > 25, '#ff3a1c']].forEach(([name, on, color], i) => {
    hole(ctx, x + 12, y + 11 + i * 27, 20, 20, on ? color : '#2a2620');
    label(ctx, name, x + 40, y + 25 + i * 27, '#fff3d6', 'left');
  });
}

// Chequered dots over the picture
const dots = new OffscreenCanvas(4, 4);
const dot = dots.getContext('2d');
dot.fillStyle = '#1a0f0033';
dot.fillRect(2, 0, 2, 2);
dot.fillRect(0, 2, 2, 2);

mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = ctx.createPattern(dots, 'repeat');
  ctx.fillRect(0, 0, width, height);
  if (photo) return edges(ctx, 0, 0, width, height, '#a8a294', '#35312b');
  if (!boat) return;
  if (width <= 700 || height <= 500) { // on a phone only the picture, and none on its side
    const spot = height > 500 && mv.free({ width: 92, height: 92, near: 'left' });
    return spot && portrait(ctx, spot.x, spot.y, 92, 92, boat.twa);
  }
  // The status bar. layout.json has moved the controls above it. A tablet has no room for the lights and the battery
  const small = width < 1000;
  const y = height - 96, w = (width - 104) / 2, a = w * (small ? 0.5 : 0.36), long = small ? w : w - a;
  number(ctx, 0, y, a, 96, 'SPEED', known(boat.sog, 1, 4), '#ff3a1c');
  number(ctx, a, y, a, 96, 'WIND', known(boat.tws, 1, 4), '#ffb000');
  if (!small) lights(ctx, a * 2, y, w - a * 2, 96, boat);
  portrait(ctx, w, y, 104, 96, boat.twa);
  stone(ctx, w + 104, y, long, 96);
  strip(ctx, w + 114, y + 10, long - 20, 56, boat.hdg);
  label(ctx, 'HEADING ' + known(boat.hdg, 0, 3), w + 104 + long / 2, y + 86);
  if (!small) number(ctx, width - a, y, a, 96, 'BATTERY %', known(boat.motor?.battery, 0, 3), '#ff3a1c');
});
`;
