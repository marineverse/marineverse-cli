// Copied from marineverse-frontend/src/globe3d/mods/examples/commander.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Blue commander

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "tws", "awa"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "sails", "anchor", "motor", "battery", "land", "port", "waypoint", "fps"],
    "parts": {
      "camera-hint": { "hidden": true },
      "minimap": { "move": [0, -24] },
      "joystick": { "move": [0, -24] },
      "motor": { "move": [0, -24] },
      "anchor": { "move": [0, -24] },
      "sails": { "move": [0, -24] }
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "awa"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "sails", "anchor", "motor", "battery", "land", "port", "waypoint", "fps"],
    "parts": { "camera-hint": { "hidden": true } }
  }
}

=== style.css
/* The colours of an old text screen: blue, cyan, white, and yellow for what is chosen */
:root {
  --globe-ui-surface: #0000a8eb;
  --globe-ui-surface-strong: #0000a8;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #55ffff;
  --globe-ui-border: #55ffff;
  --hud-accent: #ffff55;
  --hud-accent-fg: #000000;
  --hud-port: #ff7b7b;
  --hud-stbd: #55ff55;
  --hud-radius: 0px;
  --globe-ui-font: ui-monospace, Menlo, Consolas, "Courier New", monospace;
  --globe-ui-font-mono: var(--globe-ui-font); /* the numbers */
}
/* The brightness the person chose, or the sun: dusk, night, and sunlight on the screen */
:root[data-palette="dusk"] {
  --globe-ui-surface: #00007ceb;
  --globe-ui-surface-strong: #00007c;
  --globe-ui-fg: #d0d0d0;
  --globe-ui-muted: #3cc0c0;
  --globe-ui-border: #3cc0c0;
  --hud-accent: #d0d040;
  --hud-accent-fg: #000000;
}
:root[data-palette="night"] {
  --globe-ui-surface: #000038f0;
  --globe-ui-surface-strong: #000038;
  --globe-ui-fg: #8f98a8;
  --globe-ui-muted: #007c7c;
  --globe-ui-border: #006060;
  --hud-accent: #8f8f20;
  --hud-accent-fg: #000000;
  --hud-port: #a04848;
  --hud-stbd: #2f8f2f;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #000078;
  --globe-ui-surface-strong: #000078;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #a8ffff;
  --globe-ui-border: #a8ffff;
  --hud-accent: #ffff55;
  --hud-accent-fg: #000000;
}
[data-picture] { filter: contrast(1.1) saturate(1.5) brightness(1.15); }
[data-palette="night"] [data-picture] { filter: saturate(1.3); }

/* Every box has a double line around it */
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"],
[data-part="instruments"] > *, [data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"],
[data-part="joystick"] > div, [data-part="minimap"] {
  border: 4px double var(--globe-ui-border) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { padding: 0 9px; }
/* What is open is yellow */
[data-part][aria-expanded="true"], [data-part="instruments"] > [data-open] { border-color: var(--hud-accent) !important; }
[data-part][aria-expanded="true"] { color: var(--hud-accent); }
/* A square stick */
[data-part="joystick"] > div { background: var(--globe-ui-surface) !important; }
[data-part="joystick"] > div > div:last-child { border-radius: 0; background: var(--globe-ui-muted); }
/* The open map, in the same blue */
[data-part="minimap"][data-state="expanded"] {
  border-color: #484848 !important;
  filter: invert(1) grayscale(1) contrast(0.75) sepia(1) hue-rotate(190deg) saturate(7) brightness(var(--globe-ui-dim, 1));
}
[data-palette="dusk"] [data-part="minimap"][data-state="expanded"] {
  filter: invert(1) grayscale(1) contrast(0.75) sepia(1) hue-rotate(190deg) saturate(7) brightness(calc(0.75 * var(--globe-ui-dim, 1)));
}
/* At night the map is dark already */
[data-palette="night"] [data-part="minimap"][data-state="expanded"] {
  border-color: #585858 !important;
  filter: grayscale(1) sepia(1) hue-rotate(190deg) saturate(5) brightness(calc(0.6 * var(--globe-ui-dim, 1)));
}
/* Without the little arrows "Down 25 m" fits */
[data-part="motor"] > svg:last-of-type, [data-part="anchor"] > svg:last-of-type, [data-part="sails"] > svg:last-of-type { display: none; }
/* The battery's line clear of the word above it */
[data-part="motor"] > span:last-child { bottom: 1px; left: 9px; right: 9px; }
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
  [data-bar] [data-reading="tws"] { display: none !important; }
  [data-bar] { gap: 6px !important; padding: 6px 8px !important; }
}

=== keys.json
{
  "1": "camera follow",
  "2": "camera first-person",
  "3": "camera orbit",
  "4": "open sails",
  "5": "open motor",
  "6": "open anchor",
  "7": "open instruments",
  "8": "toggle minimap",
  "9": "fullscreen"
}

=== script.js
// An old text screen: lines over the picture, a list of the boats nearby, and the keys at the bottom
const FONT = '14px ui-monospace, Menlo, Consolas, "Courier New", monospace';

// For the brightness of the view: lines and names, ground, what is chosen, numbers, keys
const palettes = {
  day: { cyan: '#55ffff', ground: 'rgba(0, 0, 168, 0.92)', yellow: '#ffff55', white: '#ffffff', grey: '#a8a8a8', off: '#808080' },
  bright: { cyan: '#a8ffff', ground: '#000078', yellow: '#ffff55', white: '#ffffff', grey: '#d8d8d8', off: '#909090' },
  dusk: { cyan: '#3cc0c0', ground: 'rgba(0, 0, 124, 0.92)', yellow: '#d0d040', white: '#d0d0d0', grey: '#808080', off: '#606060' },
  night: { cyan: '#007c7c', ground: 'rgba(0, 0, 56, 0.94)', yellow: '#8f8f20', white: '#8f98a8', grey: '#60606a', off: '#34343a' },
};

// What keys.json does, with a short name. mode: the camera it chooses. crew: only for those who sail the boat
const keys = [
  { name: 'Follow', mode: 'follow' },
  { name: 'Deck', mode: 'first-person' },
  { name: 'Orbit', mode: 'orbit' },
  { name: 'Sails', crew: true },
  { name: 'Motor', crew: true },
  { name: 'Anchor', crew: true },
  { name: 'Data' },
  { name: 'Map' },
  { name: 'Full' },
];

function drawKeys(ctx, width, height, camera, { white, grey, off, yellow }) {
  const top = height - 24;
  const each = width / keys.length;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, top, width, 24);
  keys.forEach(({ name, mode, crew }, i) => {
    const x = i * each;
    ctx.fillStyle = white;
    ctx.fillText(i + 1, x + 6, top + 17);
    ctx.fillStyle = grey;
    ctx.fillRect(x + 18, top + 2, each - 22, 20);
    // The crew has the joystick
    ctx.fillStyle = !crew || mv.parts.joystick ? '#000000' : off;
    if (mode && camera && camera.mode === mode) {
      // The camera in use
      ctx.fillRect(x + 18, top + 2, each - 22, 20);
      ctx.fillStyle = yellow;
    }
    ctx.fillText(name, x + 24, top + 17);
  });
}

