// Copied from marineverse-frontend/src/globe3d/mods/examples/bosskey.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Boss key

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "minWidth": 900 } }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true }, "minimap": { "maxWidth": 700 } }
  }
}

=== style.css
/* Office grey. Every button looks as if it had a meeting at ten */
:root {
  --globe-ui-surface: #c6c6c6;
  --globe-ui-surface-strong: #c6c6c6;
  --globe-ui-raised: #dcdcdc;
  --globe-ui-fg: #000000;
  --globe-ui-muted: #3a3a3a;
  --globe-ui-border: #808080;
  --hud-accent: #000080;
  --hud-accent-fg: #ffffff;
  --hud-port: #a00000;
  --hud-stbd: #006000;
  --hud-radius: 0px;
  --hud-shadow: inset 1px 1px 0 #ffffff, inset -1px -1px 0 #404040, inset -2px -2px 0 #8a8a8a;
}
[data-picture] { filter: saturate(0.9) brightness(1.05); }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part], [data-part]:not([data-part="minimap"]) * { font-family: Tahoma, Geneva, Verdana, sans-serif !important; }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="instruments"] > *, [data-part="helm"] > *,
[data-part="joystick"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="minimap"], [data-part="button-boss"] {
  background: #c6c6c6 !important;
  border: 0 !important;
  box-shadow: var(--hud-shadow) !important;
}
/* Numbers in white cells */
[data-bar] strong { padding: 0 4px; background: #ffffff; box-shadow: inset 1px 1px 0 #808080; }
[data-part][aria-expanded="true"], [data-part="button-boss"]:active { box-shadow: inset 1px 1px 0 #404040, inset -1px -1px 0 #ffffff !important; background: #dcdcdc !important; }
[data-part="joystick"] > * > :last-child { background: #c6c6c6 !important; box-shadow: var(--hud-shadow) !important; }
[data-bar] span, [data-part="boat-card"] span, [data-part="clock"] small, [data-part="helm"] span { font-size: 12px; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 10px !important; font-size: 13px !important; }
[data-part="motor"] > span:last-child { bottom: 4px !important; }
[data-screen="desktop"] [data-part="boat-card"] { max-width: 400px !important; }
[data-screen="phone"] [data-part="helm"] strong + span { display: none; }

=== keys.json
{ "b": "script boss", "t": "tack", "g": "gybe", "m": "toggle minimap" }

=== script.js
// Somebody is coming? Press b. It starts with a few cells, so nobody loses the boat
let busy = false; // the whole screen is work
const GREY = '#c6c6c6', NAVY = '#000080', LINE = '#c0c0c0', FONT = 'Tahoma, Geneva, Verdana, sans-serif';
const known = (value, digits = 0) => value == null ? '--' : value.toFixed(digits);
const side = angle => known(angle == null ? null : Math.abs(angle)) + (angle == null || Math.round(angle) % 180 === 0 ? '' : angle < 0 ? ' P' : ' S');

// What the management calls it, the number, and what a sailor calls it
const figures = (b, w = mv.weather) => [
  ['Synergy (kn)', known(b.sog, 1), 'speed'],
  ['Direction of growth (deg)', known(b.hdg), 'heading'],
  ['Headwinds (kn)', known(b.aws, 1), 'apparent wind'],
  ['Runway to port (nm)', known(b.portNm, 1), b.port ?? 'port'],
  ['Friction angle (deg)', side(b.awa), 'wind angle'],
  ['Market forces (kn)', known(b.tws, 1), 'true wind'],
  ['Volatility (kn)', known(w?.gustKnots, 1), 'gusts'],
  ['Liquidity (m)', known(w?.waveMetres, 1), 'waves'],
  ['Hard landing in (nm)', known(b.landNm, 1), 'land'],
  ['Main funding (%)', known(b.sails.main * 100), 'mainsail'],
  ['Seed funding (%)', known(b.sails.jib * 100), 'jib'],
  ['Energy reserves (%)', known(b.motor?.battery), 'battery'],
  ['Fixed assets (m)', b.anchor ? known(b.anchor.depth) : 'none', 'anchor'],
  ['Next milestone (nm)', known(b.waypoint?.nm, 1), b.waypoint?.name ?? 'no mark set'],
  ['Year to date (nm)', known(mv.stats?.yearNm), 'sailed'],
  ['Outlook', mv.live?.weatherState ?? '--', 'weather'],
];
const FORMULAS = ['=SPEED(Boat)-MEETINGS(Monday)', '=COMPASS()', '=WIND()+IF(Boss="near";1;0)', '=HOME(Harbour)', '=ANGLE(Sail;Wind)', '=WIND(True)', '=MAX(WIND())', '=WAVES()', '=LAND()', '=HOIST(Main)', '=HOIST(Jib)', '=BATTERY()', '=ANCHOR(Chain)', '=NEXT(Mark)', '=SUM(Miles)', '=LOOKUP(Sky)'];

// The speed of the last three minutes, for the chart
const speeds = [];
let kept = -9;

// ---------- Drawing ----------
function text(c, words, x, y, { size = 12, bold = false, color = '#000000', align = 'left', wide } = {}) {
  c.font = (bold ? 'bold ' : '') + size + 'px ' + FONT;
  c.textAlign = align;
  c.fillStyle = color;
  if (wide) while (words.length > 2 && c.measureText(words).width > wide) words = words.slice(0, -2) + '\\u2026';
  c.fillText(words, x, y);
}
const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
// Raised, or sunk with the colours the other way round
function raised(c, x, y, w, h, light = '#ffffff', dark = '#606060', face = GREY) { rect(c, dark, x, y, w, h); rect(c, light, x, y, w - 1, h - 1); rect(c, face, x + 1, y + 1, w - 2, h - 2); }
function title(c, words, x, y, w) {
  rect(c, NAVY, x, y, w, 22);
  text(c, words, x + 7, y + 15, { bold: true, color: '#ffffff', wide: w - 74 });
  ['_', '\\u25a1', '\\u00d7'].forEach((sign, i) => { raised(c, x + w - 56 + i * 18, y + 3, 16, 16); text(c, sign, x + w - 48 + i * 18, y + 15, { bold: true, align: 'center' }); });
}
const ROW = 21;
// Letters over the columns, numbers before the rows, and the figures. widths: of A, B and C; after them empty columns
function cells(c, x, y, w, h, widths, rows, chosen) {
  rect(c, '#ffffff', x, y, w, h);
  const edges = [x + 28];
  while (edges.at(-1) < x + w) edges.push(edges.at(-1) + (widths[edges.length - 1] ?? 84));
  edges.forEach((left, i) => {
    raised(c, left, y, (edges[i + 1] ?? left + 84) - left, 20);
    if (edges[i + 1]) text(c, String.fromCharCode(65 + i), (left + edges[i + 1]) / 2, y + 14, { align: 'center' });
    rect(c, LINE, left - 1, y + 20, 1, h);
  });
  raised(c, x, y, 28, 20);
  for (let i = 0, top = y + 20; top < y + h; i++, top += ROW) {
    raised(c, x, top, 28, ROW);
    text(c, String(i + 1), x + 14, top + 15, { align: 'center', bold: i === chosen });
    rect(c, LINE, x + 28, top + ROW - 1, w, 1);
    const [name, value, note] = rows[i] ?? [];
    if (!name) continue;
    const head = value === 'Q3';
    text(c, name, edges[0] + 5, top + 15, { bold: head, wide: widths[0] - 8 });
    text(c, value, edges[1] + widths[1] - 6, top + 15, { bold: true, align: 'right', size: head ? 12 : 13 });
    if (widths[2]) text(c, note, edges[2] + 5, top + 15, { bold: head, color: head ? '#000000' : '#4a4a4a', wide: widths[2] - 8 });
  }
  c.strokeStyle = '#000000';
  c.lineWidth = 2;
  c.strokeRect(edges[1], y + 20 + chosen * ROW, widths[1], ROW - 1);
}
// Blue columns on grey, as every chart was
function chart(c, x, y, w, h) {
  raised(c, x, y, w, h, '#000000', '#000000', '#ffffff');
  text(c, 'Synergy, last 3 minutes (kn)', x + w / 2, y + 19, { bold: true, align: 'center', wide: w - 10 });
  const left = x + 30, top = y + 30, wide = w - 40, high = h - 42, most = Math.max(4, Math.ceil(Math.max(0, ...speeds) / 4) * 4);
  rect(c, LINE, left, top, wide, high);
  for (let i = 0; i <= 4; i++) { rect(c, '#606060', left, top + high * i / 4, wide, 1); text(c, String(most * (4 - i) / 4), left - 5, top + high * i / 4 + 4, { size: 11, align: 'right' }); }
  const step = wide / 36;
  speeds.forEach((speed, i) => { const tall = Math.max(2, speed / most * high), at = left + (36 - speeds.length + i) * step; rect(c, '#000000', at, top + high - tall, step, tall); rect(c, '#8c8cff', at + 1, top + high - tall + 1, step - 2, tall - 1); });
}

// All of the view is a spreadsheet, but for a hole for the "chart" in which the boat is
function office(c, W, H, b, chosen) {
  const over = ['boat-card', 'clock', 'camera', 'photo', 'fullscreen', 'button-boss', 'instruments'].map(id => mv.parts[id]).filter(part => part && part.top < 90 && part.height < 180);
  const y = Math.max(60, ...over.map(part => part.top + part.height)) + 8; // under the view's own buttons, which make a fine toolbar
  rect(c, GREY, 0, 0, W, H);
  title(c, 'Q3 results', 2, y, W - 4);
  text(c, 'File     Edit     View     Insert     Format     Tools     Data     Help', 10, y + 38);
  raised(c, 4, y + 46, 52, 22, '#606060', '#ffffff', '#ffffff');
  text(c, 'B' + (chosen + 1), 30, y + 61, { align: 'center' });
  raised(c, 60, y + 46, W - 64, 22, '#606060', '#ffffff', '#ffffff');
  text(c, FORMULAS[chosen - 1], 68, y + 61);
  const at = y + 70, end = H - 24;
  const hole = { w: Math.min(430, W * 0.36), y: y + 26 };
  hole.x = Math.round((W - hole.w) / 2);
  hole.h = Math.round(Math.min(H * 0.5, end - hole.y - 60));
  const room = hole.x - 28;
  cells(c, 0, at, W, end - at, room > 330 ? [180, 74, room - 260] : [Math.max(120, room - 70), 70, 0], [['Item', 'Q3', 'Remarks'], ...figures(b)], chosen);
  // The sheets of the file
  rect(c, GREY, 0, end, W, 24);
  ['Q3', 'Q2', 'Do not open'].reduce((x, name, i) => { const w = 30 + name.length * 6; raised(c, x, end, w, 20, '#ffffff', '#606060', i ? GREY : '#ffffff'); text(c, name, x + w / 2, end + 14, { align: 'center', bold: !i }); return x + w; }, 30);
  const under = hole.y + hole.h + 34;
  const free = Math.min(hole.w, (mv.parts.helm?.left ?? W) - hole.x - 12);
  if (end - under > 110 && free > 200) chart(c, hole.x, under, free, Math.min(210, end - under - 10));
  raised(c, hole.x - 4, hole.y - 4, hole.w + 8, hole.h + 30);
  title(c, 'Chart 1', hole.x, hole.y, hole.w);
  c.clearRect(hole.x, hole.y + 22, hole.w, hole.h);
}
// A small file on top of the sea
function memo(c, W, H, b, chosen, narrow) {
  raised(c, 0, 0, W, H);
  title(c, 'Q3 results', 3, 3, W - 6);
  c.save();
  c.beginPath();
  c.rect(3, 26, W - 6, H - 29);
  c.clip();
  const wide = W - 34, sheet = narrow ? wide : 330, rows = figures(b);
  if (narrow) for (const row of rows) if (W < 200 || row[0].length > 20) row[0] = row[0].replace(/ \\(.*/, '');
  cells(c, 3, 26, sheet + 28, H - 29, narrow ? [wide - 46, 46] : [170, 56, sheet - 226], rows, chosen);
  c.restore();
  if (!narrow && W > 460) chart(c, 363, 26, W - 366, H - 29);
}

// ---------- Kept as a picture, and drawn again twice a second ----------
const paper = new OffscreenCanvas(1, 1), pen = paper.getContext('2d');
let shape = '', drawn = -1;
mv.on('frame', ({ ctx, width, height, time, boat, photo }) => {
  if (!boat) return;
  if (time - kept > 5) { kept = time; speeds.push(Math.abs(boat.sog ?? 0)); if (speeds.length > 36) speeds.shift(); }
  if (photo) return;
  const phone = width <= 700 || height <= 500, all = busy && !phone;
  let at = { x: 0, y: 0 }, size = [width, height];
  if (!all) for (size of phone ? [[218, 133], [193, 133], [193, 112]] : [[560, 154], [364, 154]]) if ((at = mv.free({ width: size[0], height: size[1], near: phone ? 'left' : 'bottom' }))) break;
  if (!at) return;
  const [w, h] = size, now = all + '/' + size;
  if (now !== shape || time - drawn > 0.5) {
    if (now !== shape) { paper.width = w * 2; paper.height = h * 2; pen.scale(2, 2); shape = now; }
    drawn = time;
    pen.clearRect(0, 0, w, h);
    const chosen = Math.floor(time / 8); // the cell somebody seems to work on
    if (all) office(pen, w, h, boat, 1 + chosen % 16);
    else memo(pen, w, h, boat, chosen % 3, phone);
  }
  ctx.drawImage(paper, at.x, at.y, w, h);
});

// ---------- The key and the button ----------
function button() {
  if (!mv.view) return;
  if (mv.view.width <= 700 || mv.view.height <= 500) mv.removeButton('boss');
  else mv.button('boss', { label: busy ? 'Back to sea' : 'Boss coming!', near: busy ? 'top' : 'top-left' });
}
mv.on('view', button);
mv.on('boss', () => {
  if (!mv.view || mv.view.width <= 700 || mv.view.height <= 500) return;
  busy = !busy;
  button();
  // A chart of the harbour is hard to explain
  if (busy) mv.command('hide minimap'); else mv.command('show minimap');
});
`;
