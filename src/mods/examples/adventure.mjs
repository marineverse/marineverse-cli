// Copied from marineverse-frontend/src/globe3d/mods/examples/adventure.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Text adventure

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "tws"],
    "parts": {
      "camera-hint": { "hidden": true }, "photo": { "minWidth": 900 },
      "minimap": { "move": [0, -184] }, "helm": { "move": [0, -184] }, "joystick": { "move": [0, -184] },
      "motor": { "move": [0, -184] }, "anchor": { "move": [0, -184] }, "sails": { "move": [0, -184] },
      "button-look": { "at": "bottom-right", "move": [-128, -62] }, "button-inventory": { "at": "bottom-right", "move": [0, -62] },
      "button-tack": { "at": "bottom-right", "move": [-128, -2] }, "button-gybe": { "at": "bottom-right", "move": [0, -2] }
    }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true }, "minimap": { "maxWidth": 700 } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #2a2d9e;
  --globe-ui-surface-strong: var(--globe-ui-surface);
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #c3c8ff;
  --globe-ui-border: #8f96ff;
  --hud-accent: #ffe97a;
  --hud-accent-fg: #1c1f7a;
  --hud-radius: 0px;
}
/* The set turned down in the evening, up in the sun. script.js has the same colours */
:root[data-palette="dusk"] { --globe-ui-surface: #1c1f70; --globe-ui-fg: #e4e7ff; --globe-ui-muted: #a5abee; --globe-ui-border: #6a70cc; --hud-accent: #dcc65e; --hud-accent-fg: #12144e; }
:root[data-palette="night"] { --globe-ui-surface: #0a0b2a; --globe-ui-fg: #969ce0; --globe-ui-muted: #7278bc; --globe-ui-border: #30347c; --hud-accent: #a08c44; --hud-accent-fg: #0a0b2a; }
:root[data-palette="bright"] { --globe-ui-surface: #12148a; --globe-ui-fg: #ffffff; --globe-ui-muted: #ffffff; --globe-ui-border: #c3c8ff; --hud-accent: #ffe97a; --hud-accent-fg: #0a0b4a; }
[data-picture] { filter: saturate(1.9) contrast(1.2) brightness(1.2); }
[data-palette="dusk"] [data-picture], [data-palette="night"] [data-picture] { filter: saturate(1.6); }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part], [data-part]:not([data-part="minimap"]) * { font-family: ui-monospace, Menlo, Consolas, monospace !important; }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="instruments"] > *,
[data-part="helm"] > *, [data-part="joystick"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="minimap"] {
  background: var(--globe-ui-surface) !important;
  border: 3px solid var(--globe-ui-border) !important;
}
/* The commands and what is open are printed the other way round */
[data-part^="button-"] { width: 120px; min-width: 0; min-height: 52px; padding: 2px; border: 0; background: var(--globe-ui-muted); color: var(--hud-accent-fg); font-size: 15px; }
[data-part^="button-"] small { color: var(--hud-accent-fg); font-size: 12px; }
[data-part^="button-"]:hover, [data-part][aria-expanded="true"], [data-part="joystick"] > * > :last-child { background: var(--hud-accent) !important; }
[data-part][aria-expanded="true"] * { color: var(--hud-accent-fg) !important; }
[data-part="camera"] kbd, [data-part="camera"] kbd ~ * { background: none; color: var(--globe-ui-fg); }
[data-bar] span, [data-part="boat-card"] span, [data-part="clock"] small, [data-part="helm"] span { font-size: 12px; }
[data-part="boat-card"] * { letter-spacing: -0.05em; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 8px !important; }
[data-part="motor"] > span:last-child { bottom: 2px !important; }
[data-screen="desktop"] [data-part="boat-card"] { max-width: 400px !important; }
[data-palette="night"] [data-part^="button-"]:not(:hover), [data-palette="night"] [data-part^="button-"]:not(:hover) small { background: #30347c; color: #b4b9f0; }
[data-screen="phone"] [data-part^="button-"] { width: 92px; }
/* An opened panel comes where these were */
[data-screen="desktop"]:has([data-part][aria-expanded="true"]) [data-part="helm"], [data-screen="phone"]:has([data-part][aria-expanded="true"]) [data-part^="button-"] { visibility: hidden; }
[data-screen="phone"] [data-part="helm"] strong + span { display: none; }

=== keys.json
{ "l": "script look", "e": "script inventory", "t": "tack", "g": "gybe", "m": "toggle minimap" }

=== script.js
// Letters of 5 by 8 dots, from the space to z: 8 signs each, dot by dot down the columns
const FONT = '000000000005u000003g01o02hvh8vok28l7uah4c9i0g4p3a0g5ci9m00006180010i470000e24g8058e7u71a1043s20800o710001040g20800060o000820g4107p2kik9u0107ugg08p4l2oa2655kag9121vh450o752kah97614kiihs0c2gis816p4kii9m3okkii860003cdg000r7d000010i45082ga1850k10a24g800o4l20827p0nii9ifo8h24bu6p4kiibv490k2g9u3gh42gbv854kiibv044gi2bvf94kig9ufs40g23v010nug8004vk2g1084h1823v81040g3vfs10o0jvfs80g13v7p0k2g9u0o4gi2bvbogl2g9u8okhi2bv654kiia6040nu0817t040g1v3sg4080v7t03gg1vcca0g5330s4702078d2kikb1010k2vo04080g10201vk2g800g1020g481040g2000204080f1a58l1071248i3v41248h1oft448h1o31a58l1o080givg8fiia990of020823v0107qh0001uo90200122g43v0107ug80f021g13sf020823s71248h1o30i2897svgc2890o1020823s41a58l2841048fo4fgg40g1s3gg4080s7h030g1s8gk10a24figa180s8h658p24';
// size: one dot. A dot is wider than high, which makes the letters bolder
function print(ctx, words, x, y, size, color) {
  ctx.fillStyle = color;
  for (const sign of words.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')) {
    const dots = parseInt(FONT.substr(sign.charCodeAt(0) * 8 - 256, 8), 32);
    if (isNaN(dots)) { ctx.font = 'bold ' + size * 8 + 'px monospace'; ctx.fillText(sign, x, y + size * 7); }
    else for (let i = 0; i < 40; i++) if (Math.floor(dots / 2 ** i) % 2) ctx.fillRect(x + (i >> 3) * size, y + i % 8 * size, size * 1.4, size);
    x += size * 6;
  }
}

// ---------- Words for numbers ----------
const FORCE = ['no wind', 'light air', 'a light breeze', 'a gentle breeze', 'a moderate breeze', 'a fresh breeze', 'a strong breeze', 'a near gale', 'a gale', 'a strong gale', 'a storm', 'a violent storm', 'a hurricane'];
const force = knots => [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].filter(from => knots >= from).length;
const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const point = degrees => POINTS[Math.round((degrees + 360) / 45) % 8];
const turn = (from, to) => ((to - from) % 360 + 540) % 360 - 180;
const miles = nm => nm.toFixed(nm < 10 ? 1 : 0) + ' miles';
const hoisted = part => part <= 0 ? 'furled' : part >= 0.99 ? 'set' : 'set to ' + Math.round(part * 100) + '%';
const one = (...ways) => ways[Math.floor(Math.random() * ways.length)];
// Names of the boats within a mile, the nearest first
function around({ lat, lng }) {
  const far = b => 60 * Math.hypot(b.lat - lat, turn(lng, b.lng) * Math.cos(lat * Math.PI / 180));
  return lat == null ? [] : mv.nearby.filter(b => far(b) < 1).sort((a, b) => far(a) - far(b)).map(b => b.name);
}

// ---------- The story ----------
let story = [], typed = 0, moves = 0;
const small = () => mv.view.width <= 700 || mv.view.height <= 500;
function tell(words, asked) {
  story = small() ? [words] : [...story, '> ' + asked, words].slice(-8);
  typed = 0;
}
function look(b) {
  const wind = FORCE[force(b.tws)] + (b.tws < 1 ? '.' : ' from the ' + point(b.twd) + '.'), port = b.port && b.portNm < 5;
  const others = around(b), sea = mv.live?.seaState, ways = POINTS.filter((_, i) => b.motor?.on || b.tws < 1 || Math.abs(turn(b.twd, i * 45)) >= 45);
  const state = { anchored: 'at anchor', motoring: 'under motor', sailing: 'under sail' }[mv.live?.boatState] ?? 'lying still', big = words => words[0].toUpperCase() + words.slice(1);
  // A phone has room for little more than a telegram
  if (small()) return big(state) + '.' + (b.twd == null ? '' : ' ' + big(wind)) + (b.landNm == null ? '' : ' ' + (port ? b.port : 'Land') + ': ' + miles(port ? b.portNm : b.landNm) + '.');
  const all = ['You are ' + state + ' aboard ' + (b.name ?? 'a boat') + '.'];
  // You can go anywhere but into the wind, unless the motor runs
  if (b.twd != null) all.push('There is ' + wind);
  if (port) all.push(b.port + ' is ' + miles(b.portNm) + ' off.');
  else if (b.landNm != null) all.push('The nearest land is ' + miles(b.landNm) + ' off.');
  if (sea) all.push('The sea is ' + sea + one('.', ', and wet.'));
  if (others.length) all.push(others.slice(0, 2).join(' and ') + (others[1] ? ' are here.' : ' is here.'));
  if (b.twd != null) all.push('Exits' + (b.anchor ? ', once the anchor is up' : '') + ': ' + ways.join(', ') + '.' + (ways.length < 8 ? one(' The wind guards the rest.', ' The rest is upwind.', ' For the others, tack.') : ''));
  return all.join(' ');
}
const carried = ({ sails, motor, anchor }) => 'You are carrying a mainsail (' + hoisted(sails.main) + '), a jib (' + hoisted(sails.jib) + '), a motor (' + (motor?.on ? 'running' : 'off') + '), a battery ('
  + (motor?.battery?.toFixed() ?? '--') + '%) and an anchor (' + (anchor ? 'on the bottom, ' + anchor.depth.toFixed() + ' m down' : 'on the bow') + ').' + one('', ' No lamp.', ' No sword. It rarely comes up.');
const act = (asked, answer) => mv.on(asked.toLowerCase(), () => { if (mv.boat) { moves++; tell(answer(mv.boat), asked); } });
act('LOOK', look);
act('INVENTORY', carried);
// The page does the turning, and then the story goes on
act('TACK', () => 'Ready about?');
act('GYBE', () => 'You haul in the main.');

// ---------- What happens, told once it has really changed ----------
let was = null, waited = 0;
mv.on('boat', (b) => {
  if (!b || !mv.view) return;
  const { tws, twd, twa, landNm } = b;
  const is = { ...b.sails, motor: b.motor?.on, anchor: Boolean(b.anchor), sea: mv.live?.seaState, light: mv.live?.daylightState, near: around(b), land: landNm == null ? null : [0.5, 2, 5, 12].filter(nm => landNm > nm).length,
    side: mv.live?.boatState === 'sailing' && Math.abs(twa) > 15 && Math.abs(twa) < 165 ? Math.sign(twa) : null };
  // At first the weather is still on its way
  if (!was) { if (mv.weather && mv.live || ++waited > 10) { was = { ...is, tws, twd }; tell(look(b), 'LOOK'); } return; }
  const news = [], before = was.land;
  const changed = (what, words) => { if (is[what] == null) return; if (was[what] != null && is[what] !== was[what]) news.push(words()); was[what] = is[what]; };
  changed('anchor', () => is.anchor ? one('The anchor goes down. It knows the way.', 'The anchor bites. You live here now.') : one('The anchor comes up, with some of the bottom.', 'The anchor is aboard. You are free to go.'));
  changed('motor', () => is.motor ? one('The motor starts. The poetry stops.', 'You start the motor. Nobody saw it.') : one('The motor stops. You can hear the sea again.', 'The motor falls silent. Over to the wind.'));
  for (const sail of ['main', 'jib']) changed(sail, () => 'The ' + sail + ' is ' + hoisted(is[sail]) + '.');
  changed('side', () => (Math.abs(twa) < 90 ? one('Through the wind she goes.', 'You tack. Mind the boom.') : one('The boom comes over.', 'You gybe. Everybody still has a head.')) + ' You are on ' + (twa < 0 ? 'port' : 'starboard') + ' tack.');
  was.tws ??= tws;
  was.twd ??= twd;
  const more = tws - was.tws, round = turn(was.twd, twd);
  if (tws != null && force(tws) !== force(was.tws) && Math.abs(more) > 2) {
    news.push('The wind ' + (more > 0 ? one('freshens', 'picks up', 'gets ideas') : one('eases', 'drops', 'loses interest')) + ': ' + FORCE[force(tws)] + '.');
    was.tws = tws;
  }
  if (tws > 3 && Math.abs(round) > 30) { news.push('The wind ' + (round > 0 ? 'veers' : 'backs') + ' to the ' + point(twd) + '.'); was.twd = twd; }
  changed('sea', () => 'The sea is ' + is.sea + ' now.');
  changed('light', () => ({ day: 'The sun is up. So are you.', dusk: 'The light is low.', night: one('It is dark. Nothing here is likely to eat you.', 'Night. The stars know where you are.') })[is.light]);
  changed('land', () => (is.land < before ? 'Land is closer: ' : 'The land falls behind: ') + miles(landNm) + '.');
  const come = is.near.find(other => !was.near.includes(other));
  if (come) news.push(come + one(' comes into view.', ' is here. Wave.', ' joins the story.'));
  was.near = is.near;
  if (news.length) tell(news.slice(0, 3).join(' '), 'WAIT');
});

// Buttons for the commands: two on a phone. A spectator can't tack
function buttons() {
  if (!mv.view) return;
  const crew = mv.viewer !== 'spectator', near = 'bottom-left';
  mv.button('look', { label: 'LOOK', near });
  for (const id of ['inventory', 'tack', 'gybe']) mv.removeButton(id);
  if (crew) mv.button('tack', { label: 'TACK', near, command: 'tack' });
  if (small()) return;
  mv.button('inventory', { label: 'INVENTORY', near });
  if (crew) mv.button('gybe', { label: 'GYBE', near, command: 'gybe' });
}
mv.on('view', buttons);
mv.on('viewer', buttons);

// ---------- The screen ----------
// Ground, letters, frame, letters on the frame, commands: by the brightness the person chose
const COLORS = { day: ['#2a2d9e', '#c3c8ff', '#8f96ff', '#1c1f7a', '#ffffff'], dusk: ['#1c1f70', '#a5abee', '#6a70cc', '#12144e', '#e4e7ff'], night: ['#0a0b2a', '#7278bc', '#30347c', '#969ce0', '#969ce0'], bright: ['#12148a', '#ffffff', '#c3c8ff', '#0a0b4a', '#ffe97a'] };
let BLUE, PALE, EDGE, INK, ASKED;
// The story in rows, broken as when all is typed, so no word jumps to the next row
const rowsOf = (cols, count) => story.flatMap((words, i) => {
  const rows = [''];
  let left = i < story.length - 1 ? 999 : count;
  for (const word of words.split(' ')) {
    if (left <= 0) break;
    if (rows.at(-1) && rows.at(-1).length + word.length >= cols) rows.push('');
    rows.push((rows.pop() + ' ' + word.slice(0, left)).trimStart());
    left -= word.length + 1;
  }
  return rows;
});
// Kept as a picture, and drawn again with every new letter
const page = new OffscreenCanvas(8, 8), pen = page.getContext('2d');
let rows = [], shape = '';
function text(ctx, x, y, cols, most, size, time, dt) {
  const w = cols * size * 6 + 2, h = most * size * 10, whole = story.at(-1)?.length ?? 0;
  typed = Math.min(whole, typed + dt * 60);
  const next = [cols, most, moves, whole, Math.floor(typed), mv.palette].join();
  if (next !== shape) {
    shape = next;
    page.width = w * 2; page.height = h * 2;
    pen.scale(2, 2);
    rows = rowsOf(cols, Math.floor(typed)).slice(-most);
    rows.forEach((row, i) => print(pen, row, 0, i * size * 10, size, row[0] === '>' ? ASKED : PALE));
  }
  ctx.drawImage(page, x, y, w, h);
  ctx.fillStyle = PALE;
  if (typed < whole || time % 1 < 0.5) ctx.fillRect(x + Math.min(rows.at(-1)?.length ?? 0, cols - 1) * size * 6 + size, y + Math.max(0, rows.length - 1) * size * 10, size * 5, size * 7);
}

mv.on('frame', ({ ctx, width, height, dt, time, boat, photo }) => {
  if (photo || !boat) return;
  [BLUE, PALE, EDGE, INK, ASKED] = COLORS[mv.palette] ?? COLORS.day;
  const block = (color, ...box) => { ctx.fillStyle = color; ctx.fillRect(...box); };
  if (small()) {
    // Up to four rows: right under the boat, or in a low view beside it or beside the buttons
    const { motor, boat: hull, 'button-look': look } = mv.parts, under = (motor?.top ?? height * 0.7) - 70;
    const full = height > 500 && (!hull || under > hull.top + hull.height * 0.75);
    const w = full ? width - 24 : height > 500 ? (motor?.left ?? width) - 26 : Math.floor(width / 2 - 100), cols = Math.floor((w - 14) / 9);
    const most = Math.min(4, Math.max(2, rowsOf(cols, 999).length)), h = most * 15 + 12;
    const at = full ? { x: 12, y: under + 64 - h } : height > 500 ? look && { x: 16, y: look.top - h - 8 } : mv.free({ width: w, height: h, near: 'left' });
    if (!at) return;
    block(EDGE, at.x, at.y, w, h);
    block(BLUE, at.x + 3, at.y + 3, w - 6, h - 6);
    return text(ctx, at.x + 8, at.y + 8, cols, most, 1.5, time, dt);
  }
  // Picture above, words below. layout.json has moved the controls up
  const y = height - 184, score = 'SCORE ' + (mv.stats?.totalNm?.toFixed() ?? '--') + ' MILES  MOVES ' + moves;
  block(BLUE, 0, y, width, 184);
  for (const box of [[0, 0, width, 6], [0, 0, 6, height], [width - 6, 0, 6, height], [0, height - 6, width, 6], [0, y, width, 26]]) block(EDGE, ...box);
  print(ctx, (boat.port && boat.portNm < 5 ? 'NEAR ' + boat.port : 'AT SEA').toUpperCase().slice(0, 28), 16, y + 6, 2, INK);
  print(ctx, score, width - 16 - score.length * 12, y + 6, 2, INK);
  text(ctx, 18, y + 36, Math.min(80, Math.floor((width - 296) / 12)), 7, 2, time, dt);
});
`;
