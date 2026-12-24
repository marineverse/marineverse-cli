// Copied from marineverse-frontend/src/globe3d/mods/examples/christmas.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Christmas

=== layout.json
{
  "desktop": { "bar": ["sog", "hdg", "tws", "awa"], "parts": { "camera-hint": { "hidden": true } } },
  "phone": { "bar": ["sog", "tws", "awa"] }
}

=== style.css
/* Santa's coat: red velvet, white fur, gold buttons. "snow" and "santa" are in images.json */
:root {
  --globe-ui-surface: #a5121bf2;
  --globe-ui-surface-strong: var(--globe-ui-surface);
  --globe-ui-raised: #c4303a;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #ffdccb;
  --globe-ui-border: #f3c969;
  --hud-accent: #f3c969;
  --hud-accent-fg: #5a0a0f;
  --hud-port: #ffc0b4;
  --hud-stbd: #a8f5b8;
  --hud-radius: 14px;
  --mod-shade: #0000;
  --mod-lamp: 1;
  --mod-tree: #14663a;
  --globe-ui-font: ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif;
  --globe-ui-font-mono: var(--globe-ui-font); /* the numbers */
}
/* By candlelight. --mod-shade lies on the snow, --mod-lamp dims Santa and his cane */
:root[data-palette="dusk"] { --globe-ui-surface: #7a0e15; --globe-ui-raised: #94262e; --globe-ui-fg: #fff0e6; --globe-ui-muted: #eebfa8; --globe-ui-border: #c09c4c; --hud-accent: #d8b050; --hud-accent-fg: #3c0608; --mod-shade: #3c060866; --mod-lamp: 0.75; --mod-tree: #0f4c2b; }
:root[data-palette="night"] { --globe-ui-surface: #2a0709; --globe-ui-raised: #40100f; --globe-ui-fg: #cc9078; --globe-ui-muted: #a87460; --globe-ui-border: #5e4620; --hud-accent: #9c7838; --hud-accent-fg: #1c0406; --mod-shade: #1c0406c0; --mod-lamp: 0.4; --mod-tree: #0a2416; --hud-port: #d07868; --hud-stbd: #5ca070; }
:root[data-palette="bright"] { --globe-ui-surface: #8c0a12; --globe-ui-raised: #b01c26; --globe-ui-fg: #ffffff; --globe-ui-muted: #ffffff; --globe-ui-border: #ffffff; --hud-accent: #ffe08a; --hud-accent-fg: #3c0608; }
[data-palette="night"] [data-part="camera"] kbd { background: none; color: inherit; }
[data-picture] { filter: brightness(0.96) saturate(1.2) contrast(1.04); }
/* Snow lies on every box */
[data-part="boat-card"], [data-part="races"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"][data-state="collapsed"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="panel"], [data-part^="button-"] {
  background: linear-gradient(var(--mod-shade), var(--mod-shade)) top / 100% 9px no-repeat, var(--image-snow) top left / 64px 9px repeat-x, var(--globe-ui-surface) !important;
  border: 1px solid var(--globe-ui-border) !important;
  border-radius: 14px !important;
  color: var(--globe-ui-fg) !important;
}
/* What is open is as green as the tree */
[data-part="motor"][aria-expanded="true"], [data-part="anchor"][aria-expanded="true"], [data-part="sails"][aria-expanded="true"] {
  background: linear-gradient(var(--mod-shade), var(--mod-shade)) top / 100% 9px no-repeat, var(--image-snow) top left / 64px 9px repeat-x, var(--mod-tree) !important;
}
[data-part="minimap"][data-state="expanded"] { border: 3px solid var(--globe-ui-border) !important; border-radius: 14px !important; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { padding-inline: 12px 8px; gap: 8px; }
/* The battery's line clear of the word above it, and of the round corners */
[data-part="motor"] > span:last-child { bottom: 3px; left: 14px; right: 14px; }
/* Santa steers, in a ring of candy cane */
[data-part="joystick"] > div {
  background: radial-gradient(closest-side, var(--mod-tree) 83%, #0000 84%), linear-gradient(var(--mod-shade), var(--mod-shade)), repeating-conic-gradient(#d5202b 0 15deg, #ffffff 15deg 30deg) !important;
  border: 1px solid var(--globe-ui-border) !important;
}
[data-part="joystick"] > div > div:last-child { background: var(--image-santa) center / 100% 100% !important; box-shadow: none !important; filter: brightness(var(--mod-lamp)); }
@media (max-width: 700px) { [data-part="helm"] strong + span { display: none; } }
/* A tablet upright, a phone on its side */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-part="menu"] { border: 0 !important; }
  [data-part="clock"], [data-bar] [data-reading="hdg"] { display: none !important; }
}

=== keys.json
{
  "x": "script hoho"
}

=== script.js
// Christmas at sea: snow that blows with the real wind, fairy lights, Santa's sleigh, the way to the North Pole and how
// many sleeps are left. A photo of the view becomes a Christmas card.
const RED = '#a5121b';
const GOLD = '#f3c969';
const FONT = 'px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
const SCRIPT = 'px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive';
const LIGHTS = ['#ff4d4d', '#ffd34d', '#4dd97a', '#5ab8ff', '#ff8ad8'];
const rad = Math.PI / 180;

// ---- What to say ----
function greeting() {
  const now = new Date();
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  if (month === 11 && day === 25) return 'Merry Christmas!';
  if (month === 0 && day === 1) return 'Happy New Year!';
  const party = month === 11 && day > 25; // the next one
  const left = Math.round(((party ? Date.UTC(year + 1, 0, 1) : Date.UTC(year, 11, 25)) - Date.UTC(year, month, day)) / 86400000);
  return left + (left === 1 ? ' sleep' : ' sleeps') + ' till ' + (party ? 'New Year' : 'Christmas');
}
const sides = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const toPole = boat => Math.round((90 - boat.lat) * 60).toLocaleString('en') + ' nm';

function news(boat) {
  const said = ['The North Pole is ' + toPole(boat) + ' off. Steer 000.', 'Leave a carrot on the foredeck. Reindeer get hungry at sea.', 'No chimney aboard? Santa takes the hatch.'];
  if (Number.isFinite(boat.tws) && Number.isFinite(boat.twd)) {
    const from = sides[Math.round(boat.twd / 45) % 8];
    said.unshift(boat.tws < 4 ? 'Hardly any wind. The sleigh will be on time.' : boat.tws < 22 ? 'Wind from the ' + from + ', ' + Math.round(boat.tws) + ' kt. Good sleigh weather.' : Math.round(boat.tws) + ' kt from the ' + from + '. Hold on to your hat, Santa!');
  }
  if (boat.anchor) said.push('Anchored. Easier for Santa to find you.');
  if (mv.nearby[0]) said.push(mv.nearby[0].name.slice(0, 18) + ' is close by, and on the nice list.');
  return said;
}

// ---- Drawing ----
// Drawn once and kept, as sharp as a phone's screen
function picture(width, height, draw) {
  const canvas = new OffscreenCanvas(width * 2, height * 2);
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  draw(ctx);
  return canvas;
}

// Santa, his sleigh and three reindeer, flying to the right
const sleigh = picture(300, 80, (ctx) => {
  ctx.lineCap = ctx.lineJoin = 'round';
  const line = (color, wide, ...points) => { ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.beginPath(); for (const point of points) ctx.lineTo(...point); ctx.stroke(); };
  const ball = (color, x, y, wide, high = wide) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, wide, high, 0, 0, 7); ctx.fill(); };
  line(GOLD, 1.5, [84, 44], [150, 36], [265, 28]); // the reins
  // The sack, Santa and the sleigh
  ball('#7a4a22', 26, 34, 15, 17);
  ball(RED, 58, 38, 12, 15);
  ball('#ffffff', 60, 27, 7, 8);
  ball('#f6c9a4', 62, 21, 5.5);
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.moveTo(54, 18); ctx.lineTo(69, 17); ctx.lineTo(50, 5); ctx.fill();
  line('#ffffff', 4, [54, 18], [69, 17]);
  ball('#ffffff', 49, 6, 3);
  line(RED, 5, [66, 36], [82, 42]);
  ctx.fillStyle = '#14663a';
  ctx.beginPath(); ctx.moveTo(6, 30); ctx.quadraticCurveTo(12, 46, 40, 44); ctx.lineTo(74, 46); ctx.quadraticCurveTo(86, 44, 88, 32); ctx.quadraticCurveTo(96, 62, 70, 62); ctx.lineTo(22, 62); ctx.quadraticCurveTo(4, 58, 6, 30); ctx.fill();
  line(GOLD, 2, [12, 45], [40, 49], [76, 50], [87, 42]);
  line(GOLD, 3, [6, 72], [84, 72], [96, 64]);
  line(GOLD, 2, [26, 62], [26, 72]);
  line(GOLD, 2, [68, 62], [68, 72]);
  // The reindeer, each a little higher. The first has the nose
  for (const [x, y, nose] of [[140, 42, '#2c1206'], [195, 37, '#2c1206'], [250, 32, '#ff2a2a']]) {
    const coat = '#9a6236';
    for (const [from, knee, foot] of [[-15, -23, -30], [-10, -15, -24], [11, 20, 27], [15, 26, 34]]) line(coat, 3, [x + from, y + 4], [x + knee, y + 15], [x + foot, y + 19]);
    ball(coat, x, y, 18, 8);
    line(coat, 7, [x + 13, y - 2], [x + 23, y - 14]);
    ball(coat, x + 28, y - 16, 8, 5);
    ball(nose, x + 36, y - 15, nose === '#ff2a2a' ? 3.5 : 2);
    line('#e9d2a0', 1.8, [x + 22, y - 19], [x + 17, y - 29], [x + 12, y - 31]);
    line('#e9d2a0', 1.8, [x + 18, y - 26], [x + 22, y - 32]);
    line(RED, 3, [x - 3, y - 8], [x - 3, y + 7]);
    ball('#ffffff', x - 19, y - 3, 3);
  }
});

// Every 50 seconds, or when somebody calls
let flight = 6; // the time it starts
let clock = 0;
const fly = () => { flight = clock; mv.notice('Ho ho ho!'); };
mv.on('hoho', fly);
function drawSleigh(ctx, width, height, horizon, photo) {
  const size = width <= 700 ? 0.6 : height <= 500 ? 0.7 : 1;
  const gone = (clock - flight) / 13; // how much of the way
  if (gone > 1) { if (clock - flight > 50) flight = clock; return; }
  if (gone < 0) return;
  const x = -300 * size + gone * (width + 300 * size);
  // Over the horizon, but under the buttons at the top
  const roof = photo ? 0 : Math.max(0, ...['boat-card', 'camera', 'fullscreen'].map(id => mv.parts[id]).filter(part => part && part.top < 90).map(part => part.top + part.height));
  const y = Math.max(roof + 8, horizon * height - 95 * size) + (1 - Math.sin(gone * Math.PI)) * 14 * size;
  // Stardust behind it
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 26; i += 1) {
    const back = i * 9 * size;
    const twinkle = 1.8 * (1 - i / 26) * (1 + Math.sin(clock * 9 + i * 2.4) * 0.6);
    ctx.beginPath();
    ctx.arc(x - back, y + 58 * size + Math.sin(i * 1.7) * 8 + back * 0.05, twinkle, 0, 7);
    ctx.fill();
  }
  ctx.drawImage(sleigh, x, y + Math.sin(clock * 3) * 3, 300 * size, 80 * size);
}

