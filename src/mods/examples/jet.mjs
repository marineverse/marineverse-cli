// Copied from marineverse-frontend/src/globe3d/mods/examples/jet.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Jet HUD

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "tws", "twa"],
    "details": ["hdg", "sog", "stw", "cog", "tws", "twa", "twd", "sails", "motor", "anchor"],
    "parts": {
      "boat-card": { "hidden": true },
      "clock": { "hidden": true },
      "races": { "hidden": true },
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true },
      "instruments": { "hidden": true },
      "helm": { "hidden": true },
      "joystick": { "hidden": true },
      "minimap": { "hidden": true }
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "tws"],
    "details": ["hdg", "sog", "stw", "cog", "tws", "twa", "twd", "sails", "motor", "anchor"],
    "parts": {
      "boat-card": { "hidden": true },
      "clock": { "hidden": true },
      "races": { "hidden": true },
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true },
      "helm": { "hidden": true },
      "minimap": { "hidden": true }
    }
  }
}

=== style.css
/* Green light on dark glass */
:root {
  --globe-ui-surface: #00140ad0;
  --globe-ui-surface-strong: #00140af2;
  --globe-ui-fg: #6dff9c;
  --globe-ui-muted: #58dd88;
  --globe-ui-border: #6dff9c99;
  --hud-accent: #6dff9c;
  --hud-accent-fg: #00140a;
  --hud-radius: 0px;
  --globe-ui-font: ui-monospace, Menlo, Consolas, monospace;
  --globe-ui-font-mono: var(--globe-ui-font); /* the numbers */
}
/* The brightness the person chose, or the sun: dusk, night, and sunlight on the screen */
:root[data-palette="dusk"] {
  --globe-ui-surface: #00100ae0;
  --globe-ui-surface-strong: #00100af2;
  --globe-ui-fg: #4fc478;
  --globe-ui-muted: #3f9f62;
  --globe-ui-border: #4fc47877;
  --hud-accent: #4fc478;
  --hud-accent-fg: #00140a;
}
:root[data-palette="night"] {
  --globe-ui-surface: #000805e6;
  --globe-ui-surface-strong: #000805f2;
  --globe-ui-fg: #2c8a4c;
  --globe-ui-muted: #236d3d;
  --globe-ui-border: #2c8a4c77;
  --hud-accent: #2c8a4c;
  --hud-accent-fg: #000805;
  --hud-port: #8a3a3a;
  --hud-stbd: #2c8a4c;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #000a05;
  --globe-ui-surface-strong: #000a05;
  --globe-ui-fg: #b4ffcc;
  --globe-ui-muted: #8affb0;
  --globe-ui-border: #b4ffcc;
  --hud-accent: #8affb0;
  --hud-accent-fg: #000a05;
}
[data-picture] { filter: brightness(0.8) saturate(0.85); }
[data-palette="night"] [data-picture] { filter: saturate(0.85); }
[data-part="camera"] > button, [data-part="fullscreen"] { border-radius: 0 !important; }
/* Without the little arrows "Down 25 m" fits */
[data-part="motor"] > svg:last-of-type, [data-part="anchor"] > svg:last-of-type, [data-part="sails"] > svg:last-of-type { display: none; }
/* The battery's line clear of the word above it */
[data-part="motor"] > span:last-child { bottom: 2px; }

=== keys.json
{
  "1": "open sails",
  "2": "open motor",
  "3": "open anchor"
}

=== script.js
// Fighter jet head-up display: heading tape, two speed tapes, wind arrow.
// [light, the dark around it] for the brightness of the view
const colors = {
  day: ['#6dff9c', 'rgba(0, 20, 10, 0.6)'], bright: ['#b4ffcc', 'rgba(0, 10, 5, 0.9)'],
  dusk: ['#4fc478', 'rgba(0, 16, 10, 0.6)'], night: ['#2c8a4c', 'rgba(0, 8, 5, 0.7)'],
};
let [GREEN, DARK] = colors.day;
const FONT = 'ui-monospace, Menlo, Consolas, monospace';
const known = v => typeof v === 'number' && isFinite(v);

// Every line and letter gets a dark edge, to stay readable on a bright sky.
function ink(ctx) {
  ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = GREEN; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, align = 'center') {
  ctx.font = '600 ' + size + 'px ' + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = DARK; ctx.lineWidth = 4; ctx.strokeText(s, x, y);
  ctx.fillStyle = GREEN; ctx.fillText(s, x, y);
}
function box(ctx) {
  ctx.fillStyle = DARK; ctx.fill();
  ink(ctx);
}
// 1 on the tape, down to 0 at its ends.
const fade = room => Math.max(0, Math.min(1, room / 30));

