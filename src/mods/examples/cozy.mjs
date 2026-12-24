// Copied from marineverse-frontend/src/globe3d/mods/examples/cozy.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Cozy

=== layout.json
{
  "desktop": {
    "bar": ["sog", "tws", "port"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "anchor", "motor", "battery", "land", "port", "waypoint", "fps"],
    "parts": {
      "camera-hint": {"hidden": true}
    }
  },
  "phone": {
    "bar": ["sog", "tws", "port"],
    "details": ["hdg", "stw", "cog", "sog", "awa", "aws", "twa", "tws", "twd", "point-of-sail", "current", "anchor", "motor", "battery", "land", "port", "waypoint", "fps"],
    "parts": {
      "camera-hint": {"hidden": true}
    }
  }
}

=== style.css
/* Warm light, soft corners */
:root {
  --globe-ui-surface: #fff3e2f2;
  --globe-ui-surface-strong: #fff3e2;
  --globe-ui-fg: #5a3d2b;
  --globe-ui-muted: #8a6248;
  --globe-ui-border: #e8c9a6;
  --hud-accent: #c9683a;
  --hud-accent-fg: #fff8ee;
  --hud-radius: 18px;
  --mod-plate: #fff3e2b0;
  --globe-ui-font: ui-rounded, "Arial Rounded MT Bold", Nunito, sans-serif;
  --globe-ui-font-mono: var(--globe-ui-font); /* the numbers */
}
/* The brightness the person chose, or the sun: dusk, night, and sunlight on the screen */
:root[data-palette="dusk"] {
  --globe-ui-surface: #4a3224f2;
  --globe-ui-surface-strong: #4a3224;
  --globe-ui-fg: #f3d9bb;
  --globe-ui-muted: #cda684;
  --globe-ui-border: #7d5a42;
  --hud-accent: #d9804f;
  --hud-accent-fg: #2a1a10;
  --mod-plate: #4a3224b0;
}
:root[data-palette="night"] {
  --globe-ui-surface: #1c110bf2;
  --globe-ui-surface-strong: #1c110b;
  --globe-ui-fg: #c07d52;
  --globe-ui-muted: #94603f;
  --globe-ui-border: #4a2e1d;
  --hud-accent: #a8552f;
  --hud-accent-fg: #1c110b;
  --mod-plate: #1c110bb0;
  --hud-stbd: #5f8a5a;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #fffaf2;
  --globe-ui-surface-strong: #fffaf2;
  --globe-ui-fg: #2b1a0f;
  --globe-ui-muted: #52361f;
  --globe-ui-border: #8a6248;
  --hud-accent: #a0431a;
  --hud-accent-fg: #ffffff;
}
[data-picture] { filter: sepia(0.38) saturate(1.45) brightness(1.18) contrast(0.88); }
[data-palette="dusk"] [data-picture] { filter: sepia(0.35) saturate(1.3); }
[data-palette="night"] [data-picture] { filter: sepia(0.3); }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"] {
  border-radius: 18px !important;
}
[data-part="minimap"] { filter: sepia(0.35) saturate(1.1) brightness(var(--globe-ui-dim, 1)); }
[data-palette="dusk"] [data-part="minimap"] { filter: sepia(0.5) brightness(calc(0.7 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"] { filter: sepia(0.6) brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
/* Without the little arrows "Down 25 m" fits */
[data-part="motor"] > svg:last-of-type, [data-part="anchor"] > svg:last-of-type, [data-part="sails"] > svg:last-of-type { display: none; }
/* The battery's line clear of the word above it, and of the round corners */
[data-part="motor"] > span:last-child { bottom: 3px; left: 20px; right: 20px; }
/* A cocoa button on a cream plate */
[data-part="joystick"] > div { background: var(--mod-plate) !important; }
/* A phone: the helm says it in one line */
@media (max-width: 700px) {
  [data-part="helm"] > * > span > strong + span { display: none; }
}
/* A tablet upright, a phone on its side: a shorter bar leaves the boat card its room */
@media (min-width: 701px) and (max-width: 1000px) {
  [data-bar] { gap: 10px !important; }
}

=== script.js
// Lamplight: warm in the corners, clear in the middle, and it breathes a little. The lamp is turned down at night
const lamp = { day: 0.42, bright: 0.2, dusk: 0.26, night: 0.08 };
mv.on('frame', ({ ctx, width, height, time }) => {
  const far = Math.hypot(width, height) / 2;
  const light = ctx.createRadialGradient(width / 2, height / 2, far * 0.45, width / 2, height / 2, far);
  light.addColorStop(0, 'rgba(255, 176, 98, 0)');
  light.addColorStop(1, 'rgba(255, 160, 84, ' + lamp[mv.palette] * (1 + 0.1 * Math.sin(time * 0.8)) + ')');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
});
`;
