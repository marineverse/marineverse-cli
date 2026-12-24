// Copied from marineverse-frontend/src/globe3d/mods/examples/scifi.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Sci-fi grid

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "twa", "tws", "fps"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "anchor", "motor", "battery", "land", "port", "waypoint", "fps"],
    "parts": {
      "camera-hint": {"hidden": true}
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "awa"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "anchor", "motor", "battery", "land", "port", "waypoint", "fps"],
    "parts": {
      "camera-hint": {"hidden": true}
    }
  }
}

=== style.css
/* A green screen */
:root {
  --globe-ui-surface: #00140cd9;
  --globe-ui-surface-strong: #00140c;
  --globe-ui-fg: #6dffb3;
  --globe-ui-muted: #3cc487;
  --globe-ui-border: #38ff9c66;
  --hud-accent: #38ff9c;
  --hud-accent-fg: #00140c;
  --hud-radius: 0px;
  --globe-ui-font: ui-monospace, Menlo, Consolas, monospace;
  --globe-ui-font-mono: var(--globe-ui-font); /* the numbers */
}
/* The brightness the person chose, or the sun: dusk, night, and sunlight on the screen */
:root[data-palette="dusk"] {
  --globe-ui-surface: #00100ae0;
  --globe-ui-surface-strong: #00100a;
  --globe-ui-fg: #4fc48a;
  --globe-ui-muted: #339a68;
  --globe-ui-border: #38ff9c44;
  --hud-accent: #35b875;
  --hud-accent-fg: #00140c;
}
:root[data-palette="night"] {
  --globe-ui-surface: #000805eb;
  --globe-ui-surface-strong: #000805;
  --globe-ui-fg: #2f8f60;
  --globe-ui-muted: #2a7d55;
  --globe-ui-border: #1f704a66;
  --hud-accent: #2a8a5a;
  --hud-accent-fg: #000805;
  --hud-port: #8a3a3a;
  --hud-stbd: #2f8f60;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #000a06;
  --globe-ui-surface-strong: #000a06;
  --globe-ui-fg: #c8ffe2;
  --globe-ui-muted: #7dffbf;
  --globe-ui-border: #7dffbf;
  --hud-accent: #38ff9c;
  --hud-accent-fg: #000a06;
}
[data-picture] { filter: grayscale(1) contrast(1.2) brightness(0.62) sepia(1) hue-rotate(85deg) saturate(3.2); }
[data-bar] strong { text-shadow: 0 0 8px var(--hud-accent); }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"] {
  border-radius: 0 !important;
}
[data-part="minimap"] { box-shadow: none !important; filter: invert(1) grayscale(1) sepia(1) hue-rotate(85deg) saturate(3) brightness(var(--globe-ui-dim, 1)); }
[data-palette="dusk"] [data-part="minimap"] { filter: invert(1) grayscale(1) sepia(1) hue-rotate(85deg) saturate(3) brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
/* At night the map is dark already */
[data-palette="night"] [data-part="minimap"] { filter: grayscale(1) sepia(1) hue-rotate(85deg) saturate(3) brightness(calc(0.7 * var(--globe-ui-dim, 1))); }
/* Without the little arrows "Down 25 m" fits */
[data-part="motor"] > svg:last-of-type, [data-part="anchor"] > svg:last-of-type, [data-part="sails"] > svg:last-of-type { display: none; }
/* The battery's line clear of the word above it */
[data-part="motor"] > span:last-child { bottom: 2px; }
/* These letters are wide: the boat card's gaps make room for the name */
[data-part="boat-card"] > button { padding: 6px 2px; }
[data-part="clock"] { padding-left: 5px; }
[data-part="clock"] > button, [data-part="menu"] { margin-left: 0; }
/* A phone: the helm says it in one line */
@media (max-width: 700px) {
  [data-part="helm"] > * > span > strong + span { display: none; }
  [data-part="helm"] > * { gap: 6px !important; padding: 6px !important; }
}
/* A tablet upright, a phone on its side: a shorter bar leaves the boat card its room */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-bar] [data-reading="tws"], [data-bar] [data-reading="fps"] { display: none !important; }
  [data-bar] { gap: 8px !important; }
}

=== script.js
// A grid that runs toward you over the sea, and signs that fall from the sky
const signs = 'アイウエオカキクケコ0123456789NESW';
// [lines, signs] for the brightness of the view
const colors = { day: ['#38ff9c', '#c8ffe2'], bright: ['#7dffbf', '#ffffff'], dusk: ['#2cc479', '#8fc9ab'], night: ['#1a6b43', '#2f7a55'] };
const columns = [];
let run = 0;

mv.on('frame', ({ ctx, width, height, dt, boat, camera }) => {
  if (!camera) return;
  const horizon = Math.max(0, camera.horizon * height);
  run = (run + dt * (0.15 + (boat?.stw ?? 0) * 0.08)) % 1;
  const [lines, letters] = colors[mv.palette];
  ctx.strokeStyle = lines;
  ctx.lineWidth = 1;
  // Lines across, closer together toward the horizon
  for (let row = 0; row < 14; row += 1) {
    const near = ((row + run) / 14) ** 2.4;
    ctx.globalAlpha = near * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, horizon + near * (height - horizon));
    ctx.lineTo(width, horizon + near * (height - horizon));
    ctx.stroke();
  }
  // Lines to the horizon, turning with the camera
  const turn = (camera.bearing % 3) / 3;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  for (let line = -16; line <= 16; line += 1) {
    ctx.moveTo(width / 2 + (line - turn) * 26, horizon);
    ctx.lineTo(width / 2 + (line - turn) * 190, height);
  }
  ctx.stroke();
  // Falling signs in the sky. A phone's sky is full of buttons already
  if (width <= 700 || height <= 500) return;
  ctx.font = '14px monospace';
  ctx.fillStyle = letters;
  for (let at = 0; at < width / 26; at += 1) {
    columns[at] ??= { y: Math.random() * horizon, speed: 20 + Math.random() * 50 };
    const column = columns[at];
    column.y = (column.y + column.speed * dt) % (horizon + 80);
    for (let tail = 0; tail < 6; tail += 1) {
      const y = column.y - tail * 16;
      if (y < 0 || y > horizon) continue;
      ctx.globalAlpha = (1 - tail / 6) * 0.55;
      ctx.fillText(signs[(at * 7 + Math.floor(y / 16)) % signs.length], at * 26 + 6, y);
    }
  }
});
`;