// Snow: nearer flakes are bigger and faster. The wind carries it across the picture
const flakes = Array.from({ length: 130 }, (_, i) => ({ x: Math.random(), y: Math.random(), near: 0.35 + (i / 130) * 0.65 }));
function drawSnow(ctx, width, height, dt, boat, camera) {
  const across = camera && boat?.tws ? Math.sin((boat.twd + 180 - camera.bearing) * rad) * Math.min(boat.tws, 30) * 5 : 12;
  ctx.fillStyle = '#ffffffd9';
  ctx.beginPath();
  for (const flake of width <= 700 || height <= 500 ? flakes.slice(70) : flakes) {
    flake.y = (flake.y + dt * 62 * flake.near / height) % 1;
    flake.x = (flake.x + dt * (across + Math.sin(clock + flake.near * 60) * 14) * flake.near / width + 1) % 1;
    const [x, y] = [flake.x * width, flake.y * height];
    ctx.moveTo(x + 3, y);
    ctx.arc(x, y, flake.near * 3.4, 0, 7);
  }
  ctx.fill();
}

// Fairy lights along the top, and snow that has settled at the bottom
function drawEdges(ctx, width, height) {
  const step = 46;
  ctx.strokeStyle = '#0c3b20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  for (let x = 0; x < width; x += step) ctx.quadraticCurveTo(x + step / 2, 11, x + step, 1);
  ctx.stroke();
  for (let i = 0; i * step / 2 < width; i += 1) {
    const on = Math.sin(clock * 2.2 + i * 1.9) > -0.3;
    const [x, y] = [i * step / 2, i % 2 ? 10 : 5];
    ctx.fillStyle = LIGHTS[i % 5];
    ctx.globalAlpha = on ? 0.35 : 0;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    ctx.globalAlpha = on ? 1 : 0.55;
    ctx.beginPath(); ctx.ellipse(x, y, 3.2, 4.6, 0, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const deep = width <= 700 || height <= 500 ? 7 : 13;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 20; x += 20) ctx.lineTo(x, height - deep - Math.sin(x / 71) * deep * 0.4 - Math.sin(x / 29) * deep * 0.2);
  ctx.lineTo(width, height);
  ctx.fill();
}

function write(ctx, text, x, y, font, color, edge) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  if (edge) { ctx.lineWidth = 5; ctx.strokeStyle = edge; ctx.strokeText(text, x, y); }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// A star over the horizon, true north, when you look that way
function drawPole(ctx, width, height, boat, camera) {
  const turn = (540 - camera.bearing) % 360 - 180;
  if (Math.abs(turn) > 60) return;
  const x = width / 2 + Math.tan(turn * rad) * height / (2 * Math.tan(camera.fov * rad / 2));
  if (x < 60 || x > width - 60) return;
  const y = camera.horizon * height - 34;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) { const long = i % 2 ? 4 : i % 4 ? 9 : 18; ctx.lineTo(x + Math.sin(i * 22.5 * rad) * long, y - Math.cos(i * 22.5 * rad) * long); }
  ctx.fill();
  write(ctx, 'North Pole ' + toPole(boat), x, y + 34, '600 13' + FONT, '#ffffff', '#5a0a0f');
}

