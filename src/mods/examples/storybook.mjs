// Copied from marineverse-frontend/src/globe3d/mods/examples/storybook.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Storybook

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
      "minimap": { "move": [10, -10] }
    }
  },
  "phone": {
    "bar": ["sog", "tws"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "sails", "anchor", "motor", "battery", "land", "port", "waypoint"],
    "sizes": { "sog": 1.2 },
    "parts": { "photo": { "hidden": true }, "camera-hint": { "hidden": true } }
  }
}

=== style.css
/* Paper, brown ink and a hand that draws */
:root {
  --globe-ui-surface: #fbf1dcf2;
  --globe-ui-surface-strong: #fbf1dc;
  --globe-ui-fg: #4a3728;
  --globe-ui-muted: #7d5c43;
  --globe-ui-border: #6b4e3a66;
  --hud-accent: #c25a2b;
  --hud-accent-fg: #fff8ea;
  --hud-radius: 18px;
  --mod-ink: #5b4333; /* the pencil */
  --mod-shadow: #5b433355;
  --mod-number: #b8512a;
}
/* The brightness the person chose, or the sun: dusk, night, and sunlight on the screen */
:root[data-palette="dusk"] {
  --globe-ui-surface: #54432ff2;
  --globe-ui-surface-strong: #54432f;
  --globe-ui-fg: #f0dcbc;
  --globe-ui-muted: #cbaf8c;
  --globe-ui-border: #c9a27a55;
  --hud-accent: #d9824f;
  --hud-accent-fg: #2a1d12;
  --mod-ink: #b08d6a;
  --mod-shadow: #1a100a66;
  --mod-number: #f0a06a;
}
:root[data-palette="night"] {
  --globe-ui-surface: #1e1610f2;
  --globe-ui-surface-strong: #1e1610;
  --globe-ui-fg: #b88a62;
  --globe-ui-muted: #8c6748;
  --globe-ui-border: #6b4e3a66;
  --hud-accent: #a8552f;
  --hud-accent-fg: #1e1610;
  --mod-ink: #6b4d38;
  --mod-shadow: #00000066;
  --mod-number: #c4663a;
  --hud-stbd: #5a8058;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #fffdf6;
  --globe-ui-surface-strong: #fffdf6;
  --globe-ui-fg: #24160c;
  --globe-ui-muted: #4a3220;
  --globe-ui-border: #24160c;
  --hud-accent: #a03c12;
  --hud-accent-fg: #ffffff;
  --mod-ink: #24160c;
  --mod-number: #8f3410;
}
[data-picture] { filter: sepia(0.3) saturate(1.55) brightness(1.3) contrast(0.7); }
[data-palette="dusk"] [data-picture] { filter: sepia(0.3) saturate(1.4) contrast(0.85); }
[data-palette="night"] [data-picture] { filter: sepia(0.3); }
[data-part], [data-part] button, [data-part] strong, [data-part] span, [data-part] small {
  font-family: "Bradley Hand", "Segoe Print", "Ink Free", "Noteworthy", "Comic Sans MS", cursive !important;
}
/* Every box is drawn with the same crooked pencil line */
[data-part="boat-card"], [data-part="photo"], [data-part="fullscreen"], [data-part="camera"] > button, [data-part="instruments"] > *,
[data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: var(--globe-ui-surface-strong) !important;
  border: 2px solid var(--mod-ink) !important;
  border-radius: 22px 14px 26px 12px / 14px 24px 13px 26px !important;
  box-shadow: 2px 3px 0 var(--mod-shadow) !important;
}
/* What is open has an orange line */
[data-part][aria-expanded="true"] { border-color: var(--hud-accent) !important; }
/* The battery's line clear of the word above it, and of the round corners */
[data-part="motor"] > span:last-child { bottom: 3px; left: 18px; right: 18px; }
[data-part="joystick"] > div {
  background: var(--globe-ui-surface) !important;
  opacity: 0.85;
  border: 2px solid var(--mod-ink) !important;
  border-radius: 50% 47% 52% 48% / 48% 52% 47% 50% !important;
}
[data-part="minimap"] {
  border: 3px solid var(--mod-ink) !important;
  border-radius: 24px 14px 28px 13px / 14px 26px 13px 28px !important;
  box-shadow: 0 0 0 5px var(--globe-ui-surface-strong), 3px 5px 0 5px var(--mod-shadow) !important;
  filter: sepia(0.35) saturate(0.9) brightness(var(--globe-ui-dim, 1));
}
[data-palette="dusk"] [data-part="minimap"] { filter: sepia(0.45) brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"] { filter: sepia(0.6) brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
/* The closed map is a button like the others */
[data-part="minimap"][data-state="collapsed"] { border-width: 2px !important; box-shadow: 2px 3px 0 var(--mod-shadow) !important; }
[data-screen="desktop"] [data-part="instruments"] > * { --hud-max-height: 440px !important; }
[data-reading] strong { color: var(--mod-number) !important; }
/* A phone: the helm says it in one line */
@media (max-width: 700px) {
  [data-part="helm"] > * > span > strong + span { display: none; }
  [data-part="helm"] > * { gap: 6px !important; padding: 6px 8px !important; }
  [data-part="helm"] strong { min-width: 66px; }
}
/* A tablet upright: a shorter bar */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-bar] [data-reading="awa"] { display: none !important; }
}

