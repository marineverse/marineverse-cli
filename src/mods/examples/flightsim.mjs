// Copied from marineverse-frontend/src/globe3d/mods/examples/flightsim.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Flight simulator

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "tws"],
    "parts": {
      "camera-hint": { "hidden": true }, "photo": { "minWidth": 900 },
      "minimap": { "move": [0, -156] }, "helm": { "move": [0, -156] }, "joystick": { "move": [0, -156] },
      "motor": { "move": [0, -156] }, "anchor": { "move": [0, -156] }, "sails": { "move": [0, -156] }
    }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true }, "minimap": { "maxWidth": 700 } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #3c3c3c;
  --globe-ui-surface-strong: var(--globe-ui-surface);
  --globe-ui-raised: #555555;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #d0d0d0;
  --globe-ui-border: #000000;
  --hud-accent: #ffff55;
  --hud-accent-fg: #000000;
  --hud-radius: 0px;
  --mod-light: #8a8a8a;
  --mod-dark: #1c1c1c;
  --hud-shadow: inset 2px 2px 0 var(--mod-light), inset -2px -2px 0 var(--mod-dark), 0 0 0 2px #000;
}
/* At night the panel has red light, as in a cockpit. script.js has the same colours */
:root[data-palette="dusk"] { --globe-ui-surface: #2c2a2a; --globe-ui-fg: #e8dcc8; --globe-ui-muted: #bcb09c; --globe-ui-border: #000000; --hud-accent: #e0c040; --hud-accent-fg: #000000; --mod-light: #5c5856; --mod-dark: #141212; }
:root[data-palette="night"] { --globe-ui-surface: #181010; --globe-ui-raised: #2c1a18; --globe-ui-fg: #d8604a; --globe-ui-muted: #b8503c; --globe-ui-border: #000000; --hud-accent: #b8741e; --hud-accent-fg: #000000; --mod-light: #3a2420; --mod-dark: #080404; }
:root[data-palette="bright"] { --globe-ui-surface: #181818; --globe-ui-fg: #ffffff; --globe-ui-muted: #ffffff; --globe-ui-border: #ffffff; --hud-accent: #ffff55; --hud-accent-fg: #000000; --mod-light: #ffffff; --mod-dark: #000000; }
[data-picture] { filter: blur(0.8px) contrast(1.25) saturate(1.7) brightness(1.25); }
[data-palette="dusk"] [data-picture], [data-palette="night"] [data-picture] { filter: blur(0.8px) saturate(1.4); }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part], [data-part]:not([data-part="minimap"]) * { font-family: "Lucida Console", ui-monospace, Menlo, Consolas, monospace !important; }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="instruments"] > *,
[data-part="helm"] > *, [data-part="joystick"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="minimap"] {
  background: var(--globe-ui-surface) !important;
  border: 0 !important;
  box-shadow: var(--hud-shadow) !important;
}
[data-part][aria-expanded="true"] { background: var(--mod-dark) !important; box-shadow: inset 0 0 0 2px var(--hud-accent) !important; }
[data-reading] strong { color: var(--hud-accent); }
[data-part="joystick"] > * > :last-child { background: var(--hud-accent) !important; box-shadow: var(--hud-shadow) !important; }
[data-part]:not([data-part="instruments"]) strong { text-transform: uppercase; }
[data-part="camera"] kbd, [data-part="camera"] kbd ~ * { background: none; color: var(--globe-ui-fg); }
[data-part="boat-card"] * { letter-spacing: -0.04em; }
[data-bar] span, [data-part="boat-card"] span, [data-part="clock"] small, [data-part="helm"] span { font-size: 12px; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 10px !important; font-size: 12px !important; }
[data-part="motor"] > span:last-child { bottom: 4px !important; }
/* An opened panel comes where the helm was moved to */
[data-screen="desktop"]:has([data-part][aria-expanded="true"]) [data-part="helm"] { visibility: hidden; }
[data-screen="desktop"] [data-part="boat-card"] { max-width: 400px !important; }
[data-screen="phone"] [data-part="helm"] strong + span { display: none; }

=== keys.json
{ "t": "tack", "g": "gybe", "m": "toggle minimap" }

=== script.js
// Everything on the panel is plotted in big dots, as on a screen of 1990
// Letters of 5 by 7 dots, from the space to Z: 8 signs each, dot by dot down the columns
const FONT = '000000000005u000003g01o02hvh8vok28l7uah4c9i0g4p3a0g5ci9m00006180010i470000e24g8058e7u71a1043s20800o710001040g20800060o000820g4107p2kik9u0107ugg08p4l2oa2655kag9121vh450o752kah97614kiihs0c2gis816p4kii9m3okkii860003cdg000r7d000010i45082ga1850k10a24g800o4l20827p0nii9ifo8h24bu6p4kiibv490k2g9u3gh42gbv854kiibv044gi2bvf94kig9ufs40g23v010nug8004vk2g1084h1823v81040g3vfs10o0jvfs80g13v7p0k2g9u0o4gi2bvbogl2g9u8okhi2bv654kiia6040nu0817t040g1v3sg4080v7t03gg1vcca0g5330s4702078d2kikb1';
const BLACK = '#0c0c0c';
// By the brightness the person chose: metal, letters, edges, needles, port, starboard, radios, tape
const COLORS = { day: ['#4a4a4a', '#f4f4f4', '#9a9a9a', '#ffff55', '#ff5555', '#55e055', '#ffaa22', '#f2e6a0'], dusk: ['#343230', '#d8cfc0', '#75706a', '#e0d040', '#d84a4a', '#45b045', '#d08a20', '#b8ac74'],
  night: ['#1e1412', '#c04c36', '#4a2c26', '#d08a28', '#b02a1c', '#1e7a38', '#a8661a', '#7a5a34'], bright: ['#262626', '#ffffff', '#ffffff', '#ffff55', '#ff6666', '#66ff66', '#ffd050', '#fff6c0'] };
let METAL, WHITE, GREY, YELLOW, RED, GREEN, AMBER, TAPE;
const R = 30; // of a dial, in dots
const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
function print(c, words, x, y, color) {
  [...words.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toUpperCase()].forEach((sign, i) => {
    const dots = parseInt(FONT.substr(sign.charCodeAt(0) * 8 - 256, 8), 32);
    for (let d = 0; d < 40; d++) if (Math.floor(dots / 2 ** d) % 2) rect(c, color, x + i * 6 + (d >> 3), y + d % 8, 1, 1);
  });
}
const middle = (c, words, x, y, color) => print(c, words, x - words.length * 3 + 1, y, color);
// A raised label: a dark edge under white letters
const label = (c, words, x, y) => { middle(c, words, x + 1, y + 1, '#000000'); middle(c, words, x, y, WHITE); };
// Raised or sunk metal
function plate(c, x, y, w, h, face, light, dark) { rect(c, dark, x, y, w, h); rect(c, light, x, y, w - 1, h - 1); rect(c, face, x + 1, y + 1, w - 2, h - 2); }
// Degrees run clockwise from the top
const spot = (x, y, r, degrees) => [x + Math.sin(degrees * Math.PI / 180) * r, y - Math.cos(degrees * Math.PI / 180) * r];
function line(c, color, [x, y], [a, b], thick = 1) {
  const steps = Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y))) || 1;
  for (let i = 0; i <= steps; i++) rect(c, color, x + (a - x) * i / steps - (thick - 1) / 2, y + (b - y) * i / steps - (thick - 1) / 2, thick, thick);
}
function disc(c, color, x, y, r) { for (let row = -r; row <= r; row++) { const half = Math.round(Math.sqrt(r * r - row * row)); rect(c, color, x - half, y + row, half * 2 + 1, 1); } }
const known = (value, digits = 0) => value == null ? '--' : Math.abs(value).toFixed(digits);

