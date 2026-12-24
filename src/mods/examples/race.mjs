// Copied from marineverse-frontend/src/globe3d/mods/examples/race.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Race bar

=== layout.json
{
  "desktop": {
    "bar": ["sog", "hdg", "twa", "tws"],
    "parts": {
      "camera-hint": { "hidden": true },
      "photo": { "hidden": true }
    }
  },
  "phone": {
    "bar": ["sog", "twa"],
    "parts": {
      "photo": { "hidden": true },
      "clock": { "maxWidth": 700 }
    }
  }
}

=== style.css
/* Black plates, big narrow numbers, speed in yellow */
:root {
  --globe-ui-surface: #050708e0;
  --globe-ui-surface-strong: #050708;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #c3ccd2;
  --globe-ui-border: #ffffff2e;
  --hud-accent: #ffd60a;
  --hud-accent-fg: #050708;
  --hud-radius: 3px;
}
/* The person's brightness: softer at dusk, dark at night, strong in sunlight */
:root[data-palette='dusk'] {
  --globe-ui-fg: #d2d8dc;
  --globe-ui-muted: #98a3aa;
  --hud-accent: #c9a916;
}
:root[data-palette='night'] {
  --globe-ui-surface: #070304f0;
  --globe-ui-surface-strong: #070304;
  --globe-ui-fg: #c04a3c;
  --globe-ui-muted: #944036;
  --globe-ui-border: #c04a3c40;
  --hud-accent: #a87318;
  --hud-accent-fg: #070304;
}
:root[data-palette='bright'] {
  --globe-ui-surface: #000000;
  --globe-ui-surface-strong: #000000;
  --globe-ui-muted: #ffffff;
  --globe-ui-border: #ffffff99;
}
[data-part='boat-card'], [data-part='camera'] button, [data-part='fullscreen'], [data-part='minimap'] {
  border-radius: 3px !important;
}
[data-part='instruments'] > * {
  border-bottom: 3px solid var(--hud-accent) !important;
}
[data-bar] strong {
  font-family: 'Avenir Next Condensed', 'Roboto Condensed', 'Arial Narrow', sans-serif;
  font-size: 32px;
  line-height: 1;
}
[data-bar] [data-reading='sog'] strong {
  color: var(--hud-accent);
}
/* All on one line, also with less room */
@media (max-width: 1300px) {
  [data-bar] [data-reading='hdg'] { display: none; }
}
@media (max-width: 1000px) {
  [data-bar] { gap: 8px; }
  [data-bar] strong { font-size: 26px; }
}
@media (max-width: 380px) {
  [data-bar] strong { font-size: 22px; }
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

=== keys.json
{
  "t": "tack",
  "g": "gybe",
  "m": "toggle minimap"
}

=== script.js
// Speed made good to windward (VMG), as a tile in the bar: orange when away from the wind
const colours = { day: ['#7fe0a0', '#ffb27f'], dusk: ['#62ad7c', '#c98a62'], night: ['#4d8a63', '#a8643c'], bright: ['#8dffb5', '#ffc299'] };
mv.on('boat', ({ stw, twa }) => {
  if (stw === null || twa === null) return;
  const vmg = stw * Math.cos(twa * Math.PI / 180);
  mv.tile('vmg', { label: 'VMG', value: vmg.toFixed(1), unit: 'kt', color: colours[mv.palette][vmg >= 0 ? 0 : 1] });
});
`;
