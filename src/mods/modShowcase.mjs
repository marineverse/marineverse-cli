// Copied from marineverse-frontend/src/globe3d/mods/modShowcase.mjs by scripts/copy-mods.mjs. Change it there.
// Two whole mods as they are shared, both written by an AI from "Copy for AI" alone (2026-12-24): what that text is enough for

export const STORYBOOK = `MarineVerse mod 1: Storybook

=== layout.json
{
  "desktop": {
    "bar": ["sog", "hdg", "tws", "awa"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "sails", "anchor", "motor", "battery", "land", "port", "waypoint"],
    "sizes": { "sog": 1.3 },
    "parts": {
      "camera-hint": { "hidden": true },
      "instruments": { "size": 1.08, "move": [-8, 112] },
      "boat-card": { "move": [8, 6] },
      "minimap": { "move": [10, -10] },
      "helm": { "size": 1.12, "move": [0, -24] }
    }
  },
  "phone": {
    "bar": ["sog", "tws"],
    "details": ["hdg", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "anchor", "motor", "battery", "land", "port", "waypoint"],
    "sizes": { "sog": 1.2 },
    "parts": { "photo": { "hidden": true }, "camera-hint": { "hidden": true } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #fbf1dcf2;
  --globe-ui-surface-strong: #fbf1dc;
  --globe-ui-fg: #4a3728;
  --globe-ui-muted: #8a6a50;
  --globe-ui-border: #6b4e3a66;
  --hud-accent: #d9703f;
  --hud-radius: 18px;
}
[data-picture] { filter: sepia(0.3) saturate(1.55) brightness(1.3) contrast(0.7); }

[data-part], [data-part] button, [data-part] strong, [data-part] span, [data-part] small {
  font-family: "Bradley Hand", "Segoe Print", "Ink Free", "Noteworthy", "Comic Sans MS", cursive !important;
}
[data-part="boat-card"], [data-part="photo"], [data-part="fullscreen"],
[data-part="camera"] > button, [data-part="instruments"] > *, [data-part="helm"] > * {
  background: #fbf1dc !important;
  background-blend-mode: multiply !important;
  color: #4a3728 !important;
  border: 2px solid #5b4333 !important;
  border-radius: 22px 14px 26px 12px / 14px 24px 13px 26px !important;
  box-shadow: 2px 3px 0 #5b433355 !important;
  backdrop-filter: none !important;
}
[data-part="minimap"] {
  border: 3px solid #5b4333 !important;
  border-radius: 24px 14px 28px 13px / 14px 26px 13px 28px !important;
  box-shadow: 0 0 0 5px #fbf1dc, 3px 5px 0 5px #5b433355 !important;
  filter: sepia(0.35) saturate(0.9);
}
/* Room for the sun above and the text below when the box is open */
[data-part="instruments"] > * { --hud-max-height: 440px !important; }
[data-reading] strong { color: #b8512a !important; }

=== keys.json
{
  "m": "toggle minimap"
}

=== script.js
// A storybook page over the sea: paper edge, pencil clouds, a sun or moon, and a line of text.
const INK = '#5b4333';
const HAND = '"Bradley Hand", "Segoe Print", "Ink Free", "Noteworthy", "Comic Sans MS", cursive';
let weather = null;
let paper = null;

mv.on('weather', w => { weather = w; });
mv.on('images', () => { paper = null; });

// The same number for the same n, so a drawing trembles a little instead of flickering
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wobble = (n, by) => (rand(n) - 0.5) * 2 * by;

function pencil(ctx, points, seed, closed, by) {
  ctx.beginPath();
  const p = points.map(([x, y], i) => [x + wobble(seed + i, by), y + wobble(seed + i + 50, by)]);
  if (closed) {
    const last = p[p.length - 1];
    ctx.moveTo((last[0] + p[0][0]) / 2, (last[1] + p[0][1]) / 2);
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); });
    ctx.closePath();
  } else {
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
  }
}

const circle = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]);

// Clouds live on a map around the boat, in east and north, and the real wind carries them
const SPAN = 12;
const clouds = Array.from({ length: 28 }, (_, i) => ({ e: rand(i) * SPAN, n: rand(i + 40) * SPAN, size: 0.7 + rand(i + 80) * 0.6, seed: i * 200 }));

function drawCloud(ctx, x, y, s, seed, boil, dark) {
  const puffs = [[-1, 0.05, 0.42], [-0.45, -0.28, 0.55], [0.2, -0.38, 0.62], [0.8, -0.1, 0.48], [1.15, 0.12, 0.3]];
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(1.4, s * 0.045);
  ctx.strokeStyle = INK;
  puffs.forEach(([px, py, r], i) => { pencil(ctx, circle(px * s, py * s, r * s, 9), seed + i * 20 + boil, true, s * 0.03); ctx.stroke(); });
  ctx.fillStyle = dark ? '#d8cfc4' : '#fffaf0';
  puffs.forEach(([px, py, r], i) => { pencil(ctx, circle(px * s, py * s, r * s, 9), seed + i * 20 + boil, true, s * 0.03); ctx.fill(); });
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const hx = (-0.8 + i * 0.32) * s;
    pencil(ctx, [[hx, s * 0.22], [hx + s * 0.22, -s * 0.06]], seed + i * 7 + boil, false, 1);
    ctx.stroke();
  }
  ctx.restore();
}

function moveClouds(ctx, width, height, dt, boat, boil) {
  const from = weather.windFrom * Math.PI / 180;
  const step = weather.windKnots * 0.007 * dt;
  const heading = (boat && boat.hdg !== null ? boat.hdg : 0) * Math.PI / 180;
  const dark = weather.cloudPercent > 80;
  const count = Math.round(8 + weather.cloudPercent / 100 * 20);
  const seen = [];
  clouds.forEach((c, i) => {
    c.e = (c.e - Math.sin(from) * step + SPAN) % SPAN;
    c.n = (c.n - Math.cos(from) * step + SPAN) % SPAN;
    if (i >= count) return;
    const e = c.e - SPAN / 2, n = c.n - SPAN / 2;
    const ahead = e * Math.sin(heading) + n * Math.cos(heading);
    const right = e * Math.cos(heading) - n * Math.sin(heading);
    if (ahead < 0.5) return;
    const grow = Math.min(1, (SPAN / 2 - Math.max(Math.abs(e), Math.abs(n))) / 0.8);
    seen.push({ c, ahead, x: width / 2 + right / ahead * width * 0.45, y: height * (0.25 - 0.16 / ahead), s: height * 0.13 * c.size / Math.sqrt(ahead) * grow });
  });
  seen.sort((a, b) => b.ahead - a.ahead).forEach(({ c, x, y, s }) => drawCloud(ctx, x, y, s, c.seed, boil, dark));
}

function face(ctx, r, asleep) {
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 2;
  [-1, 1].forEach(side => {
    ctx.beginPath();
    if (asleep) { ctx.arc(side * r * 0.32, -r * 0.1, r * 0.13, 0.2, Math.PI - 0.2); ctx.stroke(); }
    else { ctx.arc(side * r * 0.32, -r * 0.12, r * 0.075, 0, 7); ctx.fill(); }
  });
  ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.36, 0.35, Math.PI - 0.35); ctx.stroke();
  ctx.fillStyle = '#e8805066';
  [-1, 1].forEach(side => { ctx.beginPath(); ctx.arc(side * r * 0.56, r * 0.2, r * 0.15, 0, 7); ctx.fill(); });
}

function drawSun(ctx, x, y, r, time, boil, dusk) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = dusk ? '#c9562f' : '#d98a2b';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI + time * 0.08;
    const far = r * (i % 2 ? 1.42 : 1.6);
    pencil(ctx, [[Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18], [Math.cos(a) * far, Math.sin(a) * far]], i * 9 + boil, false, 1.2);
    ctx.stroke();
  }
  pencil(ctx, circle(0, 0, r, 14), 700 + boil, true, 1.2);
  ctx.fillStyle = dusk ? '#f2935c' : '#fbd065';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  face(ctx, r, dusk);
  ctx.restore();
}

function drawMoon(ctx, x, y, r, time, boil) {
  ctx.save();
  ctx.translate(x, y);
  pencil(ctx, circle(0, 0, r * 1.5, 16), 900 + boil, true, 1.5);
  ctx.fillStyle = '#3f4a6bdd';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.9, 5.4);
  ctx.quadraticCurveTo(-r * 0.35, 0, Math.cos(0.9) * r, Math.sin(0.9) * r);
  ctx.fillStyle = '#fdf0c4';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fdf0c4';
  [[0.7, -0.35], [0.95, 0.3], [0.35, 0.1]].forEach(([sx, sy], i) => {
    const q = r * (0.1 + 0.04 * Math.sin(time * 2 + i * 2));
    ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI - Math.PI / 2, d = k % 2 ? q * 0.45 : q * 1.3; ctx.lineTo(sx * r + Math.cos(a) * d, sy * r + Math.sin(a) * d); }
    ctx.fill();
  });
  ctx.restore();
}

const WINDS = [[1, 'Not a breath of wind'], [4, 'A whisper of wind'], [7, 'A light breeze'], [11, 'A gentle breeze'], [17, 'A lively breeze'], [22, 'A fresh breeze'], [28, 'A strong wind'], [34, 'A blustery wind'], [48, 'A roaring gale'], [999, 'A mighty storm']];
const SIDES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

function story(w) {
  const wind = WINDS.find(([knots]) => w.windKnots < knots)[1];
  const from = w.windKnots < 1 ? '' : ' from the ' + SIDES[Math.round(w.windFrom / 45) % 8];
  let sky = '';
  if (w.code >= 95) sky = ', and thunder far away';
  else if ([71, 73, 75, 77, 85, 86].includes(w.code)) sky = ', and snow on the deck';
  else if (w.code >= 51) sky = ', and rain on the deck';
  else if (w.code === 45 || w.code === 48) sky = ', and fog all around';
  else if (w.daylight === 'night') sky = w.cloudPercent < 60 ? ', under the stars' : ', in the quiet night';
  else if (w.daylight === 'dusk') sky = ', as the light turns gold';
  else if (w.cloudPercent < 30) sky = ', and a sunny sky';
  return wind + from + sky;
}

function drawPage(ctx, width, height, boil) {
  const small = width < 700;
  const edge = small ? 6 : 10;
  const inside = [];
  const nx = Math.round(width / 60), ny = Math.round(height / 60);
  for (let i = 0; i <= nx; i++) inside.push([edge + (width - 2 * edge) * i / nx, edge]);
  for (let i = 1; i <= ny; i++) inside.push([width - edge, edge + (height - 2 * edge) * i / ny]);
  for (let i = nx - 1; i >= 0; i--) inside.push([edge + (width - 2 * edge) * i / nx, height - edge]);
  for (let i = ny - 1; i > 0; i--) inside.push([edge, edge + (height - 2 * edge) * i / ny]);
  if (!paper && mv.images.paper) paper = ctx.createPattern(mv.images.paper, 'repeat');
  ctx.save();
  ctx.fillStyle = '#ffd98a1f'; ctx.fillRect(0, 0, width, height);
  if (paper) { ctx.globalAlpha = 0.16; ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height); ctx.globalAlpha = 1; }
  // Loose pencil strokes, thick at the edges and thin toward the middle
  ctx.beginPath();
  for (let i = 0; i < (small ? 60 : 170); i++) {
    const side = i % 4, deep = rand(i + 3000) ** 2 * height * 0.2, along = rand(i + 3300);
    const x = side === 0 ? deep : side === 1 ? width - deep : along * width;
    const y = side === 2 ? deep : side === 3 ? height - deep : along * height;
    const long = 14 + rand(i + 3600) * 26;
    ctx.moveTo(x, y); ctx.lineTo(x + long, y - long * 0.8);
  }
  ctx.strokeStyle = '#5b433340'; ctx.lineWidth = 1.3; ctx.stroke();
  pencil(ctx, inside, 1200, true, 3);
  ctx.rect(0, 0, width, height);
  ctx.fillStyle = '#fbf1dc';
  ctx.fill('evenodd');
  if (paper) { ctx.globalAlpha = 0.45; ctx.fillStyle = paper; ctx.fill('evenodd'); ctx.globalAlpha = 1; }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  pencil(ctx, inside, 1200, true, 3); ctx.stroke();
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1;
  pencil(ctx, inside, 1500, true, 4); ctx.stroke();
  ctx.restore();
}

function drawText(ctx, width, height, words) {
  const small = width < 700;
  let size = small ? 17 : 25;
  ctx.save();
  ctx.font = \`bold \${size}px \${HAND}\`;
  const room = width - 60;
  if (ctx.measureText(words).width > room) { size = size * room / ctx.measureText(words).width; ctx.font = \`bold \${size}px \${HAND}\`; }
  const w = ctx.measureText(words).width + size * 2, h = size * 1.9;
  // On a phone where there is room, or not at all
  const spot = small ? mv.free({ width: w + 10, height: h + 4, near: 'center' }) : { x: width / 2 - w / 2 - 5, y: height - h - 8 };
  if (!spot) { ctx.restore(); return; }
  const x = spot.x + 5, y = spot.y + 2;
  const strip = [[x, y], [x + w / 2, y - 2], [x + w, y], [x + w + 5, y + h / 2], [x + w, y + h], [x + w / 2, y + h + 1], [x, y + h], [x - 5, y + h / 2]];
  ctx.beginPath();
  strip.forEach(([a, b], i) => ctx.lineTo(a + wobble(i + 5, 2), b + wobble(i + 25, 2)));
  ctx.closePath();
  ctx.fillStyle = '#fbf1dc'; ctx.fill();
  if (paper) { ctx.globalAlpha = 0.45; ctx.fillStyle = paper; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#4a3728';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(words, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

mv.on('frame', ({ ctx, width, height, dt, time, boat }) => {
  const boil = Math.floor(time * 3) % 4 * 1000;
  if (weather) moveClouds(ctx, width, height, dt, boat, boil);
  drawPage(ctx, width, height, boil);
  if (!weather) return;
  const r = width < 700 ? 20 : 32;
  const x = width - r * 1.6 - 22, y = width < 700 ? height * 0.4 : r * 1.6 + 18;
  if (weather.daylight === 'night') drawMoon(ctx, x, y, r, time, boil);
  else drawSun(ctx, x, y, r, time, boil, weather.daylight === 'dusk');
  if (weather.daylight !== 'night' && weather.cloudPercent > 60) drawCloud(ctx, x - r * 0.9, y + r * 0.95, r * 0.75, 4000, boil, weather.cloudPercent > 80);
  drawText(ctx, width, height, story(weather));
});
`;

