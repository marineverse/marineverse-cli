// Copied from marineverse-frontend/src/globe3d/mods/examples/pirate.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Pirate map

=== layout.json
{
  "desktop": { "bar": ["sog", "hdg", "tws", "awa"], "parts": { "camera-hint": { "hidden": true } } },
  "phone": { "bar": ["sog", "tws", "awa"] }
}

=== style.css
/* "torn" and "wheel" are in images.json */
:root {
  --globe-ui-surface: #e9d2a0;
  --globe-ui-surface-strong: #e9d2a0;
  --globe-ui-fg: #2c1206;
  --globe-ui-muted: #66401e;
  --globe-ui-border: #7a4218;
  --hud-accent: #a3190f;
  --hud-accent-fg: #fbeccb;
  --hud-port: #a3190f;
  --hud-stbd: #2f5a24;
  --hud-radius: 3px;
  --mod-scrap: var(--image-torn);
}
/* By candle light: smoked parchment and amber ink. At dusk all is a little darker, in bright sun the ink is black */
:root[data-palette="night"] {
  --globe-ui-surface: #24160a; --globe-ui-surface-strong: #24160a; --globe-ui-raised: #38240f;
  --globe-ui-fg: #c4965a; --globe-ui-muted: #a07a48; --globe-ui-border: #7a4a20;
  --hud-accent: #cf5a34; --hud-accent-fg: #1a0c04; --hud-port: #cf5a34; --hud-stbd: #83974a; --mod-scrap: var(--image-burnt);
}
:root[data-palette="dusk"] { --globe-ui-surface: #c0ab7e; --globe-ui-surface-strong: #c0ab7e; --globe-ui-raised: #ac9668; --globe-ui-muted: #4f2f14; }
:root[data-palette="bright"] { --globe-ui-surface: #f6e6bf; --globe-ui-surface-strong: #f6e6bf; --globe-ui-fg: #000000; --globe-ui-muted: #2c1206; }
[data-palette="dusk"] [data-part]:not([data-state="expanded"]) { filter: brightness(calc(0.82 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="joystick"] { filter: brightness(calc(0.65 * var(--globe-ui-dim, 1))); }
[data-picture] { filter: sepia(0.4) saturate(1.15) contrast(1.08) brightness(1.05); }
[data-palette="night"] [data-picture] { filter: sepia(0.3); }
[data-part], [data-bar] strong { font-family: Luminari, Papyrus, "Palatino Linotype", Palatino, serif !important; }
/* Every box is a scrap of the map, with a picture as its burnt edge */
[data-part="boat-card"], [data-part="races"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"][data-state="collapsed"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: none !important;
  border: 1px solid #0000 !important;
  border-image: var(--mod-scrap) 20% fill / 15px / 4px !important;
  box-shadow: none !important;
}
[data-part="minimap"][data-state="expanded"] { border: 3px solid #2c1206 !important; border-radius: 4px !important; filter: sepia(0.55) brightness(var(--globe-ui-dim, 1)); }
[data-part="instruments"] span, [data-part="clock"] * { font-family: Papyrus, Georgia, serif !important; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { padding-inline: 11px 8px; gap: 7px; }
[data-part="motor"] > span:last-child { bottom: 3px; }
/* The stick is a gold coin on the ship's wheel */
[data-part="joystick"] > div { background: var(--image-wheel) center / 100% 100% !important; border: 0 !important; }
[data-part="joystick"] > div > div:last-child { background: radial-gradient(closest-side, #f3cf62 60%, #a8731a 64% 72%, #e2b23f 76%) !important; }
@media (max-width: 700px) { [data-part="helm"] strong + span { display: none; } }
@media (min-width: 701px) and (max-width: 1000px) {
  [data-part="menu"] { border: 0 !important; }
  [data-part="clock"], [data-bar] [data-reading="hdg"] { display: none !important; }
}

=== script.js
// A pirate's map: burnt parchment, a kraken, a compass with a skull, a red X where you are going, and what the captain
// says about the wind, the hour and the ships nearby. All of it is true, more or less.
// Ink, red, parchment, its burnt edge, the kraken and the wind
const day = ['#2c1206', '#a3190f', '#e9d2a0', '#b9813f88', '#c98a5e', '#1d5c8a'];
const night = ['#c4965a', '#cf5a34', '#24160a', '#4a2a10', '#4f301f', '#6f9ab5'];
let [INK, RED, PAPER, EDGE, SKIN, WIND] = day;
const FONT = 'px Luminari, Papyrus, "Palatino Linotype", Palatino, serif';
const rad = Math.PI / 180;
const known = Number.isFinite;

// ---- What the captain says ----
const sides = ['north', "nor'east", 'east', "sou'east", 'south', "sou'west", 'west', "nor'west"];
const side = degrees => sides[Math.round(degrees / 45) % 8];
const far = nm => (nm / 3).toFixed(1) + ' leagues (' + nm.toFixed(1) + ' nm)'; // a league is three miles
const winds = [ // below so many knots. * is where it comes from
  [1, "Not a breath o' wind. Whistle for it, lads!"],
  [7, "A whisper from the *. Every stitch o' canvas!"],
  [17, 'A fair wind from the *. We sail like honest folk!'],
  [30, 'She blows fresh from the *. Hold on to yer hats!'],
  [999, 'A gale from the *! Reef her, ye dogs, and lash yerselves to the wheel!'],
];
const watches = [ // of four hours
  'Middle watch. Only ghosts and helmsmen be awake.', "Mornin' watch. Who drank me coffee?", 'Forenoon watch. Swab them decks!',
  'Afternoon watch. The sun be over the yardarm. Rum!', 'Dog watch. And not a dog aboard.', 'First watch. Keep a weather eye open.',
];

function remarks(boat) {
  const said = [watches[Math.floor((mv.live?.hour ?? 12) / 4) % 6]];
  said.unshift(winds.find(([knots]) => boat.tws < knots)[1].replace('*', side(boat.twd)));
  if (boat.anchor) said.push('The anchor holds. So does the rum, for now.');
  if (boat.motor?.on) said.push('An engine?! What witchcraft be this?');
  // The nearest ship
  const [ship] = mv.nearby.map(({ name, lat, lng }) => {
    const north = (lat - boat.lat) * 60, east = ((lng - boat.lng + 540) % 360 - 180) * 60 * Math.cos(boat.lat * rad);
    return { name, nm: Math.hypot(north, east), at: Math.atan2(east, north) / rad + 360 };
  }).sort((a, b) => a.nm - b.nm);
  if (ship) said.push('Ship ahoy! ' + ship.name.slice(0, 16) + ', ' + far(ship.nm) + ' to the ' + side(ship.at) + '.');
  return said;
}

// ---- Drawing ----
const kept = {}; // what stays the same
function keep(name, key, width, height, draw) {
  key += mv.palette;
  if (kept[name]?.key !== key) {
    const canvas = new OffscreenCanvas(width * 2, height * 2);
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    draw(ctx, width, height);
    kept[name] = { key, canvas };
  }
  return kept[name].canvas;
}

// Draws a torn, burnt edge and gives what is inside it
function tear(ctx, width, height, deep) {
  const torn = new Path2D();
  let n = 0;
  const edge = (long, point) => { for (let at = deep; at < long - deep; at += 13) torn.lineTo(...point(at, deep * (0.7 + 0.3 * Math.sin((n += 1) ** 2)))); };
  edge(width, (at, cut) => [at, cut]);
  edge(height, (at, cut) => [width - cut, at]);
  edge(width, (at, cut) => [width - at, height - cut]);
  edge(height, (at, cut) => [cut, height - at]);
  torn.closePath();
  ctx.lineJoin = 'round';
  for (const [wide, color] of [[deep, EDGE], [deep / 2, '#7a4218aa'], [3, INK]]) { ctx.lineWidth = wide; ctx.strokeStyle = color; ctx.stroke(torn); }
  ctx.fillStyle = PAPER;
  return torn;
}

function drawFrame(ctx, width, height) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  const sea = tear(ctx, width, height, width <= 700 || height <= 500 ? 10 : 18);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(sea);
}

// An arm of the kraken. It curls more and more, and sways with the waves
function drawArm(ctx, x, y, angle, length, thick, curl, sway) {
  const back = [], front = [], suckers = [];
  for (let i = 0; i <= 22; i += 1) {
    const half = thick * (1 - i / 22) ** 0.8 / 2 + 1;
    const dx = -Math.sin(angle) * half, dy = Math.cos(angle) * half;
    back.push([x - dx, y - dy]);
    front.unshift([x + dx, y + dy]);
    if (i % 2 && i < 20) suckers.push([x + dx / 2, y + dy / 2, half * 0.36]);
    x += Math.cos(angle) * length / 22;
    y += Math.sin(angle) * length / 22;
    angle += curl * (i / 22) ** 2 + Math.sin(sway - i / 5) * 0.016;
  }
  ctx.beginPath();
  for (const point of [...back, ...front]) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = SKIN;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = PAPER;
  for (const [left, top, radius] of suckers) { ctx.beginPath(); ctx.arc(left, top, radius, 0, 7); ctx.fill(); ctx.stroke(); }
}

// Red with a light edge
function drawRed(ctx, wide) {
  ctx.lineCap = 'round';
  for (const [color, more] of [[PAPER, 3], [RED, 0]]) { ctx.strokeStyle = color; ctx.lineWidth = wide + more; ctx.stroke(); }
}
function drawX(ctx, x, y, size) {
  ctx.beginPath();
  for (const way of [-size, size]) { ctx.moveTo(x - way, y - size); ctx.lineTo(x + way, y + size); }
  drawRed(ctx, size * 0.6);
}

// The star of the compass: each point is dark on one side
function drawStar(ctx, size) {
  const radius = size / 2;
  ctx.translate(radius, radius);
  ctx.strokeStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.beginPath();
  ctx.arc(0, 0, radius - 1, 0, 7);
  ctx.stroke();
  for (const i of [1, 3, 5, 7, 0, 2, 4, 6]) {
    const long = (radius - 22) * (i % 2 ? 0.72 : 1);
    ctx.save();
    ctx.rotate(i * 45 * rad);
    for (const [half, color] of [[-0.2, PAPER], [0.2, INK]]) {
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(half * long, -long * 0.28); ctx.lineTo(0, -long);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = i ? INK : RED;
    if (i % 2 === 0) ctx.fillText('NESW'[i / 2], 0, 19 - radius);
    ctx.restore();
  }
}

// The compass turns, your bow is up. The blue arrow flies with the wind, the X is where you are going
function drawCompass(ctx, x, y, radius, boat, goal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.save();
  ctx.rotate(-boat.hdg * rad);
  ctx.drawImage(keep('star', radius, radius * 2, radius * 2, drawStar), -radius, -radius, radius * 2, radius * 2);
  const at = goal?.bearing * rad;
  if (known(at)) drawX(ctx, Math.sin(at) * (radius - 6), -Math.cos(at) * (radius - 6), 7);
  ctx.rotate(boat.twd * rad);
  ctx.strokeStyle = WIND;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const tip = -radius * 0.42;
  ctx.moveTo(-6, tip - 8); ctx.lineTo(0, tip); ctx.lineTo(6, tip - 8); ctx.moveTo(0, tip); ctx.lineTo(0, -radius);
  ctx.stroke();
  ctx.restore();
  // The skull
  const size = radius * 0.2;
  ctx.strokeStyle = INK;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(0, -size * 0.15, size * 0.85, 2.2, 0.94);
  ctx.lineTo(size / 2, size); ctx.lineTo(-size / 2, size);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  for (const half of [-1, 1]) { ctx.beginPath(); ctx.arc(half * size * 0.36, 0, size / 4, 0, 7); ctx.fill(); }
  for (const tooth of [-3, 0, 3]) ctx.fillRect(tooth - 0.5, size / 2, 1, size / 2);
  ctx.restore();
}

function writeLines(ctx, text, y, size, color) {
  ctx.font = size + FONT;
  ctx.fillStyle = color;
  let line = '';
  for (const word of text.split(' ')) {
    if (ctx.measureText(line + word).width > 225) { ctx.fillText(line, 184, y); line = ''; y += size * 1.3; }
    line += word + ' ';
  }
  ctx.fillText(line, 184, y);
}

// A dotted line over the sea to the X on the horizon, when you look that way
function drawWay(ctx, width, height, camera, goal) {
  const turn = (goal.bearing - camera.bearing + 540) % 360 - 180;
  const x = width / 2 + Math.tan(turn * rad) * height / (2 * Math.tan(camera.fov * rad / 2));
  if (Math.abs(turn) > 70 || x < 40 || x > width - 40) return;
  const from = height * 0.6; // under the boat
  const y = camera.horizon * height;
  ctx.setLineDash([1, 14]);
  ctx.beginPath();
  ctx.moveTo(width / 2, from);
  ctx.quadraticCurveTo(x, from, x, y + 16);
  drawRed(ctx, 6);
  ctx.setLineDash([]);
  drawX(ctx, x, y, 12);
}

function draw({ ctx, width, height, time, boat, camera, photo }) {
  const small = width <= 700 || height <= 500;
  const goal = mv.race?.next ?? boat?.waypoint;
  if (camera && !photo && known(goal?.bearing)) drawWay(ctx, width, height, camera, goal);
  const wild = 0.6 + Math.min(4, mv.live?.waves ?? 1) * 0.3; // the kraken in rough seas
  for (const big of small ? [0.5] : [1, 0.6]) {
    const den = mv.free({ width: 200 * big - 26, height: 210 * big + 20, near: 'left' });
    if (!den || den.x > 30) continue;
    drawArm(ctx, -8, den.y + 145 * big, -0.5, 250 * big, 26 * big, -0.42, time * wild + 2);
    drawArm(ctx, -8, den.y + 205 * big, -0.75, 330 * big, 40 * big, 0.4, time * wild);
    break;
  }
  ctx.drawImage(keep('frame', width + '/' + height, width, height, drawFrame), 0, 0, width, height);
  if (photo || !boat || !known(boat.tws)) return;

  const [wide, high] = small ? [116, 116] : [440, 178];
  const spot = mv.free({ width: wide, height: high, near: small ? 'bottom-left' : 'bottom' });
  if (!spot || spot.y < height * 0.4) return;
  const said = remarks(boat);
  const words = small ? '' : said[Math.trunc(time / 12) % said.length]; // no words on a phone
  const way = goal && !small ? (goal.name || 'Treasure').slice(0, 22) + ': ' + far(goal.nm) : '';
  ctx.drawImage(keep('scrap', words + way, wide, high, (on) => {
    on.fill(tear(on, wide, high, 12));
    writeLines(on, words, 42, 20, INK);
    writeLines(on, way, 138, 15, RED);
  }), spot.x, spot.y, wide, high);
  drawCompass(ctx, spot.x + high / 2 + (small ? 0 : 6), spot.y + high / 2, high / 2 - 13, boat, goal);
}
mv.on('frame', (view) => {
  [INK, RED, PAPER, EDGE, SKIN, WIND] = mv.palette === 'night' ? night : day;
  draw(view);
  if (mv.palette !== 'dusk') return;
  // A little darker, but only what is drawn
  view.ctx.globalCompositeOperation = 'source-atop';
  view.ctx.fillStyle = '#0003';
  view.ctx.fillRect(0, 0, view.width, view.height);
});

=== images.json
{
  "torn": "<svg viewBox='0 0 100 100' width='240' height='240'><path d='M2 6 18 7 34 6 50 6 66 7 82 7 98 4 93 18 96 34 95 50 97 66 96 82 93 98 82 92 66 95 50 94 34 93 18 92 2 96 8 82 8 66 3 50 7 34 6 18Z' fill='#e9d2a0' stroke='#b9813f' stroke-width='8'/><path d='M2 6 18 7 34 6 50 6 66 7 82 7 98 4 93 18 96 34 95 50 97 66 96 82 93 98 82 92 66 95 50 94 34 93 18 92 2 96 8 82 8 66 3 50 7 34 6 18Z' fill='none' stroke='#4a210c' stroke-width='3'/></svg>",
  "burnt": "<svg viewBox='0 0 100 100' width='240' height='240'><path d='M2 6 18 7 34 6 50 6 66 7 82 7 98 4 93 18 96 34 95 50 97 66 96 82 93 98 82 92 66 95 50 94 34 93 18 92 2 96 8 82 8 66 3 50 7 34 6 18Z' fill='#24160a' stroke='#4a2a10' stroke-width='8'/><path d='M2 6 18 7 34 6 50 6 66 7 82 7 98 4 93 18 96 34 95 50 97 66 96 82 93 98 82 92 66 95 50 94 34 93 18 92 2 96 8 82 8 66 3 50 7 34 6 18Z' fill='none' stroke='#7a4a20' stroke-width='3'/></svg>",
  "wheel": "<svg viewBox='0 0 100 100' width='300' height='300'><g fill='none' stroke-linecap='round'><path d='M93 68L7 32M68 93L32 7M32 93L68 7M7 68L93 32' stroke='#6b3c17' stroke-width='6'/><circle cx='50' cy='50' r='34' stroke='#2c1206' stroke-width='11'/><circle cx='50' cy='50' r='34' stroke='#9c6530' stroke-width='8'/></g></svg>"
}
`;
