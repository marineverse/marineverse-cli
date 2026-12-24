// Copied from marineverse-frontend/src/globe3d/mods/examples/classic.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Classic

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "twd", "tws"],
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
/* Wood and brass. "wood" is in images.json */
:root {
  --globe-ui-surface: #4a2a16;
  --globe-ui-surface-strong: #3a2010;
  --globe-ui-fg: #ffeec9;
  --globe-ui-muted: #e6c48c;
  --globe-ui-border: #c89b4a;
  --hud-accent: #e0b050;
  --hud-accent-fg: #3a2010;
  --hud-radius: 6px;
  --mod-veil: #0000;
  --mod-open: #fff1c4;
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-surface: #331c0e;
  --globe-ui-surface-strong: #281508;
  --globe-ui-fg: #dcc79f;
  --globe-ui-muted: #b8976a;
  --globe-ui-border: #8f6e34;
  --hud-accent: #b08a40;
  --mod-veil: #0c050166;
  --mod-open: #dcc79f;
}
:root[data-palette='night'] {
  --globe-ui-surface: #150b05;
  --globe-ui-surface-strong: #100803;
  --globe-ui-fg: #b9803f;
  --globe-ui-muted: #906334;
  --globe-ui-border: #4f3917;
  --hud-accent: #8a6426;
  --hud-accent-fg: #100803;
  --mod-veil: #080301cc;
  --mod-open: #b9803f;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #241106;
  --globe-ui-surface-strong: #1c0d04;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #ffe9c2;
  --globe-ui-border: #ffcf75;
  --hud-accent: #ffcf75;
  --mod-veil: #1c0d04b3;
  --mod-open: #ffffff;
}
[data-part='instruments'] > *, [data-part='boat-card'], [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='helm'] > *,
[data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'][data-state='collapsed'] {
  background: linear-gradient(var(--mod-veil), var(--mod-veil)), var(--image-wood) !important;
  border: 2px solid var(--globe-ui-border) !important;
  border-radius: 6px !important;
  box-shadow: inset 0 0 14px #0008, 0 4px 12px #0007 !important;
}
[data-part] {
  font-family: Georgia, 'Times New Roman', serif;
}
[data-part='minimap'][data-state='expanded'] {
  border: 3px solid var(--globe-ui-border);
  border-radius: 6px !important;
}
[data-part][aria-expanded='true'] {
  border-color: var(--mod-open) !important;
}
/* These letters are wide: all of "Down 5 m" still fits */
[data-part='motor'], [data-part='anchor'], [data-part='sails'] {
  gap: 7px;
  padding-inline: 9px 7px;
  font-size: 13px;
}
[data-part='motor'] > span, [data-part='anchor'] > span, [data-part='sails'] > span {
  margin-right: 0;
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
  [data-bar] [data-reading='twd'] { display: none; }
  [data-bar] { gap: 8px; }
  [data-part='photo'] { display: none; }
}
/* Phones: the helm above the map's button, so it can be wider */
@media (max-width: 700px) {
  [data-part='helm'] > :last-child { max-width: 100%; margin-bottom: 14px; gap: 7px; padding-inline: 10px; }
  [data-part='helm'] > :last-child { padding-inline: 8px; gap: 5px; letter-spacing: -0.02em; }
  [data-bar] { gap: 8px; }
}
[data-screen='phone'] [data-part='motor'] {
  padding-bottom: 6px;
}
[data-palette='night'] [data-part='joystick'] > * > div:last-child {
  opacity: 0.55;
}

=== script.js
// A brass compass at the bottom. The card turns, the lubber line stays; the blue feather is where the wind comes from
mv.on('frame', ({ ctx, width, height, boat }) => {
  // Not on a phone on its side: there it would lie over the boats
  if (!boat || boat.hdg === null || height <= 500) return;
  const size = width > 700 ? 70 : 50;
  // Where there is room: on a phone that can be nowhere
  const spot = mv.free({ width: size * 2 + 14, height: size * 2 + 14, near: size === 70 ? 'bottom' : 'bottom-left' });
  if (!spot) return;
  ctx.translate(spot.x + size + 7, spot.y + size + 7);
  const brass = ctx.createLinearGradient(-size, -size, size, size);
  brass.addColorStop(0, '#f6dc94');
  brass.addColorStop(0.5, '#a87328');
  brass.addColorStop(1, '#f0cf80');
  const disc = (radius, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, radius, 0, 7); ctx.fill(); };
  disc(size + 7, brass);
  disc(size, '#f7ecd0');
  ctx.save();
  ctx.rotate(-boat.hdg * Math.PI / 180);
  ctx.fillStyle = '#3a2010';
  ctx.textAlign = 'center';
  for (let at = 0; at < 360; at += 10) {
    ctx.fillRect(-0.6, -size + 2, 1.2, at % 30 ? 5 : 9);
    if (at % 90 === 0) {
      ctx.font = '700 16px Georgia, serif';
      ctx.fillText('NESW'[at / 90], 0, -size + 26);
    } else if (at % 30 === 0 && size === 70) {
      ctx.font = '12px Georgia, serif';
      ctx.fillText(at, 0, -size + 23);
    }
    ctx.rotate(Math.PI / 18);
  }
  if (boat.twd !== null) {
    ctx.rotate(boat.twd * Math.PI / 180);
    ctx.fillStyle = '#2d6ea3';
    ctx.beginPath();
    ctx.moveTo(-5, -size + 32);
    ctx.lineTo(5, -size + 32);
    ctx.lineTo(0, -size + 48);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#b3261e';
  ctx.fillRect(-1, -size - 3, 2, 16);
  // Darker at dusk and at night, only where there is a compass
  const dark = { dusk: 0.35, night: 0.78 }[mv.palette];
  if (!dark) return;
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(12, 4, 0, ' + dark + ')';
  ctx.fillRect(-size - 7, -size - 7, size * 2 + 14, size * 2 + 14);
});

=== images.json
{
  "wood": "data:image/webp;base64,UklGRjYBAABXRUJQVlA4ICoBAADQDACdASqAAIAAPu12slWtJy+toIkh8B2JZ24t/737gJX4ivgAu/+zssRW/1qjnLu8AB8+4UjNNJ6xh8r2njk2J9Q6EaLeBBuIQitbVweMiZH1GzAmst5OnnQq9EpOSGNSqLE8zqRZAd9m9JVCauQA/uvovijvctFIrtmvmxVFr2cWTUKvYEi3LFlz9goA1geyRtd/wSLqHh0sOz0HwUqM3R2gYbuuTBSENTcYKgXejddoTTNhdnJ/qGhheiD5uksg/wBGWpJDRy54mzPja/qga7q8mbxDp5CSG8I1DpS37ieUUUrdAiwU+nVDl5AT5UGhoN16JbjpNo2rCSW3UqdLAZXqb1c3g1rIfggyk8mvE4t5AmM8bLOKFAd8NhYQRS3Dtx3i3jGsAAAA"
}
`;
