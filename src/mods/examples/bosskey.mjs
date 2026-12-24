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
:root {
  --globe-ui-surface: #c6c6c6;
  --globe-ui-surface-strong: var(--globe-ui-surface);
  --globe-ui-raised: #dcdcdc;
  --globe-ui-fg: #000000;
  --globe-ui-muted: #3a3a3a;
  --globe-ui-border: #808080;
  --hud-accent: #000080;
  --hud-accent-fg: #ffffff;
  --hud-port: #a00000;
  --hud-stbd: #006000;
  --hud-radius: 0px;
  --mod-paper: #ffffff;
  --mod-light: #ffffff;
  --mod-dark: #505050;
  --hud-shadow: inset 1px 1px 0 var(--mod-light), inset -1px -1px 0 var(--mod-dark);
}
/* At night the office has its lights off */
:root[data-palette="dusk"] { --globe-ui-surface: #94928c; --globe-ui-raised: #a8a69e; --globe-ui-fg: #000000; --globe-ui-muted: #1c1c1c; --globe-ui-border: #606060; --hud-accent: #000060; --hud-accent-fg: #ffffff; --mod-paper: #cfcabc; --mod-light: #c4c2ba; --mod-dark: #3c3a38; }
:root[data-palette="night"] { --globe-ui-surface: #1c1b1a; --globe-ui-raised: #2a2826; --globe-ui-fg: #b08c5c; --globe-ui-muted: #94754c; --globe-ui-border: #3c3630; --hud-accent: #7c5c30; --hud-accent-fg: #000000; --mod-paper: #0e0d0c; --mod-light: #5a5248; --mod-dark: #000000; --hud-port: #b0503c; --hud-stbd: #4c8a58; }
:root[data-palette="bright"] { --globe-ui-surface: #ffffff; --globe-ui-fg: #000000; --globe-ui-muted: #000000; --globe-ui-border: #000000; --hud-accent: #000080; --hud-accent-fg: #ffffff; }
[data-palette="night"] [data-part="camera"] kbd { background: none; color: inherit; }
[data-picture] { filter: saturate(0.9); }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part], [data-part]:not([data-part="minimap"]) * { font-family: Tahoma, Geneva, Verdana, sans-serif !important; }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="instruments"] > *, [data-part="helm"] > *,
[data-part="joystick"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="minimap"], [data-part="button-boss"] {
  background: var(--globe-ui-surface) !important;
  border: 0 !important;
  box-shadow: var(--hud-shadow) !important;
}
[data-bar] strong { padding: 0 4px; background: var(--mod-paper); box-shadow: inset 1px 1px 0 var(--mod-dark); }
[data-part][aria-expanded="true"], [data-part="button-boss"]:active { box-shadow: inset 1px 1px 0 var(--mod-dark), inset -1px -1px 0 var(--mod-light) !important; background: var(--globe-ui-raised) !important; }
[data-part="joystick"] > * > :last-child { background: var(--globe-ui-surface) !important; box-shadow: var(--hud-shadow) !important; }
[data-bar] span, [data-part="boat-card"] span, [data-part="clock"] small, [data-part="helm"] span { font-size: 12px; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 10px !important; font-size: 13px !important; }
[data-part="motor"] > span:last-child { bottom: 4px !important; }
[data-screen="desktop"] [data-part="boat-card"] { max-width: 400px !important; }
[data-screen="phone"] [data-part="helm"] strong + span { display: none; }

=== keys.json
{ "b": "script boss", "t": "tack", "g": "gybe", "m": "toggle minimap" }

=== script.js
// Somebody is coming? Press b
let mode = 'file'; // or 'office': all of the view, 'bar': only its title, 'closed': an icon
let sheet = 0; // of the office: Q3, Q2 or the one not to open
const FONT = 'Tahoma, Geneva, Verdana, sans-serif';
// By the brightness the person chose: boxes, titles, lines, paper, ink, light and dark edges, remarks, letters on titles, columns
const COLORS = { day: ['#c6c6c6', '#000080', '#c0c0c0', '#ffffff', '#000000', '#ffffff', '#606060', '#4a4a4a', '#ffffff', '#8c8cff'], dusk: ['#94928c', '#000060', '#a09c90', '#cfcabc', '#000000', '#c4c2ba', '#4c4a46', '#333333', '#e0dcd0', '#6c6cc0'],
  night: ['#1c1b1a', '#15153a', '#2c2a28', '#0e0d0c', '#b08c5c', '#5a5248', '#000000', '#80684a', '#8484b8', '#3c3c80'], bright: ['#ffffff', '#000080', '#808080', '#ffffff', '#000000', '#c0c0c0', '#000000', '#000000', '#ffffff', '#4040ff'] };
let GREY, NAVY, LINE, PAPER, INK, LIGHT, DARK, NOTE, TITLE, BLUE;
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
// The second sheet
const older = (b, w = mv.weather, s = mv.stats) => [
  ['Pressure from above (hPa)', known(w?.pressure), 'barometer'],
  ['Cloud adoption (%)', known(w?.cloudPercent), 'clouds'],
  ['Transparency (nm)', known(w?.visibilityMetres == null ? null : w.visibilityMetres / 1852, 1), 'visibility'],
  ['Competitors in sight', known(mv.nearby.length), 'boats around'],
  ['Branches visited', known(mv.ports?.count), 'ports'],
  ['Growth this month (nm)', known(s?.monthNm), 'sailed'],
  ['Outsourced (nm)', known(s?.motorNm), 'by motor'],
];
const letter = b => ['Dear boss,', '', b.tws == null ? 'The sea is calling.' : 'The wind is ' + known(b.tws) + ' knots.', 'I will be late on Monday.', 'And after that.', '', 'Kind regards from', b.name ?? 'the sea'].map(words => [words, '', '']);
const FORMULAS = ['=SPEED(Boat)-MEETINGS(Monday)', '=COMPASS()', '=WIND()+IF(Boss="near";1;0)', '=HOME(Harbour)', '=ANGLE(Sail;Wind)', '=WIND(True)', '=MAX(WIND())', '=WAVES()', '=LAND()', '=HOIST(Main)', '=HOIST(Jib)', '=BATTERY()', '=ANCHOR(Chain)', '=NEXT(Mark)', '=SUM(Miles)', '=LOOKUP(Sky)'];

// The speed of the last three minutes, for the chart
const speeds = [];
let kept = -9;

function text(c, words, x, y, { size = 12, bold = false, color = INK, align = 'left', wide } = {}) {
  c.font = (bold ? 'bold ' : '') + size + 'px ' + FONT;
  c.textAlign = align;
  c.fillStyle = color;
  if (wide) while (words.length > 2 && c.measureText(words).width > wide) words = words.slice(0, -2) + '\\u2026';
  c.fillText(words, x, y);
}
const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
function raised(c, x, y, w, h, light = LIGHT, dark = DARK, face = GREY) { rect(c, dark, x, y, w, h); rect(c, light, x, y, w - 1, h - 1); rect(c, face, x + 1, y + 1, w - 2, h - 2); }
// Places to press, noted while drawing: [id, left, top, width, height, label]
let places = [];
// A title bar with its three buttons. big: for fingers. id: what comes before their names
function title(c, words, x, y, w, big, id = '') {
  const each = big ? 44 : 28, high = big ? 28 : 22;
  rect(c, NAVY, x, y, w, high);
  text(c, words, x + 7, y + high / 2 + 4, { bold: true, color: TITLE, wide: w - each * 3 - 8 });
  [['_', 'min', 'Minimise'], ['\\u25a1', 'max', 'Full screen'], ['\\u00d7', 'close', 'Close']].forEach(([sign, name, label], i) => {
    const left = x + w - each * (3 - i);
    raised(c, left, y + 3, each - 3, high - 6);
    text(c, sign, left + each / 2 - 1, y + high / 2 + 4, { bold: true, align: 'center', size: big ? 14 : 12 });
    places.push([id + name, left, y + (high - each) / 2, each, each, label + ' ' + words]);
  });
}
const ROW = 21;
// widths: of the columns A, B and C; after them empty ones
function cells(c, x, y, w, h, widths, rows, chosen) {
  rect(c, PAPER, x, y, w, h);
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
    const head = name === 'Item';
    text(c, name, edges[0] + 5, top + 15, { bold: head, wide: value ? widths[0] - 8 : 300 });
    text(c, value, edges[1] + widths[1] - 6, top + 15, { bold: true, align: 'right', size: head ? 12 : 13 });
    if (widths[2]) text(c, note, edges[2] + 5, top + 15, { bold: head, color: head ? INK : NOTE, wide: widths[2] - 8 });
  }
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.strokeRect(edges[1], y + 20 + chosen * ROW, widths[1], ROW - 1);
}
function chart(c, x, y, w, h) {
  raised(c, x, y, w, h, INK, INK, PAPER);
  text(c, 'Synergy, last 3 minutes (kn)', x + w / 2, y + 19, { bold: true, align: 'center', wide: w - 10 });
  const left = x + 30, top = y + 30, wide = w - 40, high = h - 42, most = Math.max(4, Math.ceil(Math.max(0, ...speeds) / 4) * 4);
  rect(c, LINE, left, top, wide, high);
  for (let i = 0; i <= 4; i++) { rect(c, DARK, left, top + high * i / 4, wide, 1); text(c, String(most * (4 - i) / 4), left - 5, top + high * i / 4 + 4, { size: 11, align: 'right' }); }
  const step = wide / 36;
  speeds.forEach((speed, i) => { const tall = Math.max(2, speed / most * high), at = left + (36 - speeds.length + i) * step; rect(c, INK, at, top + high - tall, step, tall); rect(c, BLUE, at + 1, top + high - tall + 1, step - 2, tall - 1); });
}