function face(c, x, y) { disc(c, '#1c1c1c', x + 1, y + 1, R + 2); disc(c, GREY, x, y, R + 1); disc(c, BLACK, x, y, R); }
// A scale from 0 to most, from half past seven to half past four
const along = (value, most) => -135 + Math.min(1.04, Math.max(0, value / most)) * 270;
function scale(c, x, y, most, step) {
  for (let v = 0; v <= most; v += step / 2) line(c, WHITE, spot(x, y, R - (v % step ? 3 : 5), along(v, most)), spot(x, y, R - 2, along(v, most)));
  for (let v = 0; v <= most; v += step) { const [a, b] = spot(x, y, R - 11, along(v, most)); middle(c, String(v), a, b - 3, WHITE); }
}
const hull = (c, x, y) => { for (let row = 0; row < 18; row++) { const half = [0, 1, 2, 2, 3, 3][row] ?? (row > 14 ? 3 : 4); rect(c, WHITE, x - half, y - 9 + row, half * 2 + 1, 1); } };

// The dials: still(c, x, y) once, move(c, x, y, boat) when something changed
const needle = (c, x, y, degrees) => { line(c, YELLOW, spot(x, y, 6, degrees + 180), spot(x, y, R - 6, degrees), 2); disc(c, GREY, x, y, 3); };
const DIALS = {
  speed: { still: (c, x, y) => scale(c, x, y, 12, 3), name: b => 'SPEED ' + known(b.sog, 1), move: (c, x, y, b) => b.sog != null && needle(c, x, y, along(b.sog, 12)) },
  wind: { still: (c, x, y) => scale(c, x, y, 60, 15), name: b => 'WIND ' + known(b.tws),
    move(c, x, y, b) {
      const gust = mv.weather?.gustKnots;
      if (gust != null) line(c, RED, spot(x, y, R - 6, along(gust, 60)), spot(x, y, R, along(gust, 60)), 3);
      if (b.tws != null) needle(c, x, y, along(b.tws, 60));
    } },
  // The card turns under a fixed mark
  compass: { still() {}, name: b => 'HDG ' + (b.hdg == null ? '--' : String(Math.round(b.hdg) % 360).padStart(3, '0')),
    move(c, x, y, b) {
      if (b.hdg != null) for (let d = 0; d < 360; d += 15) {
        const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d];
        line(c, WHITE, spot(x, y, R - (d % 45 ? 4 : 7), d - b.hdg), spot(x, y, R - 2, d - b.hdg));
        if (name) { const [a, e] = spot(x, y, R - 13, d - b.hdg); middle(c, name, a, e - 3, d ? WHITE : RED); }
      }
      line(c, YELLOW, [x, y - R + 1], [x, y - R + 9], 3);
      hull(c, x, y);
    } },
  // The arrow flies with the wind. Red is port
  angle: { name: b => 'AWA ' + known(b.awa) + (b.awa == null || Math.round(b.awa) % 180 === 0 ? '' : b.awa < 0 ? ' P' : ' S'),
    still(c, x, y) {
      for (let d = 4; d < 178; d += 2) for (const side of [-1, 1]) line(c, side < 0 ? RED : GREEN, spot(x, y, R - 1, d * side), spot(x, y, R - 2, d * side));
      for (let d = 0; d < 360; d += 30) line(c, WHITE, spot(x, y, R - 7, d), spot(x, y, R - 4, d));
      hull(c, x, y);
    },
    move(c, x, y, b) {
      if (b.awa == null) return;
      line(c, YELLOW, spot(x, y, R - 1, b.awa), spot(x, y, 13, b.awa), 2);
      for (const off of [-24, 24]) line(c, YELLOW, spot(x, y, 12, b.awa), spot(x, y, 19, b.awa + off), 2);
    } },
    horizon: { name: () => 'HORIZON', move() {},
    still(c, x, y) {
      for (let d = 0; d < 360; d += 30) line(c, GREY, spot(x, y, R - 5, d), spot(x, y, R - 2, d));
      for (let i = 0; i < 43; i++) rect(c, TAPE, x - 21 + i, y - 4 - Math.floor(i / 8), 1, 13);
      [...'INOP'].forEach((sign, i) => print(c, sign, x - 13 + i * 7, y - 3 - Math.floor((8 + i * 7) / 8), '#7a0808'));
    } },
};

