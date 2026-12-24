// Copied from marineverse-frontend/src/globe3d/mods/examples/teletext.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Teletext

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "awa"],
    "parts": {
      "camera-hint": { "hidden": true },
      "minimap": { "hidden": true, "move": [0, -52] },
      "button-p151": { "at": "bottom-left" },
      "button-p152": { "at": "bottom-left", "move": [110, 0] },
      "button-map": { "at": "bottom-left", "move": [220, 0] },
      "button-logbook": { "at": "bottom-left", "move": [330, 0], "minWidth": 1000 }
    }
  },
  "phone": {
    "bar": ["sog", "hdg", "awa"],
    "parts": {
      "camera-hint": { "hidden": true }, "photo": { "hidden": true }
    }
  }
}

=== style.css
/* Black, and the pure colours of a television */
:root {
  --globe-ui-surface: #000;
  --globe-ui-surface-strong: #000;
  --globe-ui-fg: var(--mod-white);
  --globe-ui-muted: var(--mod-cyan);
  --globe-ui-border: #000;
  --globe-ui-raised: var(--mod-blue);
  --hud-accent: var(--mod-yellow);
  --hud-accent-fg: #000;
  --hud-port: var(--mod-red);
  --hud-stbd: var(--mod-green);
  --hud-radius: 0px;
  --hud-shadow: none;
  --mod-red: #f00; --mod-green: #0f0; --mod-yellow: #ff0; --mod-blue: #00f; --mod-cyan: #0ff; --mod-white: #fff;
}
/* The television turned down. The same colours for the page are in SETS of script.js */
:root[data-palette="dusk"] {
  --mod-red: #c00; --mod-green: #00c000; --mod-yellow: #c8c800; --mod-blue: #0000b8; --mod-cyan: #00c0c0; --mod-white: #ccc;
}
:root[data-palette="night"] {
  --mod-red: #7a1a10; --mod-green: #467a2a; --mod-yellow: #a8862a; --mod-blue: #1c1c5c; --mod-cyan: #3c7c7c; --mod-white: #b09a80;
}
/* Strong sun: the small words white too */
:root[data-palette="bright"] { --globe-ui-muted: #fff; }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * {
  font-family: "Lucida Console", Monaco, monospace !important;
}
[data-part], [data-part="camera"] > button, [data-part="instruments"] > *, [data-part="helm"] > *, [data-part="joystick"] > * {
  border: 0 !important;
  box-shadow: none !important;
}
[data-part="joystick"] > * { background: #000 !important; }
[data-part="boat-card"] strong, [data-bar] strong { color: var(--mod-yellow); }
[data-bar] span, [data-part="boat-card"] strong ~ * { font-size: 11px !important; }
/* As the four coloured keys of a remote control */
[data-part="motor"] { box-shadow: inset 10px 0 var(--mod-red) !important; }
[data-part="anchor"] { box-shadow: inset 10px 0 var(--mod-green) !important; }
[data-part="sails"] { box-shadow: inset 10px 0 var(--mod-yellow) !important; }
[data-part="helm"] > :last-child { box-shadow: inset 10px 0 var(--mod-cyan) !important; }
[data-part][aria-expanded="true"] { background: var(--mod-blue) !important; }
[data-part="joystick"] > * > :last-child { background: var(--mod-cyan) !important; box-shadow: none !important; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 8px 0 18px !important; font-size: 12px !important; }
[data-part="motor"] > span:last-child { bottom: 2px !important; }
/* The keys under the page */
[data-screen="phone"] [data-part^="button-"] { display: none; }
[data-part^="button-"] { filter: brightness(var(--globe-ui-dim, 1)); width: 110px; height: 44px; min-height: 0 !important; padding: 0 !important; color: #000; font-size: 15px; }
[data-part="button-p151"] { background: var(--mod-red); color: var(--mod-white); }
[data-part="button-p152"] { background: var(--mod-green); }
[data-part="button-map"] { background: var(--mod-yellow); }
[data-part="button-logbook"] { background: var(--mod-cyan); }
[data-part="helm"] > :last-child { padding-left: 20px !important; }
[data-screen="phone"] [data-part="helm"] svg:last-child { display: none; }
@media (max-width: 1000px) { [data-part="helm"] > :last-child strong + span { display: none; } }
@media (min-width: 701px) { [data-screen="phone"] [data-part="boat-card"] small { display: none; } }

=== keys.json
{ "1": "script p151", "2": "script p152", "m": "toggle minimap" }

=== script.js
// Pages of 40 letters by 24 lines. A letter is rows of 5 dots, each row one sign: 0-9 and a-v count to 31, 5 dots on or off
const FONT = {};
"A4ahhvhh Buhhuhhu Cehggghe Duhhhhhu Evgguggv Fvgguggg Gehggjhf Hhhhvhhh Ie44444e J11111he Khikokih Lggggggv Mhrllhhh Nhhpljhh Oehhhhhe Puhhuggg Qehhhlid Ruhhukih Sehge1he Tv444444 Uhhhhhhe Vhhhaa44 Whhhllla Xhha4ahh Yhha4444 Zv1248gv a00e1fhf bgguhhhu c00fgggf d11fhhhf e00ehvge f244e444 g00fhhhf1e hgguhhhh i40c444e j404444448 k889aca9 lc44444e m00qllll n00uhhhh o00ehhhe p00uhhhugg q00fhhhf11 r00bc888 s00fge1u t44e4442 u00hhhhf v00hhaa4 w00hhlla x00ha4ah y00hhhhf1e z00v248v 04ahhha4 14c4444e 2eh168gv 3v1261he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c .0000044 ,0000448 :0040004 -000e /11248gg '448"
  .split(' ').forEach(sign => { FONT[sign[0]] = [...sign.slice(1)].map(row => parseInt(row, 32)); });
const SETS = {
  day: { r: '#f00', g: '#0f0', y: '#ff0', b: '#00f', c: '#0ff', w: '#fff' },
  dusk: { r: '#c00', g: '#00c000', y: '#c8c800', b: '#0000b8', c: '#00c0c0', w: '#ccc' },
  night: { r: '#7a1a10', g: '#467a2a', y: '#a8862a', b: '#1c1c5c', c: '#3c7c7c', w: '#b09a80' },
};
let COLORS = SETS.day;

// The page is painted here, only when it changes. A letter has 12 x 20 pixels
const sheet = new OffscreenCanvas(480, 480);
const pen = sheet.getContext('2d');

function letter(sign, x, y, tall) {
  const rows = FONT[sign] ?? [];
  const on = (c, r) => (rows[r] ?? 0) & (16 >> c) && c >= 0;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) {
    if (on(c, r)) pen.rect(x + c * 2, y + r * 2 * tall, 2, 2 * tall);
    // Half dots where two meet at a corner make it rounder
    else for (const i of [0, 1]) for (const j of [0, 1]) {
      const side = c + i * 2 - 1, up = r + j * 2 - 1;
      if (on(side, r) && on(c, up) && !on(side, up)) pen.rect(x + c * 2 + i, y + (r * 2 + j) * tall, 1, tall);
    }
  }
}

// ^y: from here on yellow. ^B: on blue. These marks take no room. tall 2: double height
function line(text, row, columns, tall = 1) {
  let x = 0;
  text.split('^').forEach((part, i) => {
    const mark = i ? part[0] : 'w';
    pen.fillStyle = COLORS[mark.toLowerCase()];
    if (!COLORS[mark]) pen.fillRect(x * 12, row * 20, (columns - x) * 12, 20 * tall);
    pen.beginPath();
    for (const sign of i ? part.slice(1) : part) if (x < columns) letter(sign, x++ * 12 + 1, row * 20 + tall, tall);
    pen.fill();
  });
}

const POINTS = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ');
const FORCE = 'calm,light air,light breeze,gentle breeze,moderate breeze,fresh breeze,strong breeze,near gale,gale,severe gale,storm,violent storm,hurricane'.split(',');
const known = value => Number.isFinite(value);
const point = from => (known(from) ? POINTS[Math.round(from / 22.5) % 16] : '--').padEnd(4);
const force = knots => (!known(knots) ? '-' : [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].filter(from => Math.round(knots) >= from).length);
// The last word whose number is not above the value
const word = (value, words) => Object.entries(words).filter(([, from]) => value >= from).at(-1)[0];
const sea = metres => word(metres, { calm: 0, smooth: 0.1, slight: 0.5, moderate: 1.25, rough: 2.5, 'very rough': 4, high: 6, 'very high': 9 });
const sky = code => word(code, { Fair: 0, Cloudy: 2, Fog: 45, Drizzle: 51, Rain: 61, Snow: 71, Showers: 80, 'Snow showers': 85, Thunderstorms: 95 });
const sight = metres => word(metres / 1852, { 'very poor': 0, poor: 0.54, moderate: 2, good: 5 });
const round = value => (known(value) ? String(Math.round(value)) : '--');

// The ship's clock: a zone for every 15 degrees
const shipTime = time => new Date(+new Date(time) + Math.round((mv.boat?.lng ?? 0) / 15) * 3600000);
const two = value => String(value).padStart(2, '0');
const clock = date => two(date.getUTCHours()) + two(date.getUTCMinutes());

// Wind now, or in one of the next hours, in both widths of the page
function wind(when, from, knots, gust, waves, wide) {
  const f = force(knots);
  const start = when.padEnd(5) + point(from);
  if (!wide) return start + round(knots).padStart(2) + 'kn F' + f;
  return start + round(knots).padStart(3) + ' ' + (f + ' ' + (FORCE[f] ?? '')).padEnd(18) + round(gust).padStart(3) + (known(waves) ? waves.toFixed(1) + 'm' : '--').padStart(6);
}

function forecast(wide) {
  const { boat, weather } = mv;
  const hours = (mv.forecast ?? []).slice(1, 7);
  const lines = wide ? ['^cTIME WIND KN FORCE            GUST WAVES'] : [];
  lines.push('^R^w' + wind('NOW', boat.twd ?? weather?.windFrom, boat.tws ?? weather?.windKnots, weather?.gustKnots, weather?.waveMetres, wide));
  hours.forEach((hour, i) => lines.push((i % 2 ? '^c' : '^w') + wind(clock(shipTime(hour.time)), hour.windFrom, hour.windKnots, hour.gustKnots, hour.waveMetres, wide)));
  if (!wide || !weather) return lines;
  lines.push('');
  const waves = weather.waveMetres, later = hours.at(-1)?.waveMetres;
  if (known(waves)) lines.push('^gSea ' + sea(waves) + (known(later) && sea(later) !== sea(waves) ? ', ' + sea(later) + ' later.' : '.'));
  if (known(weather.code)) lines.push('^g' + sky(weather.code) + '.' + (known(weather.visibilityMetres) ? ' Visibility ' + sight(weather.visibilityMetres) + '.' : ''));
  const change = hours[2]?.pressure - weather.pressure;
  if (known(change)) lines.push('^gPressure ' + round(weather.pressure) + ', ' + (Math.abs(change) < 0.1 ? 'steady' : (change > 0 ? 'rising' : 'falling') + word(Math.abs(change), { ' slowly': 0, '': 1.6, ' quickly': 3.6, ' very rapidly': 6 })) + '.');
  return lines;
}

// The boats nearby, the nearest first
function boats() {
  const { lat, lng } = mv.boat;
  const rad = Math.PI / 180;
  const list = mv.nearby.map(({ name, knots, ...at }) => {
    const north = (at.lat - lat) * 60; // a minute of latitude is a nautical mile
    const east = ((at.lng - lng + 540) % 360 - 180) * 60 * Math.cos(lat * rad);
    return { name, knots, miles: Math.hypot(north, east), bearing: (Math.atan2(east, north) / rad + 360) % 360 };
  }).sort((a, b) => a.miles - b.miles).slice(0, 14);
  if (!list.length) return ['^gNobody in sight.'];
  return ['^cNAME                BEARING  KNOTS MILES', ...list.map(({ name, knots, miles, bearing }, i) => (i % 2 ? '^c' : '^w') + name.slice(0, 21).padEnd(24)
    + String(Math.round(bearing) % 360).padStart(3, '0') + (known(knots) ? knots.toFixed(1) : '--').padStart(7) + miles.toFixed(1).padStart(6))];
}

const pages = { 151: ['SHIPPING FORECAST', forecast], 152: ['BOATS NEARBY', boats] };
let page = 151;
for (const number in pages) mv.on('p' + number, () => { page = number; });
mv.button('p151', { label: 'Weather' });
mv.button('p152', { label: 'Boats' });
mv.button('logbook', { label: 'Logbook', command: 'open logbook' });
mv.button('map', { label: 'Map', command: 'toggle minimap' });

// Block graphics, 2 x 3 in a letter's place: a boat on waves as high as now
const BOAT = '    #|   ##|  ### #| #### ##| #### ###|##### ####||#########| #######'.split('|');
function picture(row, rows, second) {
  const block = (x, y, color) => { pen.fillStyle = color; pen.fillRect(x * 6, row * 20 + Math.round(y * 20 / 3), 6, 7); };
  const high = Math.min(3, mv.weather?.waveMetres ?? 0.5);
  const top = x => Math.round(rows * 3 - 4 + Math.sin(x / 5 + second) * high);
  const down = top(56) - 9;
  BOAT.forEach((blocks, y) => [...blocks].forEach((b, x) => { if (b === '#') block(50 + x, down + y, y > 6 ? COLORS.r : COLORS.w); }));
  for (let x = 0; x < 80; x++) for (let y = top(x); y < rows * 3; y++) block(x, y, y === top(x) ? COLORS.c : COLORS.b);
}

function paint(columns, rows, now) {
  const wide = columns === 40;
  const [title, body] = pages[wide ? page : 151]; // a phone: only the forecast
  COLORS = SETS[mv.palette] ?? SETS.day;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, 480, 480);
  if (!wide) {
    line('TELETEXT ^g151 ^y' + clock(now), 0, columns);
    ['^y' + title, ...body(false)].slice(0, rows - 1).forEach((text, i) => line(text, i + 1, columns));
    return;
  }
  line('P' + page + '  ^gTELETEXT ' + page + '  ^w' + now.toUTCString().replace(',', '').slice(0, 10) + '  ^y' + now.toISOString().slice(11, 16) + '/' + two(now.getUTCSeconds()), 0, 40);
  line('^B^y ' + title, 2, 40, 2);
  const lines = body(true).slice(0, rows - 5);
  lines.forEach((text, i) => line(text, i + 5, 40));
  const left = Math.min(rows - 6 - lines.length, 6); // for the picture
  if (left > 2) picture(rows - left, left, now.getUTCSeconds());
}

// The biggest page that has room
let painted = '';
mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (photo || !boat) return;
  const phone = width <= 700 || height <= 500;
  for (const rows of phone ? [6, 5, 4] : [24, 22, 20, 18, 16, 14, 11, 8]) {
    const columns = phone ? 17 : 40;
    const size = { width: phone ? 192 : 440, height: rows * 20 + 12 };
    const spot = mv.free({ ...size, near: 'bottom-left' });
    if (!spot) continue;
    const now = shipTime(Date.now());
    const state = page + ' ' + rows + ' ' + now.getUTCSeconds() + mv.palette;
    if (state !== painted) paint(columns, rows, now);
    painted = state;
    ctx.fillStyle = '#000';
    ctx.fillRect(spot.x, spot.y, size.width, size.height + (phone ? 0 : 8)); // down to the coloured keys
    ctx.drawImage(sheet, 0, 0, columns * 12, rows * 20, spot.x + 6, spot.y + 6, size.width - 12, rows * 20);
    return;
  }
});
`;
