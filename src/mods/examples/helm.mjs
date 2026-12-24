// Copied from marineverse-frontend/src/globe3d/mods/examples/helm.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Helm display

=== layout.json
{
  "desktop": {
    "bar": ["cog", "current", "battery"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "sails", "anchor", "motor", "battery", "land", "port", "waypoint"],
    "parts": { "camera-hint": { "hidden": true } }
  },
  "phone": {
    "bar": ["sog", "tws", "awa"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "sails", "anchor", "motor", "battery", "land", "port", "waypoint"],
    "parts": { "camera-hint": { "hidden": true } }
  }
}

=== style.css
/* Day: white on black, as on most helm displays */
:root {
  --globe-ui-surface: #0a0e12f2;
  --globe-ui-surface-strong: #0a0e12;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #a3b5c2;
  --globe-ui-border: #3a424a;
  --hud-accent: #ffc21a;
  --hud-accent-fg: #0a0e12;
  --hud-radius: 9px;
  --globe-ui-font-mono: "Helvetica Neue", Arial, sans-serif; /* the numbers */
}
/* Night: only red, so that the eyes stay used to the dark */
:root[data-palette="night"] {
  --globe-ui-surface: #0c0202f2;
  --globe-ui-surface-strong: #0c0202;
  --globe-ui-fg: #d83c26;
  --globe-ui-muted: #a83020;
  --globe-ui-border: #4a120a;
  --hud-accent: #d83c26;
  --hud-port: #d83c26;
  --hud-stbd: #a02a18;
}
/* Dusk: the same, softer. Bright, for sunlight on the screen: nothing grey */
:root[data-palette="dusk"] {
  --globe-ui-surface: #080b0ef2;
  --globe-ui-surface-strong: #080b0e;
  --globe-ui-fg: #c4ccd2;
  --globe-ui-muted: #8495a1;
  --globe-ui-border: #2c343b;
  --hud-accent: #cc9a18;
  --hud-accent-fg: #080b0e;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #000000;
  --globe-ui-surface-strong: #000000;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #e0eaf0;
  --globe-ui-border: #8a98a4;
  --hud-accent: #ffd040;
  --hud-accent-fg: #000000;
}
/* The bar is one more display: a screen in a bezel */
[data-part="instruments"] > * {
  border: 5px solid #22272c !important;
  box-shadow: 0 0 0 1px #4a525a, 0 6px 16px #0008 !important;
}
[data-palette="night"] [data-part="instruments"] > * {
  border-color: #141112 !important;
  box-shadow: 0 0 0 1px #2a1512 !important;
}
/* The map is dark at night by itself, but its marks are not */
[data-palette="dusk"] [data-part="minimap"] { filter: brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"] { filter: grayscale(1) sepia(1) saturate(5) hue-rotate(-45deg) brightness(calc(0.45 * var(--globe-ui-dim, 1))); }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"] {
  border-radius: 9px !important;
}
/* The battery's line clear of the word above it */
[data-part="motor"] > span:last-child { bottom: 2px; }
/* A phone: the helm says it in one line */
@media (max-width: 700px) {
  [data-part="helm"] > * > span > strong + span { display: none; }
}
/* A tablet upright, a phone on its side: a shorter bar leaves the boat card its room */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-bar] { gap: 10px !important; }
}

=== keys.json
{
  "n": "script page"
}

=== script.js
// Helm display: the instruments at the wheel of a cruising yacht.
// One unit shows a big number with three small ones, one is the wind dial.
// Press N to turn the page. On a phone the bar shows three numbers instead.

// ---- Change these ----
// What to draw, the best first: the first that fits between the controls is used
const layouts = [
  { units: ['page', 'wind'], scale: 1.1 },
  { units: ['page', 'wind'], scale: 1 },
  { units: ['page'], scale: 1 },
];
const closeHauled = [20, 60]; // the red and green sectors, degrees from the bow
const pages = [ // the big number first, then three small ones
  ['sog', 'stw', 'hdg', 'depth'],
  ['hdg', 'cog', 'twd', 'tws'],
  ['waypoint', 'bearing', 'land', 'port'],
];