// Paper, edge, greeting and news, by the brightness the person chose
const TAGS = { day: ['#fffaf0', RED, RED, '#14663a'], dusk: ['#5c0c12', '#c09c4c', '#f3c969', '#fff0e6'], night: ['#2a0709', '#5e4620', '#b08a44', '#a87460'], bright: ['#ffffff', RED, '#8c0a12', '#003c1c'] };
// The tag of a present: the sleeps left and Santa's news. A phone has the first only
function drawTag(ctx, width, height, boat) {
  const small = width <= 700 || height <= 500;
  const [wide, high] = small ? [196, 34] : [380, 78];
  const spot = mv.free({ width: wide, height: high, near: 'bottom' });
  if (!spot || spot.y < height * 0.45) return;
  const middle = spot.x + wide / 2;
  const [paper, edge, title, words] = TAGS[mv.palette] ?? TAGS.day;
  ctx.fillStyle = paper;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(spot.x, spot.y, wide, high, small ? 17 : 12); ctx.fill(); ctx.stroke();
  if (small) { write(ctx, greeting(), middle, spot.y + 23, '700 15' + FONT, title); return; }
  write(ctx, greeting(), middle, spot.y + 36, '700 26' + FONT, title);
  const said = boat ? news(boat) : [''];
  write(ctx, said[Math.floor(clock / 9) % said.length], middle, spot.y + 61, '500 13.5' + FONT, words);
}

