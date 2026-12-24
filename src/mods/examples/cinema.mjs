// Copied from marineverse-frontend/src/globe3d/mods/examples/cinema.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Clean view

=== layout.json
{
  "desktop": {
    "bar": ["sog", "hdg"],
    "parts": {
      "boat-card": { "hidden": true },
      "clock": { "hidden": true },
      "camera": { "hidden": true },
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true },
      "helm": { "hidden": true },
      "minimap": { "hidden": true }
    }
  },
  "phone": {
    "bar": ["sog", "hdg"],
    "parts": {
      "boat-card": { "hidden": true },
      "clock": { "hidden": true },
      "camera": { "hidden": true },
      "photo": { "hidden": true },
      "helm": { "hidden": true },
      "minimap": { "hidden": true }
    }
  }
}

=== style.css
/* Only the sea: two numbers, and what the crew needs as small round buttons */
:root {
  --globe-ui-surface: #0a141c99;
  --globe-ui-surface-strong: #0a141cf2;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #ffffffcc;
  --globe-ui-border: #ffffff26;
  --hud-accent: #ffffff;
  --hud-accent-fg: #0a141c;
  --hud-radius: 22px;
  --hud-shadow: none;
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-fg: #d3dade;
  --globe-ui-muted: #d3dadebf;
  --hud-accent: #c3ccd2;
}
:root[data-palette='night'] {
  --globe-ui-surface: #060405bf;
  --globe-ui-surface-strong: #080506;
  --globe-ui-fg: #bf5a43;
  --globe-ui-muted: #a34e3b;
  --globe-ui-border: #bf5a4333;
  --hud-accent: #a34e3b;
  --hud-accent-fg: #080506;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #000000e6;
  --globe-ui-surface-strong: #000000;
  --globe-ui-muted: #ffffff;
  --globe-ui-border: #ffffffb3;
}
/* All a little faded until you point at it or open it */
[data-part] {
  opacity: 0.8;
  transition: opacity 0.2s;
}
[data-part]:hover, [data-part]:focus-within, [data-part][aria-expanded='true'], [data-part='instruments']:has([data-open]) {
  opacity: 1;
}
/* Motor, anchor and sails: the icon alone */
[data-part='motor'], [data-part='anchor'], [data-part='sails'] {
  width: 46px;
  min-height: 46px;
  margin-left: auto;
  padding: 0;
  justify-content: center;
  border-radius: 50%;
}
[data-part='motor'] > :not(:first-child), [data-part='anchor'] > :not(:first-child), [data-part='sails'] > :not(:first-child) {
  display: none;
}
[data-part='fullscreen'] {
  width: 46px;
  min-height: 46px !important;
  border-radius: 50%;
}
[data-bar] span {
  font-size: 12px;
}
[data-part='joystick'] {
  opacity: 0.6;
}
[data-part='instruments'] > [data-open] {
  background: var(--globe-ui-surface-strong);
}
[data-palette='bright'] [data-part] {
  opacity: 1;
}

=== keys.json
{
  "h": "toggle minimap",
  "b": "toggle boat-card",
  "x": "open sails"
}
`;
