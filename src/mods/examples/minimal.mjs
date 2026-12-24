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
  --mod-shade: #0b161e70;
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-fg: #d3dade;
  --globe-ui-muted: #d3dadecc;
  --hud-accent: #c3ccd2;
}
:root[data-palette='night'] {
  --globe-ui-surface-strong: #0a0707;
  --globe-ui-fg: #c65a42;
  --globe-ui-muted: #a54c39;
  --hud-accent: #a54c39;
  --hud-accent-fg: #0a0707;
  --mod-shade: #050304c7;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #04080be6;
  --globe-ui-surface-strong: #04080b;
  --globe-ui-muted: #ffffff;
  --mod-shade: #04080be6;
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
  background: var(--mod-shade) !important;
  box-shadow: 0 0 14px 8px var(--mod-shade) !important;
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
[data-palette='bright'] [data-bar] strong {
  font-weight: 600;
}
/* Opened, it needs a ground to be read on */
[data-part='instruments'] > [data-open] {
  background: var(--globe-ui-surface-strong) !important;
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
[data-palette='night'] [data-part='joystick'] > * > div:last-child {
  opacity: 0.55;
}
`;