// All of the view is a spreadsheet, but for a hole for the "chart" in which the boat is
function office(c, W, H, b, chosen) {
  const over = ['boat-card', 'clock', 'camera', 'photo', 'fullscreen', 'button-boss', 'instruments'].map(id => mv.parts[id]).filter(part => part && part.top < 90 && part.height < 180);
  const y = Math.max(60, ...over.map(part => part.top + part.height)) + 8;
  rect(c, GREY, 0, 0, W, H);
  title(c, 'Q3 results', 2, y, W - 4);
  text(c, 'File     Edit     View     Insert     Format     Tools     Data     Help', 10, y + 38);
  raised(c, 4, y + 46, 52, 22, DARK, LIGHT, PAPER);
  text(c, 'B' + (chosen + 1), 30, y + 61, { align: 'center' });
  raised(c, 60, y + 46, W - 64, 22, DARK, LIGHT, PAPER);
  text(c, [FORMULAS[chosen - 1], '=Q1*HOPE', '=GOODBYE(Boss)'][sheet], 68, y + 61);
  const at = y + 70, end = H - 28;
  const hole = { w: Math.min(430, W * 0.36), y: y + 26 };
  hole.x = Math.round((W - hole.w) / 2);
  hole.h = Math.round(Math.min(H * 0.5, end - hole.y - 60));
  const room = hole.x - 28;
  cells(c, 0, at, W, end - at, room > 330 ? [180, 74, room - 260] : [Math.max(120, room - 70), 70, 0], sheet > 1 ? letter(b) : [['Item', sheet ? 'Q2' : 'Q3', 'Remarks'], ...(sheet ? older : figures)(b)], chosen);
  rect(c, GREY, 0, end, W, 28);
  ['Q3', 'Q2', 'Do not open'].reduce((x, name, i) => {
    const w = 34 + name.length * 6, on = i === sheet;
    raised(c, x, end, w, 24, LIGHT, DARK, on ? PAPER : GREY);
    text(c, name, x + w / 2, end + 16, { align: 'center', bold: on });
    places.push(['sheet-' + i, x, end, w, 28, 'Sheet ' + name]);
    return x + w;
  }, 30);
  const under = hole.y + hole.h + 34;
  const free = Math.min(hole.w, (mv.parts.helm?.left ?? W) - hole.x - 12);
  if (end - under > 99 && free > 200) chart(c, hole.x, under, free, Math.min(210, end - under - 10));
  raised(c, hole.x - 4, hole.y - 4, hole.w + 8, hole.h + 30);
  title(c, 'Chart 1', hole.x, hole.y, hole.w, false, 'chart-');
  c.clearRect(hole.x, hole.y + 22, hole.w, hole.h);
}
function memo(c, W, H, b, chosen, narrow) {
  raised(c, 0, 0, W, H);
  title(c, W < 200 ? 'Q3' : 'Q3 results', 3, 3, W - 6, narrow);
  if (mode === 'bar') { places.push(['open', 0, 0, W - (narrow ? 138 : 90), H, 'Open Q3 results']); return; }
  const top = narrow ? 32 : 26;
  c.save();
  c.beginPath();
  c.rect(3, top, W - 6, H - top - 3);
  c.clip();
  const wide = W - 34, all = narrow ? wide : 330, rows = figures(b);
  if (narrow) for (const row of rows) if (W < 200 || row[0].length > 20) row[0] = row[0].replace(/ \\(.*/, '');
  cells(c, 3, top, all + 28, H - top - 3, narrow ? [wide - 46, 46] : [170, 56, all - 226], rows, chosen);
  c.restore();
  if (!narrow && W > 460) chart(c, 363, 26, W - 366, H - 29);
}

// Closed: a sheet of paper with its name, as on an office desk
function icon(c, W, H) {
  raised(c, W / 2 - 14, 4, 28, 32, NOTE, INK, PAPER);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) rect(c, i ? LINE : '#107040', W / 2 - 10 + j * 7, 9 + i * 6, 6, 5);
  rect(c, NAVY, 0, 40, W, 18);
  text(c, 'Q3 results.xls', W / 2, 53, { color: TITLE, align: 'center' });
  places.push(['open', 0, 0, W, H, 'Open Q3 results']);
}