const day = {
  screen: '#04070a', text: '#ffffff', label: '#a3b5c2', line: '#33404a',
  port: '#ff3b30', starboard: '#1fd36c', apparent: '#ffc21a', true: '#62c8ff', alarm: '#ffc21a', metal: ['#4b535b', '#262b30', '#14171a'],
};
const night = {
  screen: '#080101', text: '#d83c26', label: '#a83020', line: '#4a120a',
  port: '#b82c18', starboard: '#64180c', apparent: '#d83c26', true: '#d83c26', alarm: '#d83c26', metal: ['#1c1a1a', '#121011', '#0a0909'],
};
const dusk = { ...day, text: '#c4ccd2', label: '#8495a1', port: '#c43630', starboard: '#1c9a54', apparent: '#cc9a18', true: '#4a98c0', alarm: '#cc9a18' };
const bright = { ...day, screen: '#000000', label: '#e0eaf0', line: '#8a98a4' };
const palettes = { day, dusk, night, bright };

// ---- Numbers as text. Not known (null) shows as dashes ----
const known = value => value !== null && value !== undefined;
const decimal = value => (known(value) ? value.toFixed(value < 99.95 ? 1 : 0) : '--.-');
const compass = value => (known(value) ? String(Math.round(value + 360) % 360).padStart(3, '0') + '°' : '---°');
const angle = value => (known(value) ? Math.abs(Math.round(value)) + '°' : '---°');

const readings = {
  sog: { label: 'SOG', unit: 'kt', text: boat => decimal(boat.sog) },
  stw: { label: 'STW', unit: 'kt', text: boat => decimal(boat.stw) },
  hdg: { label: 'HDG', unit: 'T', text: boat => compass(boat.hdg) },
  cog: { label: 'COG', unit: 'T', text: boat => compass(boat.cog) },
  twd: { label: 'TWD', unit: 'T', text: boat => compass(boat.twd) },
  tws: { label: 'TWS', unit: 'kt', text: boat => decimal(boat.tws), alarm: boat => boat.tws >= 34 },
  aws: { label: 'AWS', unit: 'kt', text: boat => decimal(boat.aws) },
  twa: { label: 'TWA', unit: '', text: boat => angle(boat.twa) },
  depth: { label: 'DEPTH', unit: 'm', text: boat => decimal(boat.anchor?.depth) },
  waypoint: { label: 'WPT', unit: 'nm', text: boat => decimal(boat.waypoint?.nm) },
  bearing: { label: 'BRG', unit: 'T', text: boat => compass(boat.waypoint?.bearing) },
  land: { label: 'LAND', unit: 'nm', text: boat => decimal(boat.landNm) },
  port: { label: 'PORT', unit: 'nm', text: boat => decimal(boat.portNm) },
};

let page = 0;
mv.on('page', () => { page = (page + 1) % pages.length; });

// ---- Drawing. A unit is 240 x 200, its screen starts at 8, 8 ----