mv.on('frame', ({ ctx, width, height, dt, time, boat, camera, photo }) => {
  clock = time;
  if (camera && boat && !photo && Number.isFinite(boat.lat)) drawPole(ctx, width, height, boat, camera);
  drawSleigh(ctx, width, height, Math.min(0.6, Math.max(0.25, camera?.horizon ?? 0.35)), photo);
  drawSnow(ctx, width, height, dt, boat, camera);
  drawEdges(ctx, width, height);
  // Eyes used to the dark: a shade over all that is drawn so far, not over the sea
  const shade = { dusk: 0.3, night: 0.62 }[mv.palette];
  if (shade && !photo) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(16, 3, 6, ' + shade + ')';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (!photo) { drawTag(ctx, width, height, boat); return; }
  // A photo is a Christmas card
  const size = Math.min(64, width / 11);
  write(ctx, 'Merry Christmas', width / 2, height * 0.84, '700 ' + size + SCRIPT, '#ffffff', RED);
  if (boat?.name) write(ctx, 'from ' + boat.name, width / 2, height * 0.84 + size * 0.62, '600 ' + size * 0.36 + FONT, GOLD, RED);
});

// A button to call him, where there is room
let button = false;
mv.on('view', ({ width, height }) => {
  const room = width > 1000 && height > 500;
  if (room && !button) mv.button('hoho', { label: 'Ho ho ho!', near: 'left' });
  if (!room && button) mv.removeButton('hoho');
  button = room;
});

=== images.json
{
  "snow": "<svg viewBox='0 0 64 9' width='128' height='18'><path d='M0 0H64V5C56 5 56 8.5 48 8.5C40 8.5 40 4 32 4C24 4 24 7 16 7C8 7 8 5 0 5Z' fill='#ffffff'/></svg>",
  "santa": "<svg viewBox='0 0 100 100' width='200' height='200'><circle cx='50' cy='50' r='48' fill='#ffffff'/><ellipse cx='50' cy='50' rx='27' ry='22' fill='#f6c9a4'/><path d='M12 40Q18 2 54 4Q84 8 88 40Z' fill='#d5202b'/><rect x='8' y='33' width='84' height='13' rx='6.5' fill='#ffffff' stroke='#e6dcd2'/><circle cx='88' cy='26' r='9' fill='#ffffff' stroke='#e6dcd2'/><circle cx='40' cy='53' r='3.5' fill='#2c1206'/><circle cx='60' cy='53' r='3.5' fill='#2c1206'/><circle cx='50' cy='61' r='5.5' fill='#e8707a'/><path d='M27 66Q38 60 50 67Q62 60 73 66Q62 76 50 71Q38 76 27 66Z' fill='#ffffff' stroke='#e6dcd2'/><path d='M43 77Q50 83 57 77' fill='none' stroke='#a5121b' stroke-width='3'/></svg>"
}
`;
