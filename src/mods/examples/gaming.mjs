// Copied from marineverse-frontend/src/globe3d/mods/examples/gaming.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Gaming

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "twa", "tws", "fps"],
    "parts": {
      "camera-hint": { "hidden": true }
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "awa"],
    "parts": {
      "clock": { "maxWidth": 700 }
    }
  }
}

=== style.css
/* Slanted plates and neon edges */
:root {
  --globe-ui-surface: #0b0f1ee6;
  --globe-ui-surface-strong: #0b0f1e;
  --globe-ui-fg: #f2f6ff;
  --globe-ui-muted: #a9b7ea;
  --globe-ui-border: #7c5cff80;
  --hud-accent: #ff3d81;
  --hud-radius: 4px;
  --mod-neon: #4df3ff;
  --mod-edge: #7c5cff;
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-fg: #cdd3e6;
  --globe-ui-muted: #8c98c4;
  --globe-ui-border: #5e48b880;
  --hud-accent: #c43367;
  --mod-neon: #3cb9c2;
  --mod-edge: #5e48b8;
}
:root[data-palette='night'] {
  --globe-ui-surface: #06060ced;
  --globe-ui-surface-strong: #06060c;
  --globe-ui-fg: #b9607c;
  --globe-ui-muted: #8c4c68;
  --globe-ui-border: #3a2c7080;
  --hud-accent: #8f2a50;
  --mod-neon: #357f86;
  --mod-edge: #3a2c70;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #04060d;
  --globe-ui-surface-strong: #04060d;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #dfe5ff;
  --globe-ui-border: #b8a6ff;
  --hud-accent: #ff5a95;
}
[data-part='instruments'] > *, [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='helm'] > :last-child {
  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
  border-inline-start: 3px solid var(--hud-accent) !important;
}
[data-part='boat-card'] {
  border-radius: 4px !important;
  border-inline-start: 3px solid var(--hud-accent) !important;
}
[data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'] {
  border-radius: 4px !important;
}
[data-bar] strong {
  font-style: italic;
  font-weight: 900;
}
[data-reading='sog'] strong {
  color: var(--mod-neon);
  text-shadow: 0 0 12px color-mix(in srgb, var(--mod-neon) 60%, transparent);
}
[data-part='minimap'][data-state='expanded'] {
  border: 2px solid var(--mod-edge);
  box-shadow: 0 0 18px var(--mod-edge) !important;
}
/* The pink edge takes room: all of "Down 5 m" still fits */
[data-screen='phone'] :is([data-part='motor'], [data-part='anchor'], [data-part='sails']) {
  padding-inline: 9px 7px;
}

/* Small letters a little bigger, and the camera button as wide as a finger */
[data-bar] span, [data-part='boat-card'] span, [data-part='clock'] small, [data-part='helm'] button > span > span {
  font-size: 12px;
}
[data-part='camera'] button {
  min-width: 44px !important;
}
/* The boat card a little wider, for the whole name and place */
@media (min-width: 1001px) {
  [data-part='boat-card'] { max-width: 400px; }
}
/* The small map without the numbers that lie over it */
[data-part='minimap'][data-state='expanded'] :is([class*='raticule'], .leaflet-ruler, .leaflet-control-scale, .leaflet-control-container + div) {
  display: none !important;
}
/* A tablet held upright or a phone on its side: little room at the top */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-bar] [data-reading='fps'] { display: none; }
  [data-part='photo'] { display: none; }
}
/* Phones: the helm above the map's button, so it can be wider */
@media (max-width: 700px) {
  [data-part='helm'] > :last-child { max-width: 100%; margin-bottom: 14px; gap: 7px; padding-inline: 10px; }
}
[data-screen='phone'] [data-part='motor'] {
  padding-bottom: 6px;
}
[data-palette='night'] [data-part='joystick'] > * > div:last-child {
  opacity: 0.55;
}

=== keys.json
{
  "q": "look left",
  "e": "look right",
  "t": "tack",
  "g": "gybe",
  "m": "toggle minimap"
}

=== script.js
// Speed, marks and letters, by the person's brightness
const colours = {
  day: ['#4df3ff', '#7c5cff', '#ffffff'],
  dusk: ['#3cb9c2', '#5e48b8', '#cdd3e6'],
  night: ['#357f86', '#3a2c70', '#b9607c'],
  bright: ['#4df3ff', '#b8a6ff', '#ffffff'],
};
// A speedometer at the bottom, up to 12 knots. On a phone the speed is in the bar
mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (photo || width <= 700 || height <= 500) return;
  const [neon, edge, letters] = colours[mv.palette];
  const speed = boat?.sog ?? boat?.stw ?? 0;
  const size = 90;
  // Where there is room for it, or nowhere
  const spot = mv.free({ width: size * 2 + 14, height: size + 16, near: 'bottom' });
  if (!spot) return;
  const x = spot.x + size + 7;
  const y = spot.y + size + 7;
  const arc = (from, to, color, thick) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.arc(x, y, size, Math.PI * (1 + from), Math.PI * (1 + to));
    ctx.stroke();
  };
  // A dark half disc to read it on
  ctx.fillStyle = 'rgba(11, 15, 30, 0.6)';
  ctx.beginPath();
  ctx.arc(x, y, size, Math.PI, 0);
  ctx.fill();
  arc(0, 1, 'rgba(11, 15, 30, 0.9)', 14);
  // A mark every 2 knots
  for (let mark = 1; mark < 6; mark += 1) arc(mark / 6 - 0.005, mark / 6 + 0.005, edge, 14);
  ctx.shadowColor = neon;
  ctx.shadowBlur = 14;
  arc(0, Math.min(1, Math.abs(speed) / 12), neon, 8);
  ctx.shadowBlur = 0;
  ctx.fillStyle = letters;
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 36px sans-serif';
  ctx.fillText(speed.toFixed(1), x, y - 24);
  ctx.font = '700 12px sans-serif';
  ctx.fillText('KNOTS', x, y - 6);
});
`;