// The boats nearby with their bearing and distance, the nearest first
function nearest(boat) {
  const rad = Math.PI / 180;
  return mv.nearby.map(({ name, lat, lng }) => {
    const north = (lat - boat.lat) * 60; // a minute of latitude is a nautical mile
    const east = ((lng - boat.lng + 540) % 360 - 180) * 60 * Math.cos(boat.lat * rad);
    return { name, nm: Math.hypot(north, east), bearing: (Math.atan2(east, north) / rad + 360) % 360 };
  }).sort((a, b) => a.nm - b.nm);
}

function drawList(ctx, boats, { cyan, ground, yellow }) {
  const width = 300;
  const row = 19;
  const rows = Math.min(8, boats.length);
  const size = { width, height: (rows + 1) * row + 24, near: 'left' };
  const spot = mv.free(size);
  if (!spot || spot.x > 40) return;
  const { x, y } = spot;
  ctx.fillStyle = ground;
  ctx.fillRect(x, y, width, size.height);
  // The double frame, and the lines between the columns
  ctx.strokeStyle = cyan;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, size.height - 1);
  ctx.strokeRect(x + 3.5, y + 3.5, width - 7, size.height - 7);
  ctx.beginPath();
  for (const column of [178, 230]) { ctx.moveTo(x + column + 0.5, y + 4); ctx.lineTo(x + column + 0.5, y + size.height - 4); }
  ctx.stroke();
  const write = (name, bearing, nm, at) => {
    const line = y + 12 + at * row + 14;
    ctx.textAlign = 'left';
    ctx.fillText(name.length > 18 ? name.slice(0, 17) + '~' : name, x + 14, line);
    ctx.textAlign = 'right';
    ctx.fillText(bearing, x + 222, line);
    ctx.fillText(nm, x + 286, line);
  };
  ctx.fillStyle = yellow;
  write('Name', 'Brg', 'nm', 0);
  boats.slice(0, rows).forEach(({ name, bearing, nm }, i) => {
    // The nearest is the chosen line: black on cyan
    if (i === 0) { ctx.fillStyle = cyan; ctx.fillRect(x + 8, y + 12 + row, width - 16, row); }
    ctx.fillStyle = i === 0 ? '#000000' : cyan;
    write(name, String(Math.round(bearing) % 360).padStart(3, '0'), nm.toFixed(nm < 10 ? 2 : 0), i + 1);
  });
  ctx.textAlign = 'left';
}

mv.on('frame', ({ ctx, width, height, boat, camera, photo }) => {
  // The lines of an old screen
  ctx.fillStyle = 'rgba(0, 0, 40, 0.16)';
  for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1);
  if (photo || width <= 700 || height <= 500) return; // no room on a phone
  ctx.font = FONT;
  const colors = palettes[mv.palette];
  drawKeys(ctx, width, height, camera, colors);
  if (width >= 1100 && boat && boat.lat !== null && mv.nearby.length) drawList(ctx, nearest(boat), colors);
});
`;
