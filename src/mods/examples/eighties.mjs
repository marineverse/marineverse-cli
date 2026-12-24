// Copied from marineverse-frontend/src/globe3d/mods/examples/eighties.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Arcade 80s

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "awa", "battery"],
    "parts": { "camera-hint": { "hidden": true } }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #000;
  --globe-ui-surface-strong: #000;
  --globe-ui-fg: #fff;
  --globe-ui-muted: var(--mod-line);
  --globe-ui-border: var(--mod-line);
  --hud-accent: #ffe14d;
  --hud-accent-fg: #000;
  --hud-radius: 0px;
  --globe-ui-font: Monaco, "Lucida Console", "Courier New", monospace;
  --hud-port: #ff4d6d;
  --hud-stbd: #5dff6b;
  --mod-line: #3fe0ff;
  --mod-red: #ff4d6d;
  --mod-green: #5dff6b;
  --hud-shadow: 0 0 0 2px var(--mod-line); /* the edge of the opened panels */
}
/* Night: an amber screen */
:root[data-palette="night"] {
  --globe-ui-fg: #c98a3c; --mod-line: #94601f; --mod-red: #7a2a1c; --mod-green: #6b5a1c;
  --hud-accent: #cc8014; --hud-port: #c8503c; --hud-stbd: #6f8030;
}
:root[data-palette="dusk"] {
  --globe-ui-fg: #d6dadc; --mod-line: #2f9fb6; --mod-red: #b83c52; --mod-green: #45b050;
  --hud-accent: #ccb43e; --hud-port: #e0566c; --hud-stbd: #45b050;
}
/* Few, strong colours */
[data-picture] { filter: saturate(1.9) contrast(1.35) brightness(0.85); }
[data-part], [data-part] * { border-radius: 0 !important; }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * {
  font-family: var(--globe-ui-font) !important;
  text-transform: uppercase;
}
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="minimap"], [data-part="joystick"] > *,
[data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: #000 !important;
  border: 3px solid var(--mod-line) !important;
  box-shadow: none !important;
}
[data-part="instruments"] > * { border-color: var(--mod-red) !important; }
[data-part="minimap"] { border-color: var(--mod-green) !important; }
[data-part][aria-expanded="true"] { border-color: var(--hud-accent) !important; }
[data-bar] strong { color: var(--hud-accent); }
[data-part="joystick"] > * > :last-child { background: var(--hud-accent) !important; box-shadow: none !important; }
/* The open map in the colours of a dark screen, and its two buttons */
[data-part="minimap"][data-state="expanded"] > :last-child { filter: invert(1) hue-rotate(180deg) saturate(1.6); }
[data-palette="night"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: brightness(calc(0.7 * var(--globe-ui-dim, 1))) sepia(0.6); }
[data-part="minimap"][data-state="expanded"] > :first-child * { background: #000 !important; color: var(--globe-ui-fg) !important; }
/* Room for "Down 25 m" */
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 6px !important; padding: 0 8px !important; font-size: 12px !important; }
[data-part="anchor"] > span { margin: 0 !important; }
[data-bar] span, [data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 11px !important; }
[data-part="camera"] button * { background: none !important; color: var(--globe-ui-fg) !important; }
/* Phones: only who has the helm */
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
[data-screen="phone"] [data-part="helm"] > :last-child { gap: 6px; padding: 4px 8px !important; font-size: 12px !important; }
/* The battery line stays clear of the words over it */
[data-part="motor"] > span:last-child { bottom: 2px !important; }
/* Wide letters need a wider card */
[data-part="boat-card"] { max-width: 420px !important; }

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
// Every letter is 7 rows of 5 dots. A row is one sign: 0-9 and a-v count to 31, 5 dots on or off.
const FONT = {};
'0ehhhhhe 14c4444e 2eh168gv 3v1261he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c Aehhvhhh Buhhuhhu Cehggghe Duhhhhhu Evgguggv Fvgguggg Gehgnhhe Hhhhvhhh Ie44444e Lggggggv Nhpljhhh Oehhhhhe Puhhuggg Ruhhukih Sfgge11u Tv444444 Uhhhhhhe Whhhllrh Yhha4444 -000e000 .00000cc !4444404'
  .split(' ').forEach(sign => { FONT[sign[0]] = [...sign.slice(1)].map(row => parseInt(row, 32)); });

// Text in square dots of "dot" pixels. align: 0 starts at x, 0.5 is around it, 1 ends there
function write(ctx, text, x, y, dot, color, align = 0) {
  const left = Math.round(x - (text.length * 6 - 1) * dot * align);
  ctx.fillStyle = color;
  ctx.beginPath();
  [...text].forEach((sign, i) => (FONT[sign] ?? []).forEach((row, down) => {
    for (let c = 0; c < 5; c++) if (row & (16 >> c)) ctx.rect(left + (i * 6 + c) * dot, y + down * dot, dot, dot);
  }));
  ctx.fill();
}

// 4.2 is "004.2", as in a score. Not known: dashes
const score = (value, signs, part) => value == null ? '-'.repeat(signs) : Math.abs(value).toFixed(part).padStart(signs, '0');

function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = '#000';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}

function points(ctx, x, y, label, text, color) {
  box(ctx, x, y, 108, 50, color);
  write(ctx, label, x + 10, y + 9, 1.5, color);
  write(ctx, text, x + 98, y + 23, 3, '#fff', 1);
}

