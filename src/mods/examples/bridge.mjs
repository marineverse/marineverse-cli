// Copied from marineverse-frontend/src/globe3d/mods/examples/bridge.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Night bridge

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "cog", "sog", "tws", "twd"],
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
/* Amber on brown: a ship's bridge at night */
:root {
  --globe-ui-surface: #1a0d04e6;
  --globe-ui-surface-strong: #1a0d04;
  --globe-ui-fg: #ffb454;
  --globe-ui-muted: #c98f4c;
  --globe-ui-border: #ffb45455;
  --hud-accent: #ff8a3d;
  --hud-accent-fg: #1a0d04;
  --hud-radius: 6px;
  --globe-ui-font-mono: ui-monospace, Menlo, Consolas, monospace; /* the numbers */
}
/* By day the picture is dimmed, as through tinted windows */
[data-palette="day"] [data-picture] { filter: brightness(0.72) sepia(0.3); }
[data-palette="bright"] [data-picture] { filter: brightness(0.72) sepia(0.3); }
/* The open map, in amber on black */
[data-part="minimap"] {
  box-shadow: none !important;
  filter: invert(1) grayscale(1) sepia(1) saturate(3) hue-rotate(-12deg) brightness(0.85);
}
/* At night the map is dark already */
[data-palette="night"] [data-part="minimap"] { filter: grayscale(1) sepia(1) saturate(3) hue-rotate(-12deg); }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"] {
  border-radius: 6px !important;
}
/* The battery's line clear of the word above it */
[data-part="motor"] > span:last-child { bottom: 2px; }
/* A phone: the helm says it in one line */
@media (max-width: 700px) {
  [data-part="helm"] > * > span > strong + span { display: none; }
}
/* A tablet upright, a phone on its side: a shorter bar leaves the boat card its room */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-bar] [data-reading="cog"], [data-bar] [data-reading="twd"] { display: none !important; }
  [data-bar] { gap: 10px !important; }
}

=== script.js
// A compass tape along the bottom, drawn on every frame. The green mark is where the wind comes from
const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
const pixels = 5; // for a degree

mv.on('frame', ({ ctx, width, height, boat }) => {
  if (!boat || boat.hdg === null) return;
  if (width <= 700 || height <= 500) return; // a phone has no room: its bar shows the heading
  // The widest that has room under the boat, clear of the buttons
  let half = 320;
  let spot = null;
  while (half >= 120 && !spot) {
    spot = mv.free({ width: half * 2, height: 52, near: 'bottom' });
    if (spot && spot.y < height * 0.6) spot = null;
    if (!spot) half -= 25;
  }
  if (!spot) return;
  const middle = spot.x + half;
  const top = spot.y + 5;
  ctx.beginPath();
  ctx.roundRect(middle - half, top, half * 2, 46, 6);
  ctx.fillStyle = 'rgba(26, 13, 4, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 180, 84, 0.35)';
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb454';
  const from = Math.floor((boat.hdg - half / pixels) / 5) * 5;
  for (let at = from; at < boat.hdg + half / pixels + 5; at += 5) {
    const x = middle + (at - boat.hdg) * pixels;
    const degrees = (at + 360) % 360;
    // Fades toward the ends, so no number is cut in half
    ctx.globalAlpha = Math.max(0, Math.min(1, (half - Math.abs(x - middle) - 14) / 60));
    ctx.fillRect(x - 0.5, top, 1, at % 15 ? 6 : 11);
    ctx.font = names[degrees] ? '700 16px ui-monospace, Menlo, monospace' : '12px ui-monospace, Menlo, monospace';
    if (names[degrees] || at % 15 === 0) ctx.fillText(names[degrees] ?? degrees, x, top + 29);
  }
  ctx.globalAlpha = 1;
  if (boat.twd !== null) {
    const x = middle + ((boat.twd - boat.hdg + 540) % 360 - 180) * pixels;
    ctx.fillStyle = '#5fe08a';
    ctx.beginPath();
    ctx.moveTo(x - 7, top + 46);
    ctx.lineTo(x + 7, top + 46);
    ctx.lineTo(x, top + 35);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ff6b57';
  ctx.fillRect(middle - 1, top - 5, 2, 18);
});
`;
