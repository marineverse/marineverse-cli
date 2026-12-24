// Copied from marineverse-frontend/src/globe3d/mods/examples/lcd.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Old LCD

=== layout.json
{
  "desktop": {
    "bar": ["tws", "twd", "battery"],
    "parts": { "camera-hint": { "hidden": true } }
  },
  "phone": {
    "bar": ["sog", "awa", "aws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true } }
  }
}

=== style.css
/* The housing is black plastic, the keys are rubber, the glass is grey-green */
:root {
  --globe-ui-surface: #26282a;
  --globe-ui-surface-strong: #1b1d1e;
  --globe-ui-fg: #eef0ea;
  --globe-ui-muted: #b4bab0;
  --globe-ui-border: #0a0b0b;
  --globe-ui-raised: #3a3d3f;
  --hud-accent: #a9b593;
  --hud-accent-fg: #12160f;
  --hud-radius: 9px;
  --hud-shadow: 0 0 0 1px #000, 0 4px 10px #0007;
  --mod-glass: linear-gradient(170deg, #b6c0a2, #98a485);
  --mod-ink: #12160f;
  --mod-knob: #6a6e70;
}
:root[data-palette="dusk"] {
  --globe-ui-surface: #1c1e1f; --globe-ui-surface-strong: #141616; --globe-ui-raised: #2c2f30;
  --globe-ui-fg: #cfd3c8; --globe-ui-muted: #9aa094;
  --hud-accent: #8d9a78; --mod-glass: linear-gradient(170deg, #8f9b7a, #78846a); --mod-knob: #4a4d4f;
}
/* Strong sun: no greys */
:root[data-palette="bright"] {
  --globe-ui-surface: #0c0d0d; --globe-ui-surface-strong: #000; --globe-ui-fg: #fff; --globe-ui-muted: #fff;
  --hud-accent: #dbe4c8; --mod-glass: linear-gradient(170deg, #dbe4c8, #c6d1b2); --mod-ink: #000;
}
/* The backlight, turned low */
:root[data-palette="night"] {
  --globe-ui-surface: #0e0b0a; --globe-ui-surface-strong: #0a0807; --globe-ui-raised: #1d140f;
  --globe-ui-fg: #b8652a; --globe-ui-muted: #8f4e20;
  --hud-accent: #a35018; --hud-accent-fg: #070300; --hud-port: #b04a2a; --hud-stbd: #b8652a;
  --mod-glass: linear-gradient(170deg, #a35018, #934510); --mod-ink: #070300; --mod-knob: #2c1c12;
}
/* No shine on the rubber then */
[data-palette="night"] [data-part] { --mod-shine: #ffffff12; }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * { font-family: "Helvetica Neue", Arial, sans-serif !important; }
/* Rubber keys: soft and raised */
[data-part="boat-card"], [data-part="races"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="joystick"] > * {
  background: linear-gradient(var(--mod-shine, #ffffff1c), #0000 45%, #0005), var(--globe-ui-surface) !important;
  border: 2px solid #0a0b0b !important;
  box-shadow: inset 0 1px 1px var(--mod-shine, #ffffff3d), 0 2px 0 #000, 0 5px 10px #0007 !important;
}
/* Pressed */
[data-part][aria-expanded="true"] { box-shadow: inset 0 3px 6px #000 !important; color: var(--hud-accent) !important; }
[data-part="joystick"] > * > :last-child { background: radial-gradient(circle at 50% 35%, var(--mod-knob), #1b1d1e 75%) !important; box-shadow: inset 0 1px 2px var(--mod-shine, #fff6), 0 3px 6px #000 !important; }
[data-part="minimap"] { border: 5px solid #1b1d1e !important; border-radius: 9px !important; }
/* The bar is a window: script.js draws its digits, as there is no such font. The words stay for those who have them read aloud */
[data-part="instruments"] > :not([data-open]) { background: none !important; border: 0 !important; box-shadow: none !important; backdrop-filter: none !important; }
[data-bar] { width: 330px; height: 66px; }
[data-part="instruments"] > :not([data-open]) [data-bar] > span { opacity: 0; }
/* Opened: all of it on the glass */
[data-part="instruments"] > [data-open] { background: var(--mod-glass) !important; border: 5px solid #1b1d1e !important; --glass-fg: var(--mod-ink); --glass-muted: var(--mod-ink); --hud-port: var(--mod-ink); --hud-stbd: var(--mod-ink); color: var(--mod-ink); }
/* At night so much glass would be too bright: amber words on black */
[data-palette="night"] [data-part="instruments"] > [data-open] { background: #0a0807 !important; --glass-fg: #b8652a; --glass-muted: #8f4e20; --hud-port: #b8652a; --hud-stbd: #b8652a; color: #b8652a; }
/* Room for "Down 25 m" */
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 8px !important; font-size: 13px !important; }
[data-part="anchor"] > span { margin: 0 !important; }
[data-part="motor"] > span:last-child { bottom: 3px !important; }
[data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 11px !important; }
/* Phones: the window as wide as the view, the helm in one line */
@media (max-width: 700px) { [data-bar] { width: calc(100cqw - 32px); height: 80px; } }
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
[data-screen="phone"] [data-part="helm"] > :last-child { gap: 6px; padding: 4px 8px !important; font-size: 12px !important; }
@media (min-width: 701px) { [data-screen="phone"] [data-part="boat-card"] small { display: none; } }

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
// Cockpit instruments with liquid crystal glass: digits of seven segments, drawn here.

// ---- Seven segments, a to g: top, two right, bottom, two left, middle ----
const LIT = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g', ' ': '' };
// From where to where: x, y, x, y in digits' widths and half heights
const ENDS = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };
// The glass from light to dark, the segments, the unlit ones (they never vanish quite), the names, the housing's edge
const COLORS = {
  day: ['#b6c0a2', '#98a485', '#10150d', '#10150d14', '#eef0ea', '#4b4e50'],
  dusk: ['#8f9b7a', '#78846a', '#0a0e08', '#0a0e0818', '#cfd3c8', '#36393b'],
  night: ['#a35018', '#934510', '#070300', '#07030020', '#b8652a', '#2a1d14'],
  bright: ['#dbe4c8', '#c6d1b2', '#000', '#0000000d', '#fff', '#777'],
};
let [LIGHT, SHADE, DARK, GHOST, NAME, EDGE] = COLORS.day;

// Text that ends at "right", h high. signs: how many places the glass has
function digits(ctx, text, right, top, h, signs) {
  const thick = h * 0.13;
  const half = thick / 2;
  const w = h * 0.46;
  const step = w + thick * 2.45;
  const places = [];
  for (const sign of text) if (sign === '.') places.at(-1)[1] = true; else places.push([sign, false]);
  while (places.length < signs) places.unshift([' ', false]);
  ctx.save();
  ctx.transform(1, 0, -0.09, 1, right - places.length * step + thick * 1.6 + h * 0.09, top + half); // they lean a little
  places.forEach(([sign, dot], place) => {
    for (const name in ENDS) {
      const [x1, y1, x2, y2] = ENDS[name].map((end, i) => (i % 2 ? end * (h - thick) / 2 : place * step + end * w));
      ctx.fillStyle = (LIT[sign] ?? '').includes(name) ? DARK : GHOST;
      ctx.beginPath(); // a bar with pointed ends, and a hair between it and the next
      const [ax, ay] = x1 === x2 ? [0, 1] : [1, 0]; // along
      const at = (x, y, along, across) => ctx.lineTo(x + ax * along + ay * across, y + ay * along + ax * across);
      at(x1, y1, thick * 0.1, 0); at(x1, y1, half * 1.2, half); at(x2, y2, -half * 1.2, half);
      at(x2, y2, -thick * 0.1, 0); at(x2, y2, -half * 1.2, -half); at(x1, y1, half * 1.2, -half);
      ctx.fill();
    }
    ctx.fillStyle = dot ? DARK : GHOST;
    if (place < places.length - 1) ctx.fillRect(place * step + w + thick * 0.73, h - thick * 1.5, thick, thick);
  });
  ctx.restore();
}

function word(ctx, text, x, y, size = 11, align = 'left', color = DARK) {
  ctx.font = 'bold ' + size + 'px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function box(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}
function housing(ctx, x, y, w, h) {
  box(ctx, x, y, w, h, 9, EDGE);
  box(ctx, x + 1, y + 1, w - 2, h - 2, 8, '#1b1d1e');
}
function glass(ctx, x, y, w, h) {
  const light = ctx.createLinearGradient(x, y, x + w * 0.2, y + h);
  light.addColorStop(0, LIGHT);
  light.addColorStop(1, SHADE);
  box(ctx, x, y, w, h, 4, light);
  // It lies deep: a shadow along the top and the left
  ctx.fillStyle = '#0003';
  ctx.fillRect(x, y, w, 3);
  ctx.fillRect(x, y, 3, h);
}

// ---- What is shown. Not known: dashes ----
const number = (value, part = 0) => (value == null ? '--' : Math.abs(value).toFixed(part));
const speed = value => number(value, Math.abs(value) < 99.95 ? 1 : 0);
const course = value => (value == null ? '---' : String(Math.round(value) % 360).padStart(3, '0'));
const side = angle => (angle == null || Math.round(angle) === 0 ? '' : angle < 0 ? 'PORT' : 'STBD');

// Every unit is 170 x 170, with 146 x 124 of glass at 12, 12. Its name is printed under it
const UNITS = {
  SPEED(ctx, boat) {
    word(ctx, 'OVER GROUND', 20, 30);
    word(ctx, 'KN', 150, 30, 11, 'right');
    digits(ctx, speed(boat.sog), 150, 39, 52, 3);
    // 20 blocks, one for every half knot
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = i < Math.round((boat.sog ?? 0) * 2) ? DARK : GHOST;
      ctx.fillRect(20 + i * 6.5, 104, 5, 10);
    }
    ['0', '5', '10'].forEach((text, i) => word(ctx, text, 20 + i * 64.5, 127, 11, ['left', 'center', 'right'][i]));
  },
  WIND(ctx, boat) {
    // 36 pointers around the glass: the one where the wind comes from is dark
    const from = boat.awa == null ? -1 : Math.round((boat.awa + 360) / 10) % 36;
    for (let i = 0; i < 36; i++) {
      ctx.save();
      ctx.translate(85, 74);
      ctx.rotate(i * Math.PI / 18);
      ctx.fillStyle = i === from ? DARK : GHOST;
      ctx.beginPath();
      ctx.moveTo(-5, -59); ctx.lineTo(5, -59); ctx.lineTo(0, -40);
      ctx.fill();
      ctx.restore();
    }
    word(ctx, 'APP', 85, 52, 11, 'center');
    digits(ctx, number(boat.aws), 110, 57, 34, 2);
    word(ctx, 'KN', 85, 106, 11, 'center');
    word(ctx, number(boat.awa) + '°', 18, 28, 13);
    word(ctx, side(boat.awa), 152, 28, 11, 'right');
  },
  COMPASS(ctx, boat) {
    word(ctx, 'HEADING', 20, 30);
    word(ctx, '°T', 150, 30, 11, 'right');
    digits(ctx, course(boat.hdg), 150, 39, 52, 3);
    word(ctx, 'COURSE', 20, 122);
    digits(ctx, course(boat.cog), 151, 104, 23, 3);
  },
  LOG(ctx, boat) {
    word(ctx, boat.waypoint ? 'TO WAYPOINT' : 'TO LAND', 20, 30);
    word(ctx, 'NM', 150, 30, 11, 'right');
    digits(ctx, speed(boat.waypoint ? boat.waypoint.nm : boat.landNm), 150, 39, 52, 3);
    word(ctx, 'LOG', 20, 122);
    digits(ctx, number(mv.stats?.totalNm), 151, 104, 23, 5);
  },
};

// A unit is painted only when a number on it changes
const painted = {};
function unit(name, boat) {
  const { sog, aws, awa, hdg, cog, landNm, waypoint } = boat;
  const state = [sog, aws, awa, hdg, cog, landNm, waypoint?.nm].map(value => value?.toFixed(1)).join() + mv.stats?.totalNm + mv.palette;
  const one = painted[name] ??= { canvas: new OffscreenCanvas(340, 340) };
  if (one.state === state) return one.canvas;
  one.state = state;
  const ctx = one.canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 170, 170);
  housing(ctx, 0, 0, 170, 170);
  glass(ctx, 12, 12, 146, 124);
  UNITS[name](ctx, boat);
  word(ctx, name, 85, 157, 14, 'center', NAME);
  return one.canvas;
}

// The bar at the top, with the same readings as in layout.json
const BAR = {
  phone: [['SPEED', 'KN', boat => speed(boat.sog)], ['ANGLE', '°', boat => number(boat.awa), boat => side(boat.awa)], ['WIND', 'KN', boat => speed(boat.aws)]],
  desktop: [['WIND', 'KN', boat => speed(boat.tws)], ['FROM', '°T', boat => course(boat.twd)], ['BATTERY', '%', boat => number(boat.motor?.battery)]],
};
function bar(ctx, boat, phone) {
  const { left, top, width, height } = mv.parts?.instruments ?? {};
  if (!width || height > 90) return; // opened: then its own words are shown
  housing(ctx, left, top, width, height);
  const each = (width - 8) / 3;
  BAR[phone ? 'phone' : 'desktop'].forEach(([name, sign, value, extra], i) => {
    const right = left + each * (i + 1) - 6;
    glass(ctx, right - each + 12, top + 6, each - 4, height - 12);
    word(ctx, name, right - each + 18, top + 21);
    word(ctx, extra?.(boat) || sign, right, top + 21, 11, 'right');
    digits(ctx, value(boat), right + 2, top + 26, height - 38, 3);
  });
}

mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (photo || !boat) return;
  [LIGHT, SHADE, DARK, GHOST, NAME, EDGE] = COLORS[mv.palette] ?? COLORS.day;
  const phone = width <= 700 || height <= 500;
  bar(ctx, boat, phone);
  if (phone) return;
  // As many units in a row as there is room for under the boat
  for (const names of [['SPEED', 'WIND', 'COMPASS', 'LOG'], ['SPEED', 'WIND', 'COMPASS'], ['SPEED', 'WIND'], ['WIND']]) {
    const spot = mv.free({ width: names.length * 178 - 8, height: 170, near: 'bottom' });
    if (!spot || spot.y < height * 0.55) continue;
    names.forEach((name, i) => ctx.drawImage(unit(name, boat), spot.x + i * 178, spot.y, 170, 170));
    return;
  }
});
`;