// Three levers: up is more
function levers(c, x, boat) {
  [['MAIN', boat.sails?.main, WHITE], ['JIB', boat.sails?.jib, WHITE], ['MOTOR', boat.motor?.on ? (boat.motor.throttle ?? 0) / 100 : 0, RED]].forEach(([name, part, color], i) => {
    const left = x + 16 + i * 32;
    plate(c, left - 3, 9, 7, 52, BLACK, '#1c1c1c', GREY);
    for (let mark = 0; mark < 5; mark++) rect(c, WHITE, left + 7, 11 + mark * 12, mark % 2 ? 3 : 5, 1);
    plate(c, left - 8, 53 - Math.round((part ?? 0) * 46), 17, 9, color, WHITE, '#000000');
    label(c, name, left, 67);
  });
}
// The radios, which know the way
function radios(c, x, boat) {
  const far = nm => known(nm, nm < 100 ? 1 : 0) + ' NM';
  const to = boat.waypoint ?? { name: boat.port, nm: boat.portNm };
  [['NAV', (to.name ?? '--').slice(0, 14)], ['DIST', far(to.nm)], ['LAND', far(boat.landNm)], ['BATT', known(boat.motor?.battery) + ' %'], ['ANCHOR', boat.anchor ? 'DOWN ' + known(boat.anchor.depth) + ' M' : 'UP']].forEach(([name, value], i) => {
    plate(c, x + 38, 5 + i * 14, 90, 13, BLACK, '#1c1c1c', GREY);
    print(c, name, x, 8 + i * 14, WHITE);
    print(c, value, x + 42, 8 + i * 14, name === 'ANCHOR' && boat.anchor ? RED : AMBER);
  });
}

