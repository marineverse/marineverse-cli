// Copied from marineverse-frontend/src/globe3d/mods/examples/desktop2001.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Desktop 2001

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "sog", "awa", "tws"],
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
/* A home computer of around 2001: blue title bars, beige windows, glossy green and orange */
:root {
  --globe-ui-surface: #f1eede;
  --globe-ui-surface-strong: #faf8ee;
  --globe-ui-fg: #14243d;
  --globe-ui-muted: #4c566b;
  --globe-ui-border: #2257c9;
  --hud-accent: #2f9e2c;
  --hud-accent-fg: #ffffff;
  --hud-radius: 6px;
  --hud-shadow: 2px 3px 8px #0006;
  --mod-title: linear-gradient(#5aa2ff, #2468e8 14%, #1c5bd8 75%, #1747b4);
  --mod-tray: linear-gradient(#4cc0fa, #1a92e6 16%, #147fd2 80%, #0f66b0);
  --mod-green: linear-gradient(#8fdc7c, #3fa53a 18%, #2f8f2c 75%, #23731f);
  --mod-key: linear-gradient(#ffffff, #f4f1e4 55%, #d9d3bd);
}
/* A sunny picture: green and blue */
[data-picture] { filter: saturate(1.8) brightness(1.18) hue-rotate(8deg); }
[data-part] {
  font-family: Tahoma, Verdana, 'Trebuchet MS', sans-serif;
}
/* Title bars: the boat card and the bar. Opened, the bar is a window */
[data-part='boat-card'], [data-bar] {
  background: var(--mod-title) !important;
  color: #ffffff !important;
  text-shadow: 1px 1px 1px #0a2a72;
}
[data-part='boat-card'] {
  border: 1px solid #0f3a9e !important;
  border-radius: 8px 8px 4px 4px !important;
  box-shadow: 2px 3px 8px #0006;
}
[data-part='boat-card'] span, [data-bar] span {
  color: #ffffff !important;
}
[data-part='instruments'] > * {
  border: 2px solid #1c5bd8 !important;
  border-radius: 8px 8px 4px 4px !important;
}
/* The clock sits at the end, as on a taskbar */
[data-part='clock'] {
  background: var(--mod-tray);
  border: 0;
  border-radius: 4px;
  box-shadow: inset 1px 0 2px #0a3f86;
  color: #ffffff;
}
[data-part='clock'] small, [data-part='clock'] b, [data-part='menu'] {
  color: #ffffff !important;
}
/* Buttons: orange when you point at them or open them */
[data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'][data-state='collapsed'] {
  background: var(--mod-key) !important;
  border: 1px solid #24508f !important;
  border-radius: 5px !important;
  box-shadow: inset 0 -2px 2px #b9b19666, 2px 3px 8px #0006 !important;
}
[data-part='motor']:hover, [data-part='anchor']:hover, [data-part='sails']:hover, [data-part='camera'] button:hover, [data-part='photo']:hover, [data-part='fullscreen']:hover, [data-part][aria-expanded='true'] {
  box-shadow: inset 0 0 0 3px #f7a823 !important;
}
[data-part='motor'] > svg:first-child { color: #d9650b; }
[data-part='anchor'] > svg:first-child { color: #1c5bd8; }
[data-part='sails'] > svg:first-child { color: #2f8f2c; }
/* An orange ball to steer with */
[data-part='joystick'] > * > div:last-child {
  background: radial-gradient(circle at 35% 28%, #ffe3b0, #f79a1e 45%, #c9610a) !important;
}
/* The helm is the green button */
[data-part='helm'] > :last-child {
  background: var(--mod-green) !important;
  border: 1px solid #1d5f1a !important;
  border-radius: 6px 16px 16px 6px;
  color: #ffffff;
  text-shadow: 1px 1px 1px #14480f;
}
[data-part='helm'] > :last-child :is(svg, span) {
  color: #ffffff !important;
}
[data-part='minimap'][data-state='expanded'] {
  border: 3px solid #1c5bd8;
  border-top-width: 10px;
  border-radius: 8px 8px 4px 4px !important;
}
/* Not so bright at night */
[data-palette='night'] [data-part] {
  filter: brightness(0.6);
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
  [data-bar] [data-reading='tws'] { display: none; }
  [data-part='photo'] { display: none; }
}
/* Phones: the helm above the map's button, so it can be wider */
@media (max-width: 700px) {
  [data-part='helm'] > :last-child { max-width: 100%; margin-bottom: 14px; gap: 7px; padding-inline: 10px; }
  [data-bar] { gap: 8px; }
}
[data-screen='phone'] [data-part='motor'] {
  padding-bottom: 6px;
}
`;
