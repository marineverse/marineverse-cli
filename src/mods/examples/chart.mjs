// Copied from marineverse-frontend/src/globe3d/mods/examples/chart.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Paper chart

=== layout.json
{
  "desktop": {
    "bar": ["cog", "sog", "twd", "tws"],
    "parts": {
      "camera-hint": { "hidden": true },
      "boat-card": { "move": [6, 2] }, "instruments": { "move": [-6, 2] }, "minimap": { "move": [6, -6] },
      "motor": { "move": [-6, -6] }, "anchor": { "move": [-6, -6] }, "sails": { "move": [-6, -6] },
      "helm": { "move": [-6, -6] }, "joystick": { "move": [-6, -6] }
    }
  },
  "phone": { "bar": ["cog", "sog", "awa"] }
}

=== style.css
/* Chart paper, black print and magenta */
:root {
  --globe-ui-surface: #f7f0da;
  --globe-ui-surface-strong: #f7f0da;
  --globe-ui-raised: #ece2c4;
  --globe-ui-fg: #1c1b19;
  --globe-ui-muted: #5a5346;
  --globe-ui-border: #1c1b19;
  --hud-accent: #a3216f;
  --hud-accent-fg: #fff;
  --hud-port: #b3261e;
  --hud-stbd: #1d6b38;
  --hud-radius: 0px;
}
/* At night, by the red lamp */
:root[data-palette="night"] {
  --globe-ui-surface: #220a07;
  --globe-ui-surface-strong: #220a07;
  --globe-ui-fg: #e07d66;
  --globe-ui-muted: #b05a46;
  --globe-ui-border: #7a3526;
  --hud-accent: #e0606f;
  --hud-accent-fg: #35100b;
  --hud-port: #ff7a66;
  --hud-stbd: #ffb08c;
}
/* Dusk: greyer paper. Bright sun: black on white */
:root[data-palette="dusk"] { --globe-ui-surface: #c6bda3; --globe-ui-surface-strong: #c6bda3; --globe-ui-raised: #b5ab8f; --globe-ui-muted: #433d32; --hud-accent: #861556; }
:root[data-palette="bright"] { --globe-ui-surface: #ffffff; --globe-ui-surface-strong: #ffffff; --globe-ui-fg: #000000; --globe-ui-muted: #000000; --hud-accent: #8a0f5a; }
[data-picture] { filter: saturate(0.7) brightness(1.15) contrast(0.92); }
[data-palette="night"] [data-picture] { filter: saturate(0.7); }
[data-part], [data-bar] strong { font-family: "Gill Sans", "Gill Sans MT", Optima, Candara, sans-serif !important; }
/* Every box has the double line of a chart's title */
[data-part="boat-card"], [data-part="races"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: var(--globe-ui-surface) !important;
  border: 1px solid var(--globe-ui-border) !important;
  border-radius: 0 !important;
  box-shadow: inset 0 0 0 2px var(--globe-ui-surface), inset 0 0 0 3px var(--globe-ui-muted), 2px 4px 9px #0007 !important;
}
[data-part] svg { color: var(--hud-accent); }
[data-bar] { gap: 12px !important; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { padding-inline: 11px 9px; gap: 7px; }
[data-part="motor"] > span:last-child { bottom: 4px; } /* the battery */
/* The stick is a pencil seen from its end, on a plotting sheet */
[data-part="joystick"] > div {
  background: radial-gradient(closest-side, #0000 63%, var(--hud-accent) 64% 66%, #0000 67%), var(--globe-ui-surface) !important;
}
[data-palette="night"] [data-part="joystick"] { filter: brightness(calc(0.6 * var(--globe-ui-dim, 1))); }
[data-part="joystick"] > div > div:last-child { background: radial-gradient(closest-side, #222 24%, #e3bd8a 28% 66%, #c23a28 70%) !important; }
@media (max-width: 700px) { [data-part="helm"] strong + span { display: none; } }
@media (min-width: 701px) and (max-width: 1000px) {
  [data-part="menu"] { border: 0 !important; }
  [data-part="clock"], [data-bar] [data-reading="twd"] { display: none !important; }
}

=== keys.json
{ "l": "script log" }

=== script.js
// The navigator's table: a chart's edge with the boat's real place, a compass rose with its course and the wind, and
// a logbook: a line every half hour, when the anchor or the motor is used, and when you press L.

const day = { paper: '#f7f0da', ink: '#1c1b19', magenta: '#a3216f', pencil: '#3d4149', blue: '#1f5fa8', line: '#8fb3c0' };
const dusk = { ...day, paper: '#c6bda3', magenta: '#861556', line: '#7d979f' };
const bright = { ...day, paper: '#ffffff', ink: '#000000', magenta: '#8a0f5a', pencil: '#000000', blue: '#003c8a' };
const night = { paper: '#220a07', ink: '#b85a45', magenta: '#d05a68', pencil: '#e08a74', blue: '#d9a860', line: '#4a1c13' };
const PRINT = '12px "Gill Sans", "Gill Sans MT", Optima, Candara, sans-serif';
const HAND = '600 14px "Bradley Hand", "Segoe Print", "Ink Free", Noteworthy, cursive';
let color = day;

const rad = Math.PI / 180;
const known = Number.isFinite;
const three = value => (known(value) ? String(Math.round(value + 360) % 360).padStart(3, '0') : '---');
const one = value => (known(value) ? value.toFixed(1) : '--');
// The next mark of the race, else the waypoint
const goalOf = boat => mv.race?.next ?? boat.waypoint;

function write(ctx, text, x, y, font, fill, align = 'left') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// Lays a sheet of paper on the view. Drawn anew only when key changes
const sheets = {};
function lay(ctx, name, key, { left, top, width, height }, draw) {
  key += [width, height, mv.palette];
  if (sheets[name]?.key !== key) {
    const canvas = new OffscreenCanvas(width * 2, height * 2);
    const on = canvas.getContext('2d');
    on.scale(2, 2);
    on.fillStyle = color.paper;
    on.fillRect(0, 0, width, height);
    draw(on, width, height);
    sheets[name] = { key, canvas };
  }
  ctx.save();
  ctx.shadowColor = '#0008';
  ctx.shadowBlur = 9;
  ctx.drawImage(sheets[name].canvas, left, top, width, height);
  ctx.restore();
}

// ---- The logbook ----
let log = null; // { boat, lines: [{ at, words }] }, once we know what was kept
let state = null;

function enter(boat, remark) {
  // The ship's clock: a time zone for every 15 degrees
  const time = new Date(Date.now() + Math.round(boat.lng / 15) * 3600e3).toISOString();
  log.lines = [...log.lines, { at: Date.now(), words: [time.slice(11, 13) + time.slice(14, 16), three(boat.cog), one(boat.sog), three(boat.twd) + '/' + Math.round(boat.tws), remark] }].slice(-6);
  mv.store(log);
}

function keepLog(boat) {
  if (!log || !boat || !known(boat.lng) || !known(boat.tws)) return;
  if (log.boat !== boat.name) { log = { boat: boat.name, lines: [] }; state = null; }
  const now = boat.anchor ? 'At anchor' : boat.motor?.on ? 'Motor on' : 'Sailing';
  if (!log.lines.length || (state && state !== now) || Date.now() - log.lines.at(-1).at > 1800e3) enter(boat, now);
  state = now;
}
mv.on('stored', (notes) => {
  log = { boat: notes?.boat, lines: (notes?.lines ?? []).filter(({ at }) => Date.now() - at < 24 * 3600e3) };
  keepLog(mv.boat);
});
mv.on('boat', keepLog);
mv.on('log', () => { if (log && mv.boat) enter(mv.boat, 'Position'); });

function drawLog(ctx, width, height) {
  // Where the mug stood
  ctx.strokeStyle = '#78481e2a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(214, height - 6, 34, 3, 6.8);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = color.line;
  for (let y = 55; y < height; y += 21) ctx.strokeRect(8, y, width - 16, 0);
  const goal = goalOf(mv.boat);
  if (goal) write(ctx, (goal.name || 'Waypoint').slice(0, 15) + ' ' + three(goal.bearing) + '° ' + one(goal.nm) + ' nm', 10, 21, HAND, color.magenta);
  else write(ctx, 'DECK LOG', 10, 21, 'bold ' + PRINT, color.ink);
  [10, 53, 90, 124, 184].forEach((x, i) => {
    write(ctx, ['TIME', 'COG', 'SOG', 'WIND', 'REMARKS'][i], x, 45, PRINT, color.magenta);
    log.lines.forEach(({ words }, row) => write(ctx, words[i], x, 71 + row * 21, HAND, color.pencil));
  });
}

// ---- The compass rose, turned to true north ----
function drawRose(ctx, size) {
  const radius = size / 2 - 9;
  const big = size > 150;
  ctx.strokeStyle = color.line;
  for (const at of [0.2, 0.8]) { ctx.strokeRect(size * at, 0, 0, size); ctx.strokeRect(0, size * at, size, 0); }
  if (big) {
    write(ctx, 'HDG >', 5, size - 6, HAND, color.pencil);
    write(ctx, 'COG >>', size - 5, size - 6, HAND, color.pencil, 'right');
    write(ctx, 'Wind', size - 5, 15, HAND, color.blue, 'right');
  }
  ctx.strokeStyle = color.magenta;
  ctx.translate(size / 2, size / 2);
  for (const at of [radius, radius - 25]) { ctx.beginPath(); ctx.arc(0, 0, at, 0, 7); ctx.stroke(); }
  for (let at = 0; at < 360; at += big ? 2 : 10) {
    ctx.save();
    ctx.rotate(at * rad);
    ctx.strokeRect(0, -radius, 0, at % 10 ? 4 : 8);
    if (at % (big ? 30 : 90) === 0) write(ctx, big ? three(at) : 'NESW'[at / 90], 0, -radius + 20, PRINT, color.magenta, 'center');
    ctx.restore();
  }
  // The star of north
  ctx.beginPath();
  ctx.fillStyle = color.magenta;
  for (let i = 0; i < 10; i += 1) ctx.lineTo(Math.sin(i * 36 * rad) * (i % 2 ? 3 : 7), 34 - radius - Math.cos(i * 36 * rad) * (i % 2 ? 3 : 7));
  ctx.fill();
}

// A pencil line, with arrows as navigators draw them: one for the heading, two for the course over the ground
function drawCourse(ctx, degrees, length, arrows) {
  ctx.save();
  ctx.rotate(degrees * rad);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, -length);
  for (let i = 0, at = -length * (arrows > 1 ? 0.45 : 0.8); i < arrows; i += 1, at -= 7) { ctx.moveTo(-5, at + 7); ctx.lineTo(0, at); ctx.lineTo(5, at + 7); }
  ctx.stroke();
  ctx.restore();
}

// The wind as on a weather map: the staff points to where it comes from, a long barb is 10 knots, a short one 5, a
// flag 50. They change sides at the equator
function drawWind(ctx, { twd, tws, lat }, length) {
  const side = lat < 0 ? -12 : 12;
  let knots = Math.round(tws / 5) * 5;
  let at = knots === 5 ? 6 - length : -length;
  ctx.save();
  ctx.rotate(twd * rad);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -length);
  for (; knots >= 50; knots -= 50, at += 11) { ctx.moveTo(0, at); ctx.lineTo(side, at); ctx.lineTo(0, at + 8); }
  for (; knots > 0; knots -= 10, at += 6) { const part = knots >= 10 ? 1 : 0.5; ctx.moveTo(0, at); ctx.lineTo(side * part, at - 5 * part); }
  ctx.stroke();
  ctx.restore();
}

function drawPlot(ctx, box, boat) {
  lay(ctx, 'rose', '', box, drawRose);
  const middle = box.width / 2;
  ctx.save();
  ctx.translate(box.left + middle, box.top + middle);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color.blue;
  if (known(boat.tws)) drawWind(ctx, boat, middle - 36);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = color.pencil;
  if (known(boat.hdg)) drawCourse(ctx, boat.hdg, middle - 9, 1);
  if (known(boat.cog) && boat.sog > 0.2) drawCourse(ctx, boat.cog, middle - 34, 2);
  ctx.restore();
}

// ---- The edge of the chart: a minute black, a minute white ----
function drawEdge(ctx, width, height, boat, small) {
  const paper = small ? 10 : 20;
  const minute = small ? 60 : 120; // pixels for a minute of latitude
  ctx.fillStyle = color.paper;
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.rect(paper, 10, width - 2 * paper, height - 10 - paper);
  ctx.fill('evenodd');
  ctx.strokeStyle = color.ink;
  for (const out of [0, 5]) ctx.strokeRect(paper - out, 10 - out, width - 2 * (paper - out), height - 10 - paper + 2 * out);

  // The boat's place is in the middle of each side
  const side = (minutes, pixels, length, signs, bar, text) => {
    for (let at = Math.floor(minutes - length / 2 / pixels); (at - minutes) * pixels < length / 2; at += 1) {
      if (at % 2) continue;
      const start = length / 2 + (at - minutes) * pixels;
      const from = Math.max(paper, start);
      ctx.fillStyle = color.ink;
      bar(from, Math.min(start + pixels, length - paper) - from);
      if (small || from < 90 || from > length - 90) continue;
      const all = Math.abs(at);
      ctx.save();
      text(from);
      write(ctx, Math.floor(all / 60) + '°' + String(all % 60).padStart(2, '0') + "'" + signs[at < 0 ? 1 : 0], 0, 0, PRINT, color.ink, 'center');
      ctx.restore();
    }
  };
  side(boat.lng * 60, minute * Math.cos(boat.lat * rad), width, // shorter away from the equator
    'EW', (from, long) => {
    ctx.fillRect(from, 5, long, 5);
    ctx.fillRect(from, height - paper, long, 5);
  }, from => ctx.translate(from, height - 3));
  side(boat.lat * 60, minute, height, 'NS', (from, long) => {
    ctx.fillRect(paper - 5, height - from - long, 5, long);
    ctx.fillRect(width - paper, height - from - long, 5, long);
  }, (from) => { ctx.translate(12, height - from); ctx.rotate(-Math.PI / 2); });
}

mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (!boat || !known(boat.lat)) return;
  color = { night, dusk, bright }[mv.palette] ?? day;
  const small = width <= 700 || height <= 500;
  drawEdge(ctx, width, height, boat, small);
  if (photo) return;
  // The rose, under the boat
  const size = small ? (height < 700 ? 116 : 130) : Math.round(Math.min(240, height * 0.34));
  const under = mv.free({ width: size, height: small ? size : size + 8, near: small ? 'bottom-left' : 'bottom' });
  const rose = under && under.y > height / 2 && { left: under.x, top: under.y, width: size, height: size };
  if (rose) drawPlot(ctx, rose, boat);
  if (small || !log?.lines.length) return;
  const page = { width: 258, height: 62 + Math.max(3, log.lines.length) * 21 };
  const spot = mv.free({ width: page.width + 6, height: page.height, near: 'left', avoid: rose ? [rose] : [] });
  if (!spot) return;
  const goal = goalOf(boat);
  lay(ctx, 'log', log.lines.at(-1).at + (goal?.name ?? '') + three(goal?.bearing) + one(goal?.nm), { left: spot.x + 6, top: spot.y, ...page }, drawLog);
});
`;