// Kept as a picture, and drawn again twice a second
const paper = new OffscreenCanvas(1, 1), pen = paper.getContext('2d');
let shape = '', drawn = -1, shown = [];
// Where it may lie, the best size first. The first two: with a mouse, on a phone
const SIZES = {
  file: [[[560, 154], [364, 154]], [[218, 139], [193, 139], [193, 118]]],
  bar: [[[250, 28]], [[218, 34], [193, 34]]],
  closed: [[[92, 60]], [[92, 60]]],
};
const small = () => mv.view.width <= 700 || mv.view.height <= 500;
function press(at) {
  const now = at ? places : [];
  for (const [id] of shown) if (!now.some(([other]) => other === id)) mv.removeArea(id);
  for (const [id, x, y, width, height, label] of now) mv.area(id, { left: at.x + x, top: at.y + y, width, height, label });
  shown = now;
}
mv.on('frame', ({ ctx, width, height, time, boat, photo }) => {
  if (!boat || !mv.view) return;
  if (time - kept > 5) { kept = time; speeds.push(Math.abs(boat.sog ?? 0)); if (speeds.length > 36) speeds.shift(); }
  if (photo) return;
  [GREY, NAVY, LINE, PAPER, INK, LIGHT, DARK, NOTE, TITLE, BLUE] = COLORS[mv.palette] ?? COLORS.day;
  const phone = small(), all = mode === 'office' && !phone;
  map(all);
  let at = { x: 0, y: 0 }, size = [width, height];
  if (!all) for (size of SIZES[mode === 'office' ? 'file' : mode][phone ? 1 : 0]) if ((at = mv.free({ width: size[0], height: size[1], near: phone || mode === 'closed' ? 'left' : 'bottom' }))) break;
  if (!at) return press(null);
  const [w, h] = size, now = mode + size + mv.palette;
  if (now !== shape || time - drawn > 0.5) {
    if (now !== shape) { paper.width = w * 2; paper.height = h * 2; pen.scale(2, 2); shape = now; }
    drawn = time;
    places = [];
    pen.clearRect(0, 0, w, h);
    const chosen = Math.floor(time / 8);
    if (all) office(pen, w, h, boat, 1 + chosen % (sheet ? 8 : 16));
    else if (mode === 'closed') icon(pen, w, h);
    else memo(pen, w, h, boat, chosen % 3, phone);
  }
  ctx.drawImage(paper, at.x, at.y, w, h);
  press(at);
});