export const JET_HUD = `MarineVerse mod 1: Jet HUD
=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "tws", "twa"],
    "details": ["hdg", "sog", "stw", "cog", "tws", "twa", "twd", "sails", "motor", "anchor"],
    "parts": {
      "boat-card": { "hidden": true },
      "clock": { "hidden": true },
      "races": { "hidden": true },
      "camera": { "hidden": true },
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true },
      "fullscreen": { "hidden": true },
      "instruments": { "hidden": true },
      "helm": { "hidden": true },
      "joystick": { "hidden": true },
      "minimap": { "hidden": true }
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "tws"],
    "details": ["hdg", "sog", "tws", "twa"],
    "parts": {
      "boat-card": { "hidden": true },
      "clock": { "hidden": true },
      "races": { "hidden": true },
      "camera": { "hidden": true },
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true },
      "fullscreen": { "hidden": true },
      "helm": { "hidden": true },
      "minimap": { "hidden": true }
    }
  }
}
=== style.css
:root {
  --globe-ui-surface: #00140a99;
  --globe-ui-surface-strong: #00140ae6;
  --globe-ui-fg: #6dff9c;
  --globe-ui-muted: #58dd88;
  --globe-ui-border: #6dff9c99;
  --hud-accent: #6dff9c;
  --hud-radius: 0px;
}
[data-part] { font-family: ui-monospace, Menlo, Consolas, monospace !important; }
[data-picture] { filter: brightness(0.8) saturate(0.85); }
=== keys.json
{
  "1": "open sails",
  "2": "open motor",
  "3": "open anchor"
}
=== script.js
// Fighter jet head-up display: heading tape, two speed tapes, wind arrow.
const GREEN = '#6dff9c';
const DARK = 'rgba(0, 20, 10, 0.6)';
const FONT = 'ui-monospace, Menlo, Consolas, monospace';
const known = v => typeof v === 'number' && isFinite(v);

// Every line and letter gets a dark edge, to stay readable on a bright sky.
function ink(ctx) {
  ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, align = 'center') {
  ctx.font = '600 ' + size + 'px ' + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.strokeText(s, x, y);
  ctx.fillStyle = GREEN; ctx.fillText(s, x, y);
}
function box(ctx) {
  ctx.fillStyle = DARK; ctx.fill();
  ink(ctx);
}
// 1 on the tape, down to 0 at its ends.
const fade = room => Math.max(0, Math.min(1, room / 30));

// Top: a ladder of headings, 5 px a degree. Rungs with hooked ends every 10.
function headingTape(ctx, cx, y, half, hdg) {
  const step = 5;
  if (known(hdg)) {
    for (let d = Math.ceil((hdg - half / step) / 5) * 5; d <= hdg + half / step; d += 5) {
      const x = cx + (d - hdg) * step;
      const deg = ((d % 360) + 360) % 360;
      ctx.globalAlpha = fade(half - Math.abs(x - cx));
      ctx.beginPath();
      if (deg % 10 === 0) {
        ctx.moveTo(x - 7, y + 24); ctx.lineTo(x, y + 24); ctx.lineTo(x, y + 38); ctx.lineTo(x + 7, y + 38);
      } else {
        ctx.moveTo(x, y + 31); ctx.lineTo(x, y + 38);
      }
      ink(ctx);
      const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg];
      if (deg % 10 === 0) text(ctx, name || String(deg / 10).padStart(2, '0'), x, y + 11, name ? 18 : 14);
    }
    ctx.globalAlpha = 1;
  }
  // The pointer and the exact heading.
  ctx.beginPath();
  ctx.moveTo(cx - 34, y + 53); ctx.lineTo(cx - 8, y + 53); ctx.lineTo(cx, y + 44); ctx.lineTo(cx + 8, y + 53);
  ctx.lineTo(cx + 34, y + 53); ctx.lineTo(cx + 34, y + 80); ctx.lineTo(cx - 34, y + 80);
  ctx.closePath();
  box(ctx);
  text(ctx, known(hdg) ? String(Math.round(hdg + 360) % 360).padStart(3, '0') + '\\u00b0' : '---', cx + 3, y + 68, 19);
}

// Sides: a tape that slides past a box with the value. side -1 is left, 1 is right.
function speedTape(ctx, x, cy, half, value, label, side) {
  const step = 26;
  ctx.beginPath();
  ctx.moveTo(x + side * 14, cy - half); ctx.lineTo(x, cy - half);
  ctx.lineTo(x, cy + half); ctx.lineTo(x + side * 14, cy + half);
  ink(ctx);
  if (known(value)) {
    for (let n = Math.max(0, Math.ceil((value - half / step) * 2)); n / 2 <= value + half / step; n++) {
      const y = cy - (n / 2 - value) * step;
      const whole = n % 2 === 0;
      ctx.globalAlpha = fade(half - Math.abs(y - cy)) * fade((Math.abs(y - cy) - 14) * 3);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + side * (whole ? 12 : 6), y);
      ink(ctx);
      if (n % 4 === 0 && Math.abs(y - cy) > 24) text(ctx, String(n / 2), x + side * 19, y, 14, side < 0 ? 'right' : 'left');
    }
    ctx.globalAlpha = 1;
  }
  // The box, with its point on the line.
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(x + side * 9, cy - 15); ctx.lineTo(x + side * 74, cy - 15);
  ctx.lineTo(x + side * 74, cy + 15); ctx.lineTo(x + side * 9, cy + 15);
  ctx.closePath();
  box(ctx);
  text(ctx, known(value) ? value.toFixed(1) : '--.-', x + side * 41, cy + 1, 21);
  text(ctx, label, x + side * 36, cy - half - 14, 14);
  text(ctx, 'KT', x + side * 36, cy + half + 14, 13);
}

// Middle: an open ring, bow up. The arrow sits on the ring and flies with the wind.
function windArrow(ctx, cx, cy, r, twa) {
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  for (let a = 0; a < 360; a += 30) {
    const t = a * Math.PI / 180, len = a % 90 === 0 ? 12 : 6;
    ctx.moveTo(cx + Math.sin(t) * r, cy - Math.cos(t) * r);
    ctx.lineTo(cx + Math.sin(t) * (r + len), cy - Math.cos(t) * (r + len));
  }
  ink(ctx);
  ctx.globalAlpha = 1;
  if (!known(twa)) return;
  const t = twa * Math.PI / 180;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t);
  ctx.beginPath();
  ctx.moveTo(0, -r - 42); ctx.lineTo(0, -r - 16);
  ctx.moveTo(-10, -r - 16); ctx.lineTo(0, -r + 3); ctx.lineTo(10, -r - 16); ctx.closePath();
  box(ctx);
  ctx.restore();
  text(ctx, Math.abs(Math.round(twa)) + '\\u00b0 ' + (twa < 0 ? 'PORT' : 'STBD'), cx + Math.sin(t) * (r + 78), cy - Math.cos(t) * (r + 56), 14);
}

mv.on('frame', ({ ctx, width, height, boat }) => {
  if (width <= 700 || !boat) return;
  const cx = width / 2, cy = height / 2;
  const half = Math.min(170, height * 0.26);
  const side = Math.min(330, width * 0.32);
  headingTape(ctx, cx, 14, Math.min(230, width * 0.22), boat.hdg);
  speedTape(ctx, cx - side, cy, half, boat.sog, 'SPEED', -1);
  speedTape(ctx, cx + side, cy, half, boat.tws, 'TRUE WIND', 1);
  windArrow(ctx, cx, cy + 20, Math.min(130, height * 0.21), boat.twa);
});
`;