// Top: a ladder of headings, 5 px a degree. Rungs with hooked ends every 10.
function headingTape(ctx, cx, y, half, hdg) {
  const step = 5;
  if (known(hdg)) {
    for (let d = Math.ceil((hdg - half / step) / 5) * 5; d <= hdg + half / step; d += 5) {
      const x = cx + (d - hdg) * step;
      const deg = ((d % 360) + 360) % 360;
      ctx.globalAlpha = fade(half - Math.abs(x - cx));
      ctx.beginPath();
      if (deg % 10 === 0) {
        ctx.moveTo(x - 7, y + 24); ctx.lineTo(x, y + 24); ctx.lineTo(x, y + 38); ctx.lineTo(x + 7, y + 38);
      } else {
        ctx.moveTo(x, y + 31); ctx.lineTo(x, y + 38);
      }
      ink(ctx);
      const name = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg];
      if (deg % 10 === 0) text(ctx, name || String(deg / 10).padStart(2, '0'), x, y + 11, name ? 18 : 14);
    }
    ctx.globalAlpha = 1;
  }
  // The pointer and the exact heading.
  ctx.beginPath();
  ctx.moveTo(cx - 34, y + 53); ctx.lineTo(cx - 8, y + 53); ctx.lineTo(cx, y + 44); ctx.lineTo(cx + 8, y + 53);
  ctx.lineTo(cx + 34, y + 53); ctx.lineTo(cx + 34, y + 80); ctx.lineTo(cx - 34, y + 80);
  ctx.closePath();
  box(ctx);
  text(ctx, known(hdg) ? String(Math.round(hdg + 360) % 360).padStart(3, '0') + '\\u00b0' : '---', cx + 3, y + 68, 19);
}

// Sides: a tape that slides past a box with the value. side -1 is left, 1 is right.
function speedTape(ctx, x, cy, half, value, label, side) {
  const step = 26;
  ctx.beginPath();
  ctx.moveTo(x + side * 14, cy - half); ctx.lineTo(x, cy - half);
  ctx.lineTo(x, cy + half); ctx.lineTo(x + side * 14, cy + half);
  ink(ctx);
  if (known(value)) {
    for (let n = Math.max(0, Math.ceil((value - half / step) * 2)); n / 2 <= value + half / step; n++) {
      const y = cy - (n / 2 - value) * step;
      const whole = n % 2 === 0;
      ctx.globalAlpha = fade(half - Math.abs(y - cy)) * fade((Math.abs(y - cy) - 14) * 3);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + side * (whole ? 12 : 6), y);
      ink(ctx);
      if (n % 4 === 0 && Math.abs(y - cy) > 24) text(ctx, String(n / 2), x + side * 19, y, 14, side < 0 ? 'right' : 'left');
    }
    ctx.globalAlpha = 1;
  }
  // The box, with its point on the line.
  ctx.beginPath();
  ctx.moveTo(x, cy);
  ctx.lineTo(x + side * 9, cy - 15); ctx.lineTo(x + side * 74, cy - 15);
  ctx.lineTo(x + side * 74, cy + 15); ctx.lineTo(x + side * 9, cy + 15);
  ctx.closePath();
  box(ctx);
  text(ctx, known(value) ? value.toFixed(1) : '--.-', x + side * 41, cy + 1, 21);
  text(ctx, label, x + side * 36, cy - half - 14, 14);
  text(ctx, 'KT', x + side * 36, cy + half + 14, 13);
}

// Middle: an open ring, bow up. The arrow sits on the ring and flies with the wind.
function windArrow(ctx, cx, cy, r, twa, label) {
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  for (let a = 0; a < 360; a += 30) {
    const t = a * Math.PI / 180, len = a % 90 === 0 ? 12 : 6;
    ctx.moveTo(cx + Math.sin(t) * r, cy - Math.cos(t) * r);
    ctx.lineTo(cx + Math.sin(t) * (r + len), cy - Math.cos(t) * (r + len));
  }
  ink(ctx);
  ctx.globalAlpha = 1;
  if (!known(twa)) return;
  const t = twa * Math.PI / 180;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t);
  ctx.beginPath();
  ctx.moveTo(0, -r - 42); ctx.lineTo(0, -r - 16);
  ctx.moveTo(-10, -r - 16); ctx.lineTo(0, -r + 3); ctx.lineTo(10, -r - 16); ctx.closePath();
  box(ctx);
  ctx.restore();
  if (!label) return;
  const degrees = Math.abs(Math.round(twa));
  text(ctx, degrees + '\\u00b0' + (degrees % 180 === 0 ? '' : twa < 0 ? ' PORT' : ' STBD'), cx + Math.sin(t) * (r + 78), cy - Math.cos(t) * (r + 56), 14);
}

// Is this box clear of every button?
const clear = (left, top, width, height) => !Object.entries(mv.parts).some(([id, part]) => id !== 'boat'
  && left < part.left + part.width && left + width > part.left && top < part.top + part.height && top + height > part.top);

mv.on('frame', ({ ctx, width, height, boat }) => {
  if (!boat) return;
  [GREEN, DARK] = colors[mv.palette];
  const cx = width / 2, cy = height / 2;
  if (width <= 700 || height <= 500) {
    // A phone: the bar has the numbers, only the wind is drawn, where the buttons leave room for it
    const r = Math.min(88, height * 0.19), out = r + 44;
    if (clear(cx - out, cy + 12 - out, out * 2, out + r + 12)) windArrow(ctx, cx, cy + 12, r, boat.twa, false);
    return;
  }
  const half = Math.min(170, height * 0.26);
  const side = Math.min(330, width * 0.32);
  headingTape(ctx, cx, 14, Math.min(230, width * 0.22), boat.hdg);
  speedTape(ctx, cx - side, cy, half, boat.sog, 'SPEED', -1);
  speedTape(ctx, cx + side, cy, half, boat.tws, 'TRUE WIND', 1);
  windArrow(ctx, cx, cy + 20, Math.min(130, height * 0.21), boat.twa, true);
});
`;
