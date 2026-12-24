// Copied from marineverse-frontend/src/globe3d/mods/examples/traveller.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: World traveller

=== layout.json
{
  "desktop": { "bar": ["sog", "hdg", "tws", "awa"], "parts": { "camera-hint": { "hidden": true } } },
  "phone": { "bar": ["sog", "tws", "awa"] },
  "themes": {
    "clean": {
      "desktop": { "bar": ["sog"], "parts": { "minimap": { "hidden": true }, "photo": { "hidden": true } } },
      "phone": { "bar": ["sog"], "parts": { "photo": { "hidden": true } } }
    },
    "detail": {
      "desktop": { "bar": ["hdg", "sog", "tws", "twd", "awa"] }
    },
    "racing": {
      "desktop": { "bar": ["sog", "twa", "tws"], "sizes": { "sog": 1.3, "twa": 1.3 } },
      "phone": { "bar": ["sog", "twa", "tws"] }
    }
  }
}

=== style.css
/* 1. The open ocean, and wherever nothing below fits: plain. The rest is mixed from these */
:root {
  --mod-ground: #14222e; --globe-ui-fg: #eef3f6; --globe-ui-border: #4d6474; --hud-accent: #6bb8e6; --hud-accent-fg: #0c1820;
  --hud-radius: 8px; --mod-line: 1px solid;
  --globe-ui-surface: var(--mod-ground); --globe-ui-surface-strong: var(--globe-ui-surface);
  --globe-ui-raised: color-mix(in srgb, var(--globe-ui-surface), var(--globe-ui-fg) 12%);
  --globe-ui-muted: color-mix(in srgb, var(--globe-ui-fg), var(--globe-ui-surface) 25%);
}
/* 2. The south: ochre and deep blue. Then by climate: turquoise, coral and palm shade, or ice */
:root[data-live-hemisphere="south"] {
  --mod-ground: #14315c; --globe-ui-fg: #fff2de; --globe-ui-border: #c8693a; --hud-accent: #f6bd4b; --hud-accent-fg: #2b1604;
  --hud-radius: 10px; --mod-line: 3px solid;
}
:root[data-live-climate="tropical"] {
  --mod-ground: #07575c; --globe-ui-fg: #fff6e6; --globe-ui-border: #45c5b5; --hud-accent: #ff9478; --hud-accent-fg: #3a1008;
  --hud-radius: 20px; --mod-line: 2px solid; --mod-motif: var(--image-palm);
}
:root[data-live-climate="polar"] { --mod-ground: #1f5874; --globe-ui-fg: #f0fafe; --globe-ui-border: #a9dcf0; --hud-accent: #a8e6ff; --hud-accent-fg: #0c2c3b; --hud-radius: 2px; --mod-line: 2px solid; }
/* 3. By region: later, so it goes before the climate */
:root[data-live-region="antarctic"] { --mod-ground: #1f5874; --globe-ui-fg: #f0fafe; --globe-ui-border: #a9dcf0; --hud-accent: #a8e6ff; --hud-accent-fg: #0c2c3b; --hud-radius: 2px; --mod-line: 2px solid; }
:root[data-live-region="australia"] { --mod-ground: #86391a; --globe-ui-border: #14315c; }
:root[data-live-region="japan"] {
  --mod-ground: #1c2b55; --globe-ui-fg: #f5f0e2; --globe-ui-border: #7486b5; --hud-accent: #f58d7b; --hud-accent-fg: #2b0f0a;
  --hud-radius: 3px; --mod-line: 1px solid; --mod-motif: var(--image-waves);
}
:root[data-live-region="europe"] {
  --mod-ground: #15304a; --globe-ui-fg: #f6eedb; --globe-ui-border: #f6eedb; --hud-accent: #e5b454; --hud-accent-fg: #1c1504;
  --hud-radius: 0px; --mod-line: 4px dotted;
}
:root[data-live-region="mediterranean"] {
  --mod-ground: #fdfaf3; --globe-ui-fg: #123a60; --globe-ui-border: #2c80c4; --hud-accent: #b84a24; --hud-accent-fg: #fff;
  --hud-radius: 14px; --mod-line: 3px solid;
}
:root[data-live-region="north-america"] {
  --mod-ground: #f4ebd7; --globe-ui-fg: #38200f; --globe-ui-border: #9a5526; --hud-accent: #bd1e2d; --hud-accent-fg: #fff;
  --hud-radius: 6px; --mod-line: 3px solid;
}
/* 4. The racing view says its name twice to go before all */
:root[data-theme="racing"][data-theme="racing"] { --mod-ground: #05090d; --globe-ui-fg: #fff; --hud-accent: #ffd84a; --hud-accent-fg: #1c1504; --mod-motif: none; }
/* 5. The brightness the person chose: darker grounds at dusk and night, nothing faint in bright light */
:root[data-palette="dusk"] { --globe-ui-surface: color-mix(in srgb, var(--mod-ground), #000 25%); }
:root[data-palette="night"][data-palette="night"] {
  --globe-ui-surface: color-mix(in srgb, var(--mod-ground), #000 82%);
  --globe-ui-fg: #c0a078; --globe-ui-border: #5c4630; --hud-accent: #d07a3c; --hud-accent-fg: #140a04;
}
:root[data-palette="bright"] { --globe-ui-muted: var(--globe-ui-fg); --mod-motif: none; }
[data-live-climate="tropical"] [data-picture] { filter: saturate(1.35) brightness(1.08); }
[data-palette="night"] [data-picture] { filter: none; }

[data-part] { font-family: Optima, Candara, "Trebuchet MS", sans-serif; }
[data-part="boat-card"], [data-part="races"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"], [data-part^="button"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="joystick"] > div {
  background: var(--mod-motif, none), var(--globe-ui-surface) !important;
  border: var(--mod-line) var(--globe-ui-border) !important;
}
[data-part]:not([data-part="joystick"], [data-part="clock"], [data-part="menu"]), [data-part="instruments"] > *, [data-part="helm"] > *, [data-part="camera"] > button { border-radius: var(--hud-radius) !important; }
[data-bar] strong { color: var(--hud-accent); }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { padding-inline: 10px 8px; gap: 7px; }
[data-part="motor"] > span:last-child { bottom: 3px; }
@media (max-width: 700px) { [data-part="helm"] strong + span { display: none; } }
@media (min-width: 701px) and (max-width: 1000px) {
  [data-part="menu"] { border: 0 !important; }
  [data-part="clock"], [data-bar] [data-reading="hdg"], [data-bar] [data-reading="twd"] { display: none !important; }
}

=== keys.json
{ "0": "theme none", "1": "theme clean", "2": "theme detail", "3": "theme racing" }

=== script.js
// A letter from wherever the boat is: its stamp and colours change with the region, and a port has its postmark.
// Keys 1 clean, 2 detail, 3 racing, 0 the usual view, or the button.

// ---- Which picture belongs to which region, else to the climate, as in style.css ----
const byRegion = { japan: 'japan', europe: 'europe', mediterranean: 'south', 'north-america': 'america', australia: 'cross', antarctic: 'ice' };
const byClimate = { tropical: 'palm', polar: 'ice' };
const colors = { // sky, sea, and two for the stripes of the letter
  japan: ['#f3ecda', '#24407c', '#24407c', '#d9534a'],
  europe: ['#5d86a3', '#17324d', '#17324d', '#c9952f'],
  south: ['#8fd0f0', '#1f75b8', '#2c80c4', '#c4552d'],
  america: ['#cfe1e6', '#27506b', '#27506b', '#c8202f'],
  cross: ['#14315c', '#2b6a8c', '#14315c', '#b8562a'],
  palm: ['#ffe0b5', '#1fb5a8', '#0f8f88', '#f27a5e'],
  ice: ['#c8e4f0', '#2f7597', '#2f7597', '#8cc3da'],
  ocean: ['#c3d5df', '#27536e', '#27536e', '#7d95a3'],
};
// Ink, letter, stamp, and the shade over its picture
const light = ['#22303c', '#f5edd9', '#fffefa', '#0000'];
const palettes = { dusk: ['#1c2831', '#bfb8a6', '#cbc7bc', '#0004'], night: ['#b89a72', '#1d1914', '#26211a', '#000a'] };
let [INK, PAPER, WHITE, SHADE] = light;
const PRINT = 'px Optima, Candara, "Trebuchet MS", sans-serif';
const HAND = 'px "Bradley Hand", "Segoe Print", Noteworthy, cursive';
const known = Number.isFinite;
const one = (value, unit = '') => (known(value) ? value.toFixed(1) + unit : '--');
const three = value => (known(value) ? String(Math.round(value + 360) % 360).padStart(3, '0') + '°' : '---');

// For those without a keyboard
const showButton = () => mv.button('view', { label: 'VIEW: ' + (mv.theme ?? 'usual').toUpperCase(), near: 'left', command: 'theme next' });
mv.on('theme', showButton);
showButton();

function write(ctx, text, x, y, font, fill, align = 'left') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
// Centred, smaller when it is too long
function writeFit(ctx, text, x, y, size, width) {
  ctx.font = 'bold ' + size + PRINT;
  write(ctx, text, x, y, 'bold ' + size * Math.min(1, width / ctx.measureText(text).width) + PRINT, INK, 'center');
}
function disc(ctx, fill, x, y, radius) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx.fill();
}
function shape(ctx, fill, ...points) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.fill();
}

// One picture for each look, 100 wide and 100 high. The sky and the sea, from 70 down, are there already
const pictures = {
  japan(ctx) {
    disc(ctx, '#d9534a', 64, 34, 17);
    // Seigaiha, the blue sea waves of old textiles
    for (let row = 0; row < 9; row += 1) for (let x = (row % 2) * 12; x <= 112; x += 24) {
      [12, 9, 6, 3].forEach((radius, i) => disc(ctx, i % 2 ? '#f3ecda' : '#24407c', x, 64 + row * 6, radius));
    }
  },
  europe(ctx) {
    shape(ctx, '#ffe9a855', 50, 27, 0, 8, 0, 34);
    shape(ctx, '#ffe9a855', 50, 27, 100, 14, 100, 44);
    shape(ctx, '#0f2336', 22, 78, 36, 66, 66, 66, 84, 78);
    shape(ctx, '#f6eedb', 45, 34, 55, 34, 59, 67, 41, 67);
    shape(ctx, '#b43a2e', 43.8, 44, 56.2, 44, 57.4, 54, 42.6, 54);
    shape(ctx, '#17324d', 42, 34, 50, 18, 58, 34);
    disc(ctx, '#ffe9a8', 50, 28, 3);
  },
  south(ctx) {
    disc(ctx, '#ffd76b', 80, 20, 9);
    for (const [x, y, wide, high] of [[14, 40, 24, 34], [58, 36, 24, 38], [34, 48, 28, 28], [76, 52, 24, 24], [0, 54, 20, 22]]) {
      shape(ctx, '#ffffff', x, y, x + wide, y, x + wide, y + high, x, y + high);
      shape(ctx, '#c4552d', x - 2, y, x + wide / 2, y - 8, x + wide + 2, y);
      shape(ctx, '#2c80c4', x + 8, y + 7, x + 13, y + 7, x + 13, y + 15, x + 8, y + 15);
    }
  },
  america(ctx) {
    shape(ctx, '#f8f1df', 47, 16, 47, 64, 16, 64, 24, 28);
    shape(ctx, '#f8f1df', 52, 14, 52, 64, 84, 66);
    shape(ctx, '#8a4a1e', 48, 6, 51, 6, 51, 70, 48, 70);
    shape(ctx, '#c8202f', 48, 5, 34, 9, 48, 13);
    shape(ctx, '#8a4a1e', 10, 68, 92, 68, 80, 79, 20, 79);
  },
  cross(ctx) {
    // The Southern Cross
    for (const [x, y, radius] of [[52, 8, 2.4], [48, 46, 2.8], [34, 29, 2.6], [66, 23, 2.2], [60, 33, 1.3]]) disc(ctx, '#ffffff', x, y, radius);
    shape(ctx, '#b8562a', 0, 50, 18, 46, 30, 58, 62, 62, 84, 72, 0, 76);
  },
  palm(ctx) {
    disc(ctx, '#f27a5e', 34, 46, 14);
    shape(ctx, '#f7e3bd', 60, 74, 100, 64, 100, 82);
    ctx.fillStyle = '#0a5a4c';
    for (const [x, y] of [[22, -2], [18, 22], [34, 42], [56, 56], [78, 62], [98, 60]]) {
      const middle = x / 2 + 50;
      ctx.fill(new Path2D(['M106 -8Q', middle, y / 2 - 16, x, y, 'Q', middle + 10, y / 2 + 2, 106, -8].join(' ')));
    }
  },
  ice(ctx) {
    shape(ctx, '#ffffff', 12, 74, 26, 40, 40, 30, 54, 48, 62, 74);
    shape(ctx, '#9fd0e4', 40, 30, 54, 48, 62, 74, 44, 74);
    shape(ctx, '#ffffff', 66, 74, 74, 54, 84, 50, 96, 74);
  },
  ocean(ctx) {
    // A lone albatross
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke(new Path2D('M24 36Q38 24 50 34Q62 22 78 30'));
  },
};

// A stamp, 116 x 140. Its teeth are the holes between: in the colour of the letter, or cut out
function drawStamp(ctx, look, words, cut) {
  const [sky, sea] = colors[look];
  shape(ctx, WHITE, 0, 0, 116, 0, 116, 140, 0, 140);
  ctx.save();
  ctx.translate(8, 8);
  ctx.beginPath();
  ctx.rect(0, 0, 100, 100);
  ctx.clip();
  shape(ctx, sky, 0, 0, 100, 0, 100, 100, 0, 100);
  shape(ctx, sea, 0, 70, 100, 70, 100, 100, 0, 100);
  pictures[look](ctx);
  shape(ctx, SHADE, 0, 0, 100, 0, 100, 100, 0, 100);
  ctx.restore();
  words.forEach((text, i) => writeFit(ctx, text, 58, (words.length > 1 ? 119 : 126) + i * 14, 13, 98));
  if (cut) ctx.globalCompositeOperation = 'destination-out';
  for (let at = 0; at <= 140; at += 8.28) for (const [x, y] of [[at, 0], [at, 140], [0, at], [116, at]]) if (x < 118) disc(ctx, PAPER, x, y, 2.6);
}

function drawPostmark(ctx, lines) {
  ctx.rotate(-0.16);
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = INK;
  for (const [radius, wide] of [[43, 2], [38, 1]]) { ctx.lineWidth = wide; ctx.beginPath(); ctx.arc(0, 0, radius, 0, 7); ctx.stroke(); }
  for (let y = -18; y <= 18; y += 9) {
    ctx.beginPath();
    for (let x = 46; x < 120; x += 2) ctx.lineTo(x, y + Math.sin(x / 6) * 2.5);
    ctx.stroke();
  }
  lines.forEach((text, i) => writeFit(ctx, text, 0, -12 + i * 17, i === 1 ? 14 : 11, 68));
}

function facts(boat, live) {
  const port = (boat.port ?? '').replace(/^Port of /, '');
  const place = Math.abs(boat.lat).toFixed(1) + '°' + (boat.lat < 0 ? 'S' : 'N') + ' ' + Math.abs(boat.lng).toFixed(1) + '°' + (boat.lng < 0 ? 'W' : 'E');
  const today = new Date(Date.now() + Math.round(boat.lng / 15) * 3600e3).toUTCString().slice(5, 16).toUpperCase();
  return {
    region: live.regionState.replace(/-/g, ' ').toUpperCase(),
    port: boat.inPort && port ? port : null,
    postmark: boat.inPort && port ? ['WELCOME TO', port.toUpperCase(), today] : [live.placeState === 'sea' ? 'AT SEA' : 'INSHORE', place, today],
    lines: mv.theme === 'detail'
      ? ['Land ' + one(boat.landNm, ' nm'), 'Port ' + one(boat.portNm, ' nm'), 'Waves ' + one(mv.weather?.waveMetres, ' m'), 'Air ' + one(mv.weather?.temperature, ' °C'), 'Baro ' + one(mv.weather?.pressure), 'Gusts ' + one(mv.weather?.gustKnots, ' kt')]
      : [boat.name ?? '', port ? (boat.inPort ? 'In port' : port + ', ' + one(boat.portNm, ' nm')) : place],
  };
}

function drawLetter(ctx, look, { region, postmark, lines }) {
  const [, , first, second] = colors[look];
  // The stripes of airmail
  for (let x = -20, i = 0; x < 540; x += 14, i += 1) shape(ctx, [first, PAPER, second, PAPER][i % 4], x, 0, x + 14, 0, x - 166, 180, x - 180, 180);
  shape(ctx, SHADE, 0, 0, 360, 0, 360, 180, 0, 180);
  shape(ctx, PAPER, 6, 6, 354, 6, 354, 174, 6, 174);
  const two = lines.length > 3;
  lines.forEach((line, i) => write(ctx, line.slice(0, 22), two ? 18 + Math.floor(i / 3) * 104 : 20, (two ? 122 : 138) + (two ? i % 3 : i) * 21, '600 ' + (two ? 15 : 17) + HAND, INK));
  ctx.save();
  ctx.translate(230, 20);
  drawStamp(ctx, look, [region]);
  ctx.restore();
  ctx.translate(170, 56);
  drawPostmark(ctx, postmark);
}

// The racing view: the next mark in big numbers
function drawRace(ctx, boat) {
  const goal = mv.race?.next ?? boat.waypoint;
  const place = mv.race?.place ? 'PLACE ' + mv.race.place + '   ' : '';
  // VMG: how fast to windward, below 0 away from it
  const vmg = known(boat.sog) && known(boat.twa) ? boat.sog * Math.cos(boat.twa * Math.PI / 180) : null;
  const night = mv.palette === 'night';
  ctx.fillStyle = '#05090d';
  ctx.fillRect(0, 0, 390, 104);
  write(ctx, (place + (goal ? 'NEXT: ' + (goal.name ?? 'MARK') : 'NO MARK SET')).slice(0, 36), 16, 24, '600 14' + PRINT, night ? '#d07a3c' : '#ffd84a');
  [['BRG', three(goal?.bearing)], ['DIST nm', one(goal?.nm)], ['VMG kt', one(vmg)]].forEach(([label, value], i) => {
    write(ctx, value, 16 + i * 126, 72, 'bold 40' + PRINT, night ? INK : '#ffffff');
    write(ctx, label, 16 + i * 126, 92, '600 13' + PRINT, night ? INK : '#dfe7ec');
  });
}

// ---- Every frame ----
let kept = null; // what stays the same
function keep(key, width, height, draw) {
  if (kept?.key !== key) {
    const canvas = new OffscreenCanvas(width * 2, height * 2);
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    draw(ctx);
    kept = { key, canvas };
  }
  return kept.canvas;
}

mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (photo || !boat || !mv.live?.regionState || mv.theme === 'clean') return;
  [INK, PAPER, WHITE, SHADE] = palettes[mv.palette] ?? light;
  const small = width <= 700 || height <= 500;
  const racing = mv.theme === 'racing';
  // The next mark, a letter or, on a phone, only its stamp
  const [wide, high] = racing ? [390, 104] : small ? [96, 116] : [360, 180];
  const spot = !(racing && small) && mv.free({ width: wide, height: high, near: small ? 'bottom-left' : 'bottom' });
  if (!spot || spot.y < height * 0.4) return;
  ctx.translate(spot.x, spot.y);
  if (racing) { drawRace(ctx, boat); return; }
  const look = byRegion[mv.live.regionState] ?? byClimate[mv.live.climateState] ?? (boat.lat < 0 ? 'cross' : 'ocean');
  const told = facts(boat, mv.live);
  const key = JSON.stringify([look, told, small, mv.palette]);
  ctx.shadowColor = '#0008';
  ctx.shadowBlur = 8;
  ctx.drawImage(small ? keep(key, 116, 140, on => drawStamp(on, look, told.port ? ['WELCOME TO', told.port] : [told.region], true))
    : keep(key, wide, high, on => drawLetter(on, look, told)), 0, 0, wide, high);
});

=== images.json
{
  "waves": "<svg viewBox='0 0 24 12' width='48' height='24'><g fill='none' stroke='#ffffff' stroke-opacity='0.13'><circle cx='12' cy='12' r='11'/><circle cx='12' cy='12' r='7'/><circle cx='12' cy='12' r='3'/><circle cx='0' cy='18' r='11'/><circle cx='24' cy='18' r='11'/></g></svg>",
  "palm": "<svg viewBox='0 0 60 60' width='60' height='60'><path d='M5 55Q25 35 55 5M15 45L12 30M25 35L23 18M35 25L35 10M15 45L30 48M25 35L42 37M35 25L50 26' fill='none' stroke='#8ff0dc' stroke-opacity='0.14' stroke-width='3'/></svg>"
}
`;
