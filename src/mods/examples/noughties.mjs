// Copied from marineverse-frontend/src/globe3d/mods/examples/noughties.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Console 2000s

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "stw", "land"],
    "parts": { "camera-hint": { "hidden": true } }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true } }
  }
}

=== style.css
:root {
  --globe-ui-surface: #1b222bee;
  --globe-ui-surface-strong: #1b222b;
  --globe-ui-fg: #f2f8ff;
  --globe-ui-muted: #c6d6e4;
  --globe-ui-border: #aebdcb88;
  --hud-accent: #ff8a1f;
  --hud-accent-fg: #1b0d00;
  --hud-radius: 22px;
  --globe-ui-font: "Trebuchet MS", "Lucida Grande", "Segoe UI", sans-serif;
  --hud-port: #ff7a6b;
  --mod-glass: linear-gradient(#66778aee, #3a4653ee 26px, #161c24f4 26px, #27313cf4);
  --mod-stick: radial-gradient(#24506ecc, #0a1118ee);
  --mod-rim: #b9c6d2;
  --mod-gloss: #fff9;
  --mod-glow: #49b8ff;
  /* A metal rim, for the opened panels too */
  --hud-shadow: 0 0 0 2px var(--mod-rim), 0 0 0 3px #0a0e13, 0 4px 12px #000a;
}
/* Night: the lamps of the dials in amber */
:root[data-palette="night"] {
  --globe-ui-surface: #0d0a08f2; --globe-ui-surface-strong: #0d0a08; --globe-ui-fg: #cc9460; --globe-ui-muted: #a06e44; --globe-ui-border: #4a352288;
  --hud-accent: #b8601a; --hud-port: #c8553f; --hud-stbd: #64803c; --mod-rim: #4d3a29; --mod-gloss: #ffffff14; --mod-glow: #7a3a10;
  --mod-glass: linear-gradient(#241b14f4, #18120df4 26px, #0a0806fa 26px, #120d0afa); --mod-stick: radial-gradient(#2a180cee, #0a0806f2);
}
:root[data-palette="dusk"] {
  --globe-ui-fg: #d4dde5; --globe-ui-muted: #a3b4c3; --hud-accent: #d87a22; --mod-rim: #76838f; --mod-gloss: #ffffff40; --mod-glow: #2f7cad;
  --mod-glass: linear-gradient(#3e4a57f0, #252e38f0 26px, #10151bf6 26px, #1b222bf6); --mod-stick: radial-gradient(#183850dd, #080d13f0);
}
:root[data-palette="bright"] { --globe-ui-surface: #0a0f15; --globe-ui-surface-strong: #0a0f15; --globe-ui-fg: #fff; --globe-ui-muted: #fff; --mod-rim: #fff; --mod-glow: #0000; --mod-glass: linear-gradient(#2a3642, #18212b 26px, #05080c 26px, #0a0f15); }
[data-picture] { filter: saturate(1.3) contrast(1.12) brightness(1.05); }
[data-palette="night"] [data-picture] { filter: saturate(1.2); }
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * { font-family: var(--globe-ui-font) !important; }
/* Dark glass: light on the upper half and a hard edge in the middle */
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="minimap"],
[data-part="motor"], [data-part="anchor"], [data-part="sails"] {
  background: var(--mod-glass) !important;
  border: 0 !important;
  border-radius: 22px !important;
  box-shadow: var(--hud-shadow), inset 0 1px 0 var(--mod-gloss) !important;
}
[data-part][aria-expanded="true"] { box-shadow: 0 0 0 2px var(--hud-accent), 0 0 0 3px #0a0e13, 0 0 14px var(--hud-accent) !important; }
[data-bar] strong { font-style: italic; text-shadow: 0 0 8px var(--mod-glow); }
[data-bar] span, [data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 11px !important; }
/* The joystick as a dial */
[data-part="joystick"] > * { background: var(--mod-stick) !important; border: 5px solid var(--mod-rim) !important; box-shadow: 0 0 0 1px #0a0e13, 0 4px 12px #000a; }
/* The open map as a radar in a metal frame, with a beam that goes round over it */
[data-part="minimap"][data-state="expanded"] { box-shadow: 0 0 0 5px var(--mod-rim), 0 0 0 6px #0a0e13, 0 4px 12px #000a !important; }
[data-part="minimap"][data-state="expanded"] > :first-child * { background: var(--globe-ui-surface-strong) !important; color: var(--globe-ui-fg) !important; border-radius: 10px !important; }
[data-part="minimap"][data-state="expanded"]::after {
  content: ""; position: absolute; left: 50%; top: 50%; width: 360px; height: 360px; margin: -180px; z-index: 9; pointer-events: none;
  background: conic-gradient(#0000 75%, var(--mod-glow));
  opacity: 0.4;
  animation: beam 4s linear infinite;
}
[data-palette="dusk"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"][data-state="expanded"] > :last-child { filter: sepia(0.6) brightness(calc(0.7 * var(--globe-ui-dim, 1))); }
/* On phones only who has the helm */
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
/* The battery line stays clear of the words over it */
[data-part="motor"] > span:last-child { bottom: 3px !important; }
@keyframes beam { to { transform: rotate(360deg); } }

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
const RAD = Math.PI / 180;
const START = 135 * RAD, SWEEP = 270 * RAD; // a dial opens at the bottom
const FONT = '"Trebuchet MS", "Lucida Grande", sans-serif';

function text(ctx, words, x, y, size, color) {
  ctx.font = 'italic bold ' + size + 'px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
}

// What never moves is painted once, then copied on every frame
const faces = {};
function face(r, max, step, red) {
  const key = [r, max, red].join();
  if (faces[key]) return faces[key];
  const size = r * 2 + 24;
  const canvas = new OffscreenCanvas(size * 2, size * 2); // twice as sharp
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  const disc = (radius, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, radius, 0, 7); ctx.fill(); };
  // Brushed metal: light and dark take turns
  const metal = ctx.createConicGradient(0.6, 0, 0);
  for (let i = 0; i <= 8; i++) metal.addColorStop(i / 8, i % 2 ? '#5b6874' : '#e9f0f6');
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 10;
  disc(r, metal);
  ctx.shadowBlur = 0;
  const dark = ctx.createRadialGradient(0, r * 0.3, 0, 0, 0, r);
  dark.addColorStop(0, '#24506e');
  dark.addColorStop(0.8, '#0a1118');
  disc(r - 6, dark);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ff3b2f';
  ctx.beginPath();
  ctx.arc(0, 0, r - 12, START + SWEEP * red / max, START + SWEEP);
  ctx.stroke();
  for (let v = 0; step && v <= max; v += step / 2) {
    const a = START + SWEEP * v / max, long = v % step === 0, inner = r - (long ? 20 : 15);
    ctx.strokeStyle = v >= red ? '#ff7a6b' : '#dff3ff';
    ctx.lineWidth = long ? 2.5 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 10), Math.sin(a) * (r - 10));
    ctx.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.stroke();
    // A small dial has no room for its first and last number
    if (long && (r > 70 || v && v < max)) text(ctx, v, Math.cos(a) * (r - 30), Math.sin(a) * (r - 30) + 4, r > 70 ? 13 : 11, '#dff3ff');
  }
  return faces[key] = canvas;
}

// Light on the glass
function gloss(ctx, r) {
  ctx.fillStyle = '#ffffff1c';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.42, r * 0.74, r * 0.46, 0, 0, 7);
  ctx.fill();
}

// A wide faint line under a thin bright one
function glow(ctx, color) {
  ctx.strokeStyle = color + '44'; ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
}

function dial(ctx, x, y, r, value, max, step, red, name, middle) {
  const size = r * 2 + 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.drawImage(face(r, max, step, red), -size / 2, -size / 2, size, size);
  const end = START + SWEEP * Math.min(value ?? 0, max) / max;
  ctx.beginPath();
  ctx.arc(0, 0, r - 8, START, end);
  glow(ctx, '#8fdcff');
  ctx.beginPath();
  ctx.moveTo(Math.cos(end) * r * 0.3, Math.sin(end) * r * 0.3);
  ctx.lineTo(Math.cos(end) * (r - 16), Math.sin(end) * (r - 16));
  glow(ctx, '#ffa640');
  text(ctx, middle, 0, r * 0.1, r * 0.34, '#fff');
  text(ctx, value == null ? '--' : value.toFixed(1), 0, r * 0.62, r * 0.28, '#fff');
  text(ctx, name, 0, r * 0.84, 12, '#9fd6ff');
  gloss(ctx, r);
  ctx.restore();
}

// Where the wind comes from, seen from the boat: bow up
function windDial(ctx, x, y, r, twa) {
  const size = r * 2 + 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.drawImage(face(r, 1, 0, 1), -size / 2, -size / 2, size, size);
  ctx.strokeStyle = '#dff3ff'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.5, 0, r * 0.25, r * 0.42);
  ctx.lineTo(-r * 0.25, r * 0.42);
  ctx.quadraticCurveTo(-r * 0.5, 0, 0, -r * 0.48);
  ctx.stroke();
  text(ctx, twa == null ? '--' : Math.abs(twa).toFixed(0) + '°', 0, r * 0.18, r * 0.24, '#fff');
  gloss(ctx, r);
  if (twa != null) {
    ctx.rotate(twa * RAD);
    ctx.fillStyle = twa < 0 ? '#ff5a4d' : '#4dff88'; // port red, starboard green
    ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.17, -r + 10); ctx.lineTo(-r * 0.17, -r + 10); ctx.fill();
  }
  ctx.restore();
}

mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (photo || !boat) return;
  // Like a gear: Anchor, Motor, Sails, Neutral
  const gear = boat.anchor?.depth ? 'A' : boat.motor?.on ? 'M' : boat.sails?.main || boat.sails?.jib ? 'S' : 'N';
  // Three dials where no control is, or else only the speed. A phone on its side has no room
  const all = width > 700 && height > 500 && mv.free({ width: 440, height: 206, near: 'bottom' });
  if (all) {
    const x = all.x + 220, y = all.y + 103;
    dial(ctx, x - 152, y + 32, 66, boat.tws, 50, 10, 30, 'WIND', '');
    windDial(ctx, x + 152, y + 32, 66, boat.twa);
    dial(ctx, x, y, 98, boat.sog, 12, 2, 10, 'KNOTS', gear);
    return;
  }
  const one = height > 500 && mv.free({ width: 112, height: 112, near: 'left' });
  if (one) dial(ctx, one.x + 56, one.y + 56, 54, boat.sog, 12, 2, 10, 'KNOTS', gear);
});

// At dusk and at night all of the above gets darker. mv.palette is what the person chose, or the sun
const SHADE = { dusk: '#0508104d', night: '#1c0a00a0' };
mv.on('frame', ({ ctx, width, height, photo }) => {
  if (photo || !SHADE[mv.palette]) return;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-atop'; // only where something is drawn
  ctx.fillStyle = SHADE[mv.palette];
  ctx.fillRect(0, 0, width, height);
});
`;
