// Copied from marineverse-frontend/src/globe3d/mods/examples/frosted.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Frosted glass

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
/* Frosted glass: the sea shows through, blurred */
:root {
  --globe-ui-surface: #18283a66;
  --globe-ui-surface-strong: #18283ae6;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #e8f1f9;
  --globe-ui-border: #ffffff4d;
  --hud-accent: #a8dcff;
  --hud-accent-fg: #0d2233;
  --hud-radius: 20px;
  --hud-shadow: inset 0 1px 0 var(--mod-shine), 0 10px 30px #04101c40;
  --mod-shine: #ffffff59;
  --mod-glass: 0.72;
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-surface: #0f1a2799;
  --globe-ui-fg: #d5dfe8;
  --globe-ui-muted: #b4c3d0;
  --globe-ui-border: #ffffff33;
  --hud-accent: #7fb0d0;
  --mod-shine: #ffffff33;
  --mod-glass: 0.55;
}
:root[data-palette='night'] {
  --globe-ui-surface: #060507cc;
  --globe-ui-surface-strong: #0a0708;
  --globe-ui-fg: #c8745a;
  --globe-ui-muted: #a3614d;
  --globe-ui-border: #c8745a40;
  --hud-accent: #b5644b;
  --hud-accent-fg: #0a0708;
  --mod-shine: #c8745a26;
  --mod-glass: 0.3;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #f6faffee;
  --globe-ui-surface-strong: #ffffff;
  --globe-ui-fg: #07121b;
  --globe-ui-muted: #22323f;
  --globe-ui-border: #07121b66;
  --hud-accent: #005c94;
  --hud-accent-fg: #ffffff;
  --mod-shine: #ffffff;
  --mod-glass: 1.1;
}
[data-part='instruments'] > *, [data-part='boat-card'], [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='helm'] > *,
[data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'][data-state='collapsed'], [data-part='joystick'] > * {
  backdrop-filter: blur(18px) saturate(1.6) brightness(var(--mod-glass)) !important;
  box-shadow: inset 0 1px 0 var(--mod-shine), 0 10px 30px #04101c40 !important;
}
[data-part='boat-card'], [data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'] {
  border-radius: 20px !important;
}
[data-part] strong {
  text-shadow: 0 1px 2px #04101c66;
}
[data-palette='bright'] [data-part] strong {
  text-shadow: none;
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
}
[data-screen='phone'] [data-part='motor'] {
  padding-bottom: 6px;
}
[data-palette='night'] [data-part='joystick'] > * > div:last-child {
  opacity: 0.55;
}
`;
