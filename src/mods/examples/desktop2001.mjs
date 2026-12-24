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
  --mod-key-edge: #24508f;
  --mod-on-title: #ffffff;
  --mod-orange: #f7a823;
  --mod-ball: radial-gradient(circle at 35% 28%, #ffe3b0, #f79a1e 45%, #c9610a);
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-surface: #aaa591;
  --globe-ui-surface-strong: #b5b09c;
  --globe-ui-fg: #0d1626;
  --globe-ui-muted: #2c3444;
  --globe-ui-border: #1a4296;
  --hud-accent: #267f24;
  --mod-title: linear-gradient(#3d6fb3, #1b4ea8 14%, #164592 75%, #113678);
  --mod-tray: linear-gradient(#3589b0, #136ba8 16%, #0f5c97 80%, #0b4a80);
  --mod-green: linear-gradient(#5f9453, #2c7429 18%, #216520 75%, #195217);
  --mod-key: linear-gradient(#c6c1ae, #b3ae9a 55%, #989280);
  --mod-on-title: #e3e5e8;
  --mod-orange: #bf7f17;
  --mod-ball: radial-gradient(circle at 35% 28%, #cdb58c, #bf7517 45%, #97490a);
}
:root[data-palette='night'] {
  --globe-ui-surface: #17140f;
  --globe-ui-surface-strong: #12100c;
  --globe-ui-fg: #b98d56;
  --globe-ui-muted: #8f6d45;
  --globe-ui-border: #24345c;
  --hud-accent: #2c5a2a;
  --hud-accent-fg: #d0a56c;
  --mod-title: linear-gradient(#1f2f55, #13214a 14%, #101c40 75%, #0c1531);
  --mod-tray: linear-gradient(#173a52, #102d49 16%, #0d2640 80%, #0a1d33);
  --mod-green: linear-gradient(#2c4a27, #1c3a1a 18%, #173116 75%, #112610);
  --mod-key: linear-gradient(#29241b, #201c15 55%, #17140f);
  --mod-key-edge: #33405e;
  --mod-on-title: #bd9a68;
  --mod-orange: #8a5a14;
  --mod-ball: radial-gradient(circle at 35% 28%, #7d5a30, #6b3f0e 45%, #4a2606);
}
:root[data-palette='bright'] {
  --globe-ui-surface: #ffffff;
  --globe-ui-surface-strong: #ffffff;
  --globe-ui-fg: #000000;
  --globe-ui-muted: #1b2536;
  --globe-ui-border: #0a2f8f;
  --mod-title: linear-gradient(#2a62d6, #0c3da8 14%, #0a3594);
  --mod-tray: linear-gradient(#1070bd, #075592);
  --mod-green: linear-gradient(#2f8f2c, #1a6b18);
  --mod-key: #ffffff;
  --mod-key-edge: #0a2f8f;
}
/* A sunny picture: green and blue */
[data-picture] { filter: saturate(1.8) brightness(1.18) hue-rotate(8deg); }
[data-palette='dusk'] [data-picture] { filter: saturate(1.4) hue-rotate(8deg); }
[data-palette='night'] [data-picture] { filter: saturate(1.2) hue-rotate(8deg); }
[data-part] {
  font-family: Tahoma, Verdana, 'Trebuchet MS', sans-serif;
}
/* Title bars: the boat card and the bar. Opened, the bar is a window */
[data-part='boat-card'], [data-bar] {
  background: var(--mod-title) !important;
  color: var(--mod-on-title) !important;
  text-shadow: 1px 1px 1px #0a2a72;
}
[data-part='boat-card'] {
  border: 1px solid var(--globe-ui-border) !important;
  border-radius: 8px 8px 4px 4px !important;
  box-shadow: 2px 3px 8px #0006;
}
[data-part='boat-card'] span, [data-bar] span {
  color: var(--mod-on-title) !important;
}
[data-part='instruments'] > * {
  border: 2px solid var(--globe-ui-border) !important;
  border-radius: 8px 8px 4px 4px !important;
}
/* The clock sits at the end, as on a taskbar */
[data-part='clock'] {
  background: var(--mod-tray);
  border: 0;
  border-radius: 4px;
  box-shadow: inset 1px 0 2px #0a3f86;
  color: var(--mod-on-title);
}
[data-part='clock'] small, [data-part='clock'] b, [data-part='menu'] {
  color: var(--mod-on-title) !important;
}
/* Buttons: orange when you point at them or open them */
[data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='camera'] button, [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'][data-state='collapsed'] {
  background: var(--mod-key) !important;
  border: 1px solid var(--mod-key-edge) !important;
  border-radius: 5px !important;
  box-shadow: inset 0 -2px 2px #0002, 2px 3px 8px #0006 !important;
}
[data-part='motor']:hover, [data-part='anchor']:hover, [data-part='sails']:hover, [data-part='camera'] button:hover, [data-part='photo']:hover, [data-part='fullscreen']:hover, [data-part][aria-expanded='true'] {
  box-shadow: inset 0 0 0 3px var(--mod-orange) !important;
}
[data-part='motor'] > svg:first-child { color: #d9650b; }
[data-part='anchor'] > svg:first-child { color: #1c5bd8; }
[data-part='sails'] > svg:first-child { color: #2f8f2c; }
/* An orange ball to steer with */
[data-part='joystick'] > * > div:last-child {
  background: var(--mod-ball) !important;
}
/* The helm is the green button */
[data-part='helm'] > :last-child {
  background: var(--mod-green) !important;
  border: 1px solid #1d5f1a !important;
  border-radius: 6px 16px 16px 6px;
  color: var(--mod-on-title);
  text-shadow: 1px 1px 1px #14480f;
}
[data-part='helm'] > :last-child :is(svg, span) {
  color: var(--mod-on-title) !important;
}
[data-part='minimap'][data-state='expanded'] {
  border-style: solid;
  border-width: 10px 3px 3px;
  border-color: var(--globe-ui-border);
  border-radius: 8px 8px 4px 4px !important;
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
