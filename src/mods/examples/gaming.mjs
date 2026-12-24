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
}
[data-part='instruments'] > *, [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='helm'] > :last-child {
  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
  border-inline-start: 3px solid #ff3d81 !important;
}
[data-part='boat-card'] {
  border-radius: 4px !important;
  border-inline-start: 3px solid #ff3d81 !important;
}
[data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'] {
  border-radius: 4px !important;
}
[data-bar] strong {
  font-style: italic;
  font-weight: 900;
}
[data-reading='sog'] strong {
  color: #4df3ff;
  text-shadow: 0 0 12px #4df3ffaa;
}
[data-part='minimap'][data-state='expanded'] {
  border: 2px solid #7c5cff;
  box-shadow: 0 0 18px #7c5cff99 !important;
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

=== keys.json
{
  "q": "look left",
  "e": "look right",
  "t": "tack",
  "g": "gybe",
  "m": "toggle minimap"
}

=== script.js
// A speedometer at the bottom, up to 12 knots. On a phone the speed is in the bar
mv.on('frame', ({ ctx, width, height, boat, photo }) => {
  if (photo || width <= 700 || height <= 500) return;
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
  for (let mark = 1; mark < 6; mark += 1) arc(mark / 6 - 0.005, mark / 6 + 0.005, '#7c5cff', 14);
  ctx.shadowColor = '#4df3ff';
  ctx.shadowBlur = 14;
  arc(0, Math.min(1, Math.abs(speed) / 12), '#4df3ff', 8);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 36px sans-serif';
  ctx.fillText(speed.toFixed(1), x, y - 24);
  ctx.font = '700 12px sans-serif';
  ctx.fillText('KNOTS', x, y - 6);
});
`;