const BOAT = ['..#..', '..#..', '.###.', '.###.', '#####', '#####', '#####', '.###.'];

// The boat from above, bow up, and an arrow that jumps between 16 directions
function windBox(ctx, x, y, dot, boat, blink) {
  const force = boat.tws == null ? '-' : String([1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].filter(kn => boat.tws >= kn).length);
  box(ctx, x, y, dot * 25, dot * 25 + 32, '#ffe14d');
  write(ctx, 'FORCE ' + force, x + dot * 12.5, y + 10, 2, '#ffe14d', 0.5);
  const cell = (cx, cy) => ctx.fillRect(x + (cx + 1) * dot, y + 30 + cy * dot, dot, dot);
  ctx.fillStyle = '#5dff6b';
  BOAT.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') cell(9 + i, 8 + j); }));
  if (boat.twa == null) return;
  const angle = Math.round(boat.twa / 22.5) * Math.PI / 8;
  ctx.fillStyle = blink ? '#fff' : '#3fe0ff';
  const dots = new Set();
  for (let r = 6; r <= 11; r += 0.5) {
    const half = r < 8.5 ? (r - 6) * 1.2 : 0.5; // the head, then the shaft
    for (let side = -half; side <= half; side += 0.5)
      dots.add(Math.round(11 + Math.sin(angle) * r + Math.cos(angle) * side) + ' ' + Math.round(11 - Math.cos(angle) * r + Math.sin(angle) * side));
  }
  dots.forEach(at => cell(...at.split(' ').map(Number)));
}

// Clouds of blocks stand on the horizon and drift round with time
const CLOUD = ['....####........', '..########..##..', '.##############.', '################', '.##############.'];
function clouds(ctx, width, height, camera, time) {
  const far = height / (2 * Math.tan(camera.fov * Math.PI / 360));
  for (let n = 0; n < 9; n++) {
    const off = ((n * 40 + time * 0.4 - camera.bearing) % 360 + 540) % 360 - 180;
    if (Math.abs(off) > 65) continue;
    const dot = 4 + n % 3;
    const x = Math.round(width / 2 + Math.tan(off * Math.PI / 180) * far);
    const mast = mv.parts?.boat;
    if (mast && x > mast.left - 40 && x < mast.left + mast.width + 40) continue; // not over your sail
    const y = Math.round(camera.horizon * height - dot * (6 + n % 2));
    CLOUD.forEach((row, j) => {
      ctx.fillStyle = j === 4 ? '#8fb8ff' : '#fff';
      [...row].forEach((c, i) => { if (c === '#') ctx.fillRect(x + (i - 8) * dot, y + j * dot, dot, dot); });
    });
  }
}

// The dark lines of an old screen: one of every four
const line = new OffscreenCanvas(1, 4);
const dark = line.getContext('2d');
dark.fillStyle = '#0006';
dark.fillRect(0, 0, 1, 1);

let best = 0;
mv.on('boat', boat => { best = Math.max(best, boat.sog ?? 0); });

mv.on('frame', ({ ctx, width, height, time, boat, camera, photo }) => {
  const phone = width <= 700 || height <= 500; // upright, or on its side
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = ctx.createPattern(line, 'repeat');
  ctx.fillRect(0, 0, width, height);
  if (camera && (photo || !phone)) clouds(ctx, width, height, camera, time);
  if (photo || !boat || height <= 500) return; // a phone on its side has no room
  const dot = phone ? 4 : 5, blink = time % 1 < 0.5;
  // mv.free finds a spot that no control covers, or null: then there is no room
  const wind = mv.free({ width: dot * 25, height: dot * 25 + 32, near: phone ? 'left' : 'bottom-left' });
  if (wind) windBox(ctx, wind.x, wind.y, dot, boat, blink);
  if (phone) return; // the bar has the numbers
  const left = mv.free({ width: 222, height: 50, near: 'top-left' });
  if (left) {
    points(ctx, left.x, left.y, 'SPEED', score(boat.sog, 5, 1), '#ff4d6d');
    points(ctx, left.x + 114, left.y, 'HI-SPEED', score(best, 5, 1), '#ff4d6d');
  }
  const right = mv.free({ width: 222, height: 50, near: 'top-right' });
  if (right) {
    points(ctx, right.x, right.y, 'WIND', score(boat.tws, 5, 1), '#3fe0ff');
    points(ctx, right.x + 114, right.y, 'GUST', score(mv.weather?.gustKnots, 5, 1), '#3fe0ff');
  }
  // One warning at a time, blinking under the boat
  const warning = boat.motor?.battery < 20 ? 'LOW BATTERY!' : boat.anchor?.depth ? 'ANCHOR DOWN' : Math.abs(boat.twa ?? 90) < 30 ? 'INTO THE WIND!' : '';
  const under = mv.free({ width: 260, height: 21, near: 'bottom' });
  if (warning && blink && under) write(ctx, warning, under.x + 130, Math.min(under.y, height * 0.72), 3, '#ffe14d', 0.5);
});

// At dusk and at night all of the above gets darker. mv.palette is what the person chose, or the sun
const SHADE = { dusk: '#00000050', night: '#1c0a008c' };
mv.on('frame', ({ ctx, width, height, photo }) => {
  if (photo || !SHADE[mv.palette]) return;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-atop'; // only where something is drawn
  ctx.fillStyle = SHADE[mv.palette];
  ctx.fillRect(0, 0, width, height);
});
`;