function write(ctx, text, x, y, size, color, align = 'left') {
  ctx.font = 'bold ' + size + 'px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function box(ctx, x, y, width, height, radius, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

// The housing and the dark screen, the same for every unit
function drawCase(ctx, colors) {
  const metal = ctx.createLinearGradient(0, 0, 0, 200);
  colors.metal.forEach((color, i) => metal.addColorStop([0, 0.08, 1][i], color));
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  box(ctx, 0, 0, 240, 200, 14, metal);
  ctx.shadowColor = 'transparent';
  box(ctx, 8, 8, 224, 168, 6, colors.screen);
}

// A small number with its name above it. In alarm it blinks inverted
function drawField(ctx, name, boat, x, y, align, size, colors, time) {
  const { label, unit, text, alarm } = readings[name];
  const inverted = alarm?.(boat) && time % 1 < 0.6;
  if (inverted) box(ctx, align === 'left' ? x - 4 : x - size * 2 - 5, y - 12, size * 2 + 9, size + 18, 3, colors.alarm);
  write(ctx, unit ? label + ' ' + unit : label, x, y, 12, inverted ? colors.screen : colors.label, align);
  write(ctx, text(boat), x, y + size, size, inverted ? colors.screen : colors.text, align);
}

function drawNumbers(ctx, names, boat, colors, time) {
  const [main, ...small] = names;
  write(ctx, readings[main].label, 18, 31, 17, colors.label);
  write(ctx, readings[main].unit, 222, 31, 17, colors.label, 'right');
  write(ctx, readings[main].text(boat), 222, 108, 88, colors.text, 'right');
  ctx.fillStyle = colors.line;
  ctx.fillRect(8, 121, 224, 1.5);
  small.forEach((name, i) => {
    if (i > 0) ctx.fillRect(8 + i * 74.7, 121, 1.5, 55);
    drawField(ctx, name, boat, 16 + i * 74.7, 138, 'left', 23, colors, time);
    ctx.fillStyle = colors.line;
  });
}

// One dot for a page, the bright one is on show
function drawDots(ctx, current, colors) {
  pages.forEach((_, i) => {
    ctx.beginPath();
    ctx.arc(120 + (i - (pages.length - 1) / 2) * 14, 188, 3, 0, Math.PI * 2);
    ctx.fillStyle = i === current ? colors.text : colors.line;
    ctx.fill();
  });
}

const radians = degrees => degrees * Math.PI / 180;

// The bow is up. Angles go clockwise, to starboard, and are negative to port
function drawDial(ctx, boat, colors, time) {
  const radius = 77;
  ctx.save();
  ctx.translate(120, 93);

  // Close-hauled sectors
  const [from, to] = closeHauled;
  ctx.lineWidth = 11;
  ctx.strokeStyle = colors.starboard;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, radians(from - 90), radians(to - 90));
  ctx.stroke();
  ctx.strokeStyle = colors.port;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, radians(-to - 90), radians(-from - 90));
  ctx.stroke();

  // A tick every 10 degrees, a long one with its number every 30
  for (let degrees = -170; degrees <= 180; degrees += 10) {
    const long = degrees % 30 === 0;
    ctx.save();
    ctx.rotate(radians(degrees));
    ctx.fillStyle = long ? colors.text : colors.label;
    ctx.fillRect(long ? -1.25 : -0.6, -radius, long ? 2.5 : 1.2, long ? 12 : 7);
    ctx.restore();
    if (long && degrees !== 0) {
      write(ctx, Math.abs(degrees), Math.sin(radians(degrees)) * 55, -Math.cos(radians(degrees)) * 55 + 4, 11, colors.label, 'center');
    }
  }

  // True wind: a hollow pointer. Apparent wind: a bigger, solid one on top
  if (known(boat.twa)) drawPointer(ctx, boat.twa, radius, 8, 24, colors.true, colors.screen);
  if (known(boat.awa)) drawPointer(ctx, boat.awa, radius, 11, 32, colors.screen, colors.apparent);

  // The apparent wind angle in the middle, with an arrow to its side
  write(ctx, 'AWA', 0, -16, 12, colors.label, 'center');
  write(ctx, angle(boat.awa), 3, 14, 32, colors.text, 'center');
  if (known(boat.awa) && Math.round(boat.awa) % 180) {
    const side = Math.sign(boat.awa);
    ctx.beginPath();
    ctx.moveTo(side * 10, 22);
    ctx.lineTo(side * 10, 34);
    ctx.lineTo(side * 21, 28);
    ctx.fillStyle = side < 0 ? colors.port : colors.starboard;
    ctx.fill();
  }
  ctx.restore();

  // The corners of the screen, outside the dial
  drawField(ctx, 'tws', boat, 13, 21, 'left', 19, colors, time);
  drawField(ctx, 'twa', boat, 227, 21, 'right', 19, colors, time);
  drawField(ctx, 'aws', boat, 13, 151, 'left', 19, colors, time);
  drawField(ctx, 'twd', boat, 227, 151, 'right', 19, colors, time);
}

// A triangle on the rim that points to the middle: where the wind comes from
function drawPointer(ctx, degrees, radius, half, length, line, fill) {
  ctx.save();
  ctx.rotate(radians(degrees));
  ctx.beginPath();
  ctx.moveTo(-half, -radius);
  ctx.lineTo(half, -radius);
  ctx.lineTo(0, -radius + length);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = line;
  ctx.stroke();
  ctx.restore();
}

// ---- Every frame ----
const gap = 8;

// The first layout that has a free spot under the boat, clear of all controls
function place(height) {
  for (const { units, scale } of layouts) {
    const size = {
      width: units.length * (240 * scale + gap) - gap,
      height: 200 * scale,
    };
    const spot = mv.free({ ...size, near: 'bottom' });
    if (spot && spot.y > height * 0.6) return { units, scale, ...spot };
  }
  return null;
}

mv.on('frame', ({ ctx, width, height, time, boat, photo }) => {
  if (photo || width <= 700 || height <= 500) return; // a phone has its bar
  const placed = place(height);
  if (!placed) return;
  const colors = palettes[mv.palette];
  const data = boat ?? {};

  let left = placed.x;
  for (const unit of placed.units) {
    ctx.save();
    ctx.translate(left, placed.y);
    ctx.scale(placed.scale, placed.scale);
    drawCase(ctx, colors);
    if (unit === 'wind') {
      drawDial(ctx, data, colors, time);
    } else {
      drawNumbers(ctx, pages[page], data, colors, time);
      drawDots(ctx, page, colors);
    }
    ctx.restore();
    left += 240 * placed.scale + gap;
  }
});
`;
