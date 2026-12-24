// Copied from marineverse-frontend/src/globe3d/mods/examples/minimal.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Minimalist

=== layout.json
{
  "desktop": {
    "bar": ["sog", "hdg", "twa"],
    "parts": {
      "camera-hint": { "hidden": true },
      "clock": { "hidden": true },
      "photo": { "hidden": true }
    }
  },
  "phone": {
    "bar": ["sog", "hdg", "twa"],
    "parts": {
      "clock": { "hidden": true },
      "photo": { "hidden": true }
    }
  }
}

=== style.css
/* No boxes: thin white type on the picture */
:root {
  --globe-ui-surface: transparent;
  --globe-ui-surface-strong: #0e1820;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #ffffffd9;
  --globe-ui-border: transparent;
  --hud-shadow: none;
  --hud-accent: #ffffff;
  --hud-accent-fg: #0e1820;
}
/* Dark around letters and icons, so they show on bright clouds too */
[data-part] {
  text-shadow: 0 0 3px #000c, 0 1px 8px #000a;
}
[data-part] button > svg {
  filter: drop-shadow(0 0 2px #000) drop-shadow(0 0 5px #0009);
}
[data-part='instruments'] > *, [data-part='helm'] > *, [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='boat-card'] {
  backdrop-filter: none !important;
}
/* On top, where the clouds are, a soft shade without an edge */
[data-part='instruments'] > *, [data-part='boat-card'] {
  background: #0b161e70 !important;
  box-shadow: 0 0 14px 8px #0b161e70 !important;
}
[data-part='boat-card'] {
  width: max-content !important;
}
/* The camera button is its icon alone */
[data-part='camera'] {
  min-width: 0;
}
[data-part='camera'] button > :not(:first-child) {
  display: none !important;
}
[data-bar] strong {
  font-size: 30px;
  font-weight: 300;
  letter-spacing: -0.02em;
}
/* Opened, it needs a ground to be read on */
[data-part='instruments'] > [data-open] {
  background: #0e1820e6 !important;
}
[data-part='minimap'][data-state='expanded'] {
  border-radius: 16px !important;
}
[data-part='minimap'], [data-part='menu-panel'] {
  text-shadow: none;
}
[data-part='minimap'] .leaflet-control-zoom {
  display: none;
}

/* Small letters a little bigger, and the camera button as wide as a finger */
[data-bar] span, [data-part='boat-card'] span, [data-part='helm'] button > span > span {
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
  [data-bar] strong { font-size: 24px; }
}
/* Phones: the helm above the map's button, so it can be wider */
@media (max-width: 700px) {
  [data-part='helm'] > :last-child { max-width: 100%; margin-bottom: 14px; gap: 7px; padding-inline: 10px; }
  [data-bar] strong { font-size: 24px; }
}
[data-screen='phone'] [data-part='motor'] {
  padding-bottom: 6px;
}
`;
