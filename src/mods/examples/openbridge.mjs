// Copied from marineverse-frontend/src/globe3d/mods/examples/openbridge.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: OpenBridge

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "cog", "sog", "twa", "tws"],
    "parts": {
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true },
      "widget-speed": { "minWidth": 1000 },
      "widget-wind": { "minWidth": 1000 }
    }
  },
  "phone": {
    "bar": ["hdg", "sog", "tws"],
    "parts": {
      "photo": { "hidden": true },
      "clock": { "maxWidth": 700 },
      "widget-compass": { "minWidth": 380, "maxWidth": 700 },
      "widget-speed": { "hidden": true },
      "widget-wind": { "hidden": true }
    }
  }
}

=== style.css
/* As on a ship's bridge: plain grey plates with small corners, blue for what is set; white in bright sun, red at night */
:root {
  --hud-radius: 4px;
  --globe-ui-surface: #1b1f23eb;
  --globe-ui-surface-strong: #1b1f23;
  --globe-ui-fg: #f0f2f4;
  --globe-ui-muted: #b4bcc4;
  --globe-ui-border: #ffffff2b;
  --hud-accent: #8ab8f5;
  --hud-accent-fg: #10151a;
}
:root[data-palette='dusk'] {
  --globe-ui-surface: #14171aeb;
  --globe-ui-surface-strong: #14171a;
  --globe-ui-fg: #cbd0d4;
  --globe-ui-muted: #929aa1;
  --globe-ui-border: #ffffff1f;
  --hud-accent: #6d93c6;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #ffffff;
  --globe-ui-surface-strong: #ffffff;
  --globe-ui-fg: #10151a;
  --globe-ui-muted: #2b343c;
  --globe-ui-border: #10151a80;
  --hud-accent: #1f66b5;
  --hud-accent-fg: #ffffff;
}
:root[data-palette='night'] {
  --globe-ui-surface: #08090be0;
  --globe-ui-surface-strong: #08090b;
  --globe-ui-fg: #cc4444;
  --globe-ui-muted: #a04040;
  --globe-ui-border: #cc44444d;
  --hud-accent: #cc4444;
  --hud-accent-fg: #08090b;
}
[data-part='boat-card'], [data-part='camera'] button, [data-part='fullscreen'], [data-part='minimap'] {
  border-radius: 4px !important;
}
/* A ground for the instruments to be read on */
[data-part^='widget-'] {
  background: var(--globe-ui-surface);
  border: 1px solid var(--globe-ui-border);
  border-radius: var(--hud-radius);
}
/* The helm above the gauges, but under a panel that is open: then it isn't the first there */
[data-screen='desktop'] [data-part='helm']:first-child {
  translate: 0 -190px;
}
/* No compass half behind an open panel */
@media (max-width: 1000px) {
  [data-screen]:has([data-part][aria-expanded='true']) [data-part='widget-compass'] { visibility: hidden !important; }
}
/* The compass has much air around it */
[data-part='widget-compass'] {
  overflow: hidden;
}
[data-part='widget-compass'] > * {
  scale: 1.35;
}
[data-bar] strong {
  font-weight: 500;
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
  [data-bar] [data-reading='cog'], [data-bar] [data-reading='twa'] { display: none; }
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

=== widgets.json
{
  "compass": { "use": "compass", "at": "bottom", "size": 210 },
  "speed": { "use": "gauge", "at": "bottom", "size": 160, "move": [-197, 0], "bind": "stw", "label": "STW kt", "set": { "maxValue": 12, "primaryTickmarkInterval": 3, "secondaryTickmarkInterval": 1, "tickmarksInside": true } },
  "wind": { "use": "gauge", "at": "bottom", "size": 160, "move": [197, 0], "bind": "tws", "label": "TWS kt", "set": { "maxValue": 40, "tickmarksInside": true } }
}
`;