=== keys.json
{
  "m": "toggle minimap"
}

=== script.js
// A storybook page over the sea: paper edge, clouds, a sun or moon, and a line of text
// For the brightness of the view: the page, the pencil on it and in the sky, letters, clouds by fair and by bad weather, a warm haze, sun, moon
const palettes = {
  day: { paper: '#fbf1dc', ink: '#5b4333', line: '#5b4333', letters: '#4a3728', fair: '#fffaf0', grey: '#d8cfc4', haze: '#ffd98a1f', sun: '#fbd065', moon: '#fdf0c4' },
  bright: { paper: '#fffdf6', ink: '#24160c', line: '#24160c', letters: '#24160c', fair: '#ffffff', grey: '#d8cfc4', haze: '#ffd98a00', sun: '#ffd23c', moon: '#fff6d0' },
  dusk: { paper: '#54432f', ink: '#b08d6a', line: '#2e2118', letters: '#f0dcbc', fair: '#a58f78', grey: '#7d6e5f', haze: '#ff9a4a14', sun: '#d97f4c', moon: '#d9c48e' },
  night: { paper: '#1e1610', ink: '#6b4d38', line: '#6b4d38', letters: '#b88a62', fair: '#3a2e24', grey: '#2c231c', haze: '#00000000', sun: '#8a4a28', moon: '#a88c58' },
};
let colors = palettes.day;
const HAND = '"Bradley Hand", "Segoe Print", "Ink Free", "Noteworthy", "Comic Sans MS", cursive';
let weather = null;

mv.on('weather', w => { weather = w; });

// The same number for the same n, so a drawing trembles a little instead of flickering
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// A phone, upright or on its side
const isSmall = (width, height) => width <= 700 || height <= 500;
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

// Clouds live on a map around the boat, in east and north. The real wind carries them
const SPAN = 12;
const clouds = Array.from({ length: 28 }, (_, i) => ({ e: rand(i) * SPAN, n: rand(i + 40) * SPAN, size: 0.7 + rand(i + 80) * 0.6, seed: i * 200 }));

function drawCloud(ctx, x, y, s, seed, boil, dark) {
  const puffs = [[-1, 0.05, 0.42], [-0.45, -0.28, 0.55], [0.2, -0.38, 0.62], [0.8, -0.1, 0.48], [1.15, 0.12, 0.3]];
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(1.4, s * 0.045);
  ctx.strokeStyle = colors.line;
  puffs.forEach(([px, py, r], i) => { pencil(ctx, circle(px * s, py * s, r * s, 9), seed + i * 20 + boil, true, s * 0.03); ctx.stroke(); });
  ctx.fillStyle = dark ? colors.grey : colors.fair;
  puffs.forEach(([px, py, r], i) => { pencil(ctx, circle(px * s, py * s, r * s, 9), seed + i * 20 + boil, true, s * 0.03); ctx.fill(); });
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
    seen.push({ c, ahead, x: width / 2 + right / ahead * width * 0.45, y: height * (0.25 - 0.16 / ahead), s: Math.min(width, height * 1.6) * 0.13 * c.size / Math.sqrt(ahead) * grow });
  });
  seen.sort((a, b) => b.ahead - a.ahead).forEach(({ c, x, y, s }) => drawCloud(ctx, x, y, s, c.seed, boil, dark));
}

function face(ctx, r, asleep) {
  ctx.strokeStyle = colors.line;
  ctx.fillStyle = colors.line;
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
  ctx.fillStyle = dusk && mv.palette === 'day' ? '#f2935c' : colors.sun;
  ctx.fill();
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  face(ctx, r, dusk);
  ctx.restore();
}