// The panel, drawn again only when a reading changed
const still = new OffscreenCanvas(1, 1), panel = new OffscreenCanvas(1, 1);
let shape = '', seen = '';
// dials: [[name, x]]. more: where levers and radios start, or null
function paint(boat, w, h, dials, lever, radio) {
  const c = still.getContext('2d'), p = panel.getContext('2d');
  if (shape !== w + mv.palette) {
    shape = w + mv.palette; seen = '';
    still.width = panel.width = w; still.height = panel.height = h;
    plate(c, 0, 0, w, h, METAL, GREY, '#1c1c1c');
    for (const [name, x] of dials) { face(c, x, 34); DIALS[name].still(c, x, 34); }
  }
  const next = [boat.sog, boat.tws, boat.awa, boat.hdg].map(value => Math.round((value ?? -1) * 5)).join() + JSON.stringify([boat.sails, boat.motor, boat.anchor, boat.waypoint, boat.portNm, boat.landNm, mv.weather?.gustKnots]);
  if (next === seen) return;
  seen = next;
  p.drawImage(still, 0, 0);
  for (const [name, x] of dials) { DIALS[name].move(p, x, 34, boat); label(p, DIALS[name].name(boat), x, 67); }
  if (lever) levers(p, lever, boat);
  if (radio) radios(p, radio, boat);
}

const dots = new OffscreenCanvas(3, 3), dot = dots.getContext('2d');
rect(dot, '#0000002e', 0, 2, 3, 1);
rect(dot, '#0000002e', 2, 0, 1, 2);
let grid = null;

mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  ctx.fillStyle = grid ??= ctx.createPattern(dots, 'repeat');
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, width, height); // over the soft edge
  if (photo || !boat) return;
  [METAL, WHITE, GREY, YELLOW, RED, GREEN, AMBER, TAPE] = COLORS[mv.palette] ?? COLORS.day;
  ctx.imageSmoothingEnabled = false;
  if (width <= 700 || height <= 500) { // a phone: two dials where there is room
    const at = mv.free({ width: 193, height: 117, near: 'left' });
    if (!at) return;
    paint(boat, 129, 78, [['compass', 33], ['angle', 96]]);
    ctx.drawImage(panel, at.x, at.y, 193.5, 117);
    return;
  }
  // As many instruments as fit, with even room between them
  const w = Math.ceil(width / 2), names = ['speed', 'angle', 'compass', 'wind', ...(w > 580 ? ['horizon'] : [])];
  const radio = w > 520 ? 130 : 0, gap = (w - names.length * 66 - 96 - radio) / (names.length + (radio ? 3 : 2));
  const lever = gap + names.length * (66 + gap);
  paint(boat, w, 78, names.map((name, i) => [name, Math.round(gap + 33 + i * (66 + gap))]), Math.round(lever), radio && Math.round(lever + 96 + gap));
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, height - 160, width, 4);
  ctx.drawImage(panel, 0, height - 156, w * 2, 156);
});
`;