// A map of the harbour is hard to explain in an office: away with it, and back if it was there
let hidden = false, order = Promise.resolve();
function map(away) {
  if (away === hidden || away && !mv.parts.minimap) return;
  hidden = away;
  order = order.then(() => away ? mv.command('hide minimap') : mv.command('show minimap')).catch(() => {});
}

// All there is to press
function button() {
  if (!mv.view) return;
  if (small()) mv.removeButton('boss');
  else mv.button('boss', { label: mode === 'office' ? 'Back to sea' : 'Boss coming!', near: mode === 'office' ? 'top' : 'top-left' });
}
function go(next, page = sheet) {
  mode = next; sheet = page; drawn = -1;
  button();
  mv.store({ mode, sheet });
}
mv.on('view', button);
// As it was left the last time
mv.on('stored', (notes) => {
  if (!notes) return;
  mode = notes.mode === 'office' || SIZES[notes.mode] ? notes.mode : 'file';
  sheet = [1, 2].includes(notes.sheet) ? notes.sheet : 0;
  drawn = -1;
  button();
});
mv.on('boss', () => { if (mv.view && !small()) go(mode === 'office' ? 'file' : 'office'); });
mv.on('open', () => go('file'));
mv.on('min', () => go(mode === 'bar' ? 'file' : 'bar'));
mv.on('close', () => go('closed'));
mv.on('max', () => {
  if (small() && mode !== 'bar') mv.notice('This phone is too small for a career.');
  else go(mode === 'file' ? 'office' : 'file');
});
[0, 1, 2].forEach(i => mv.on('sheet-' + i, () => go(mode, i)));
mv.on('chart-min', () => mv.notice('Expectations have been minimised. The chart stays.'));
mv.on('chart-max', () => mv.notice('This is as big as the budget allows.'));
mv.on('chart-close', () => mv.notice('The chart can\\'t be closed before the quarter ends.'));
`;