function drawMoon(ctx, x, y, r, time, boil) {
  ctx.save();
  ctx.translate(x, y);
  pencil(ctx, circle(0, 0, r * 1.5, 16), 900 + boil, true, 1.5);
  ctx.fillStyle = '#2a3146dd';
  ctx.fill();
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.9, 5.4);
  ctx.quadraticCurveTo(-r * 0.35, 0, Math.cos(0.9) * r, Math.sin(0.9) * r);
  ctx.fillStyle = colors.moon;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

const WINDS = [[1, 'Not a breath of wind'], [7, 'A light breeze'], [12, 'A gentle breeze'], [18, 'A lively breeze'], [28, 'A strong wind'], [40, 'A roaring gale'], [999, 'A mighty storm']];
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
  const small = isSmall(width, height);
  const edge = small ? 6 : 10;
  const inside = [];
  const nx = Math.round(width / 60), ny = Math.round(height / 60);
  for (let i = 0; i <= nx; i++) inside.push([edge + (width - 2 * edge) * i / nx, edge]);
  for (let i = 1; i <= ny; i++) inside.push([width - edge, edge + (height - 2 * edge) * i / ny]);
  for (let i = nx - 1; i >= 0; i--) inside.push([edge + (width - 2 * edge) * i / nx, height - edge]);
  for (let i = ny - 1; i > 0; i--) inside.push([edge, edge + (height - 2 * edge) * i / ny]);
  ctx.save();
  ctx.fillStyle = colors.haze; ctx.fillRect(0, 0, width, height);
  pencil(ctx, inside, 1200, true, 3);
  ctx.rect(0, 0, width, height);
  ctx.fillStyle = colors.paper;
  ctx.fill('evenodd');
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 1.8;
  pencil(ctx, inside, 1200, true, 3); ctx.stroke();
  ctx.restore();
}

function drawText(ctx, height, words) {
  const size = 20;
  ctx.save();
  ctx.font = 'bold ' + size + 'px ' + HAND;
  const w = ctx.measureText(words).width + size * 2, h = size * 1.9;
  // Where there is room at the bottom, or not at all
  const spot = mv.free({ width: w + 10, height: h + 4, near: 'bottom' });
  if (!spot || spot.y < height * 0.6) { ctx.restore(); return; }
  const x = spot.x + 5, y = spot.y + 2;
  const strip = [[x, y], [x + w, y], [x + w + 5, y + h / 2], [x + w, y + h], [x, y + h], [x - 5, y + h / 2]];
  ctx.beginPath();
  strip.forEach(([a, b], i) => ctx.lineTo(a + wobble(i + 5, 2), b + wobble(i + 25, 2)));
  ctx.closePath();
  ctx.fillStyle = colors.paper; ctx.fill();
  ctx.strokeStyle = colors.ink; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = colors.letters;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(words, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

// The sun or the moon, with a cloud before it when it rains or is grey
function drawSky(ctx, x, y, r, time, boil) {
  const { cloudPercent, code } = weather;
  // By the light at the boat, and by the brightness the person chose
  const daylight = ['dusk', 'night'].includes(mv.palette) ? mv.palette : weather.daylight;
  if (daylight === 'night') { drawMoon(ctx, x, y, r, time, boil); return; }
  drawSun(ctx, x, y, r, time, boil, daylight === 'dusk');
  if (cloudPercent > 60 || code >= 51) drawCloud(ctx, x - r * 0.7, y + r * 1.1, r * 0.7, 4000, boil, cloudPercent > 80 || code >= 51);
}

mv.on('frame', ({ ctx, width, height, dt, time, boat }) => {
  colors = palettes[mv.palette];
  const boil = Math.floor(time * 3) % 4 * 1000;
  if (weather) moveClouds(ctx, width, height, dt, boat, boil);
  drawPage(ctx, width, height, boil);
  if (!weather) return;
  // The sun has the top right corner, and on a phone the sky under the boat card
  const small = isSmall(width, height);
  const r = small ? 18 : 32;
  const spot = small ? mv.free({ width: r * 3.4, height: r * 3.4, near: 'top-left' }) : { x: width - r * 3.4 - 18, y: 14 };
  if (spot && spot.y < height * 0.5) drawSky(ctx, spot.x + r * 1.7, spot.y + r * 1.7, r, time, boil);
  if (!small) drawText(ctx, height, story(weather));
});
`;
