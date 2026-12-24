// Copied from marineverse-frontend/src/globe3d/mods/examples/weather.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Living weather

=== layout.json
{
  "desktop": { "bar": ["sog", "hdg", "tws", "twa"], "parts": { "camera-hint": { "hidden": true } } },
  "phone": { "bar": ["sog", "hdg", "tws"], "parts": { "photo": { "hidden": true } } }
}

=== style.css
/* The colours follow the light and the weather at the boat, the bar the strength of the wind */
:root {
  --globe-ui-surface: #12324ae0;
  --globe-ui-surface-strong: #12324a;
  --globe-ui-fg: #f3fbff;
  --globe-ui-muted: #b7d3e2;
  --globe-ui-border: #ffffff33;
  --hud-accent: #6fd0ff;
  --hud-radius: 14px;
}
:root[data-live-weather="cloudy"] { --globe-ui-surface: #3a4854e0; --globe-ui-surface-strong: #3a4854; --globe-ui-muted: #ccd6de; }
:root[data-live-weather="rain"] { --globe-ui-surface: #223444e6; --globe-ui-surface-strong: #223444; --hud-accent: #8fb8ff; }
:root[data-live-weather="fog"] { --globe-ui-surface: #6d7a83d9; --globe-ui-surface-strong: #5c6870; --globe-ui-muted: #eef3f6; }
:root[data-live-weather="thunder"] { --globe-ui-surface: #2b2340eb; --globe-ui-surface-strong: #2b2340; --hud-accent: #ffe066; }
/* The brightness the person chose, or the sun, comes last: it wins over the weather */
:root[data-palette="dusk"] {
  --globe-ui-surface: #3a2230e6;
  --globe-ui-surface-strong: #3a2230;
  --globe-ui-fg: #f0d8cc;
  --globe-ui-muted: #c9a190;
  --globe-ui-border: #ffffff26;
  --hud-accent: #d98f5e;
  --hud-accent-fg: #2a1620;
}
:root[data-palette="night"] {
  --globe-ui-surface: #070a12eb;
  --globe-ui-surface-strong: #070a12;
  --globe-ui-fg: #c9604a;
  --globe-ui-muted: #94483a;
  --globe-ui-border: #c9604a40;
  --hud-accent: #b04a38;
  --hud-accent-fg: #070a12;
  --hud-port: #a8403a;
  --hud-stbd: #4a7a5a;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #062030;
  --globe-ui-surface-strong: #062030;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #e2f3fc;
  --globe-ui-border: #ffffff;
  --hud-accent: #8fdcff;
  --hud-accent-fg: #062030;
}

/* A line under the bar grows with the wind, and turns red in a gale */
[data-bar] {
  background: linear-gradient(90deg, var(--hud-accent), var(--hud-accent)) no-repeat left bottom / calc(var(--live-wind, 0) * 2.5%) 4px !important;
}
[data-live-wind="strong"] [data-bar], [data-live-wind="gale"] [data-bar] {
  background-image: linear-gradient(90deg, #ff9d5c, #ff4d4d) !important;
}
[data-live-wind="strong"] [data-reading="tws"] strong, [data-live-wind="gale"] [data-reading="tws"] strong { color: #ffb08a; }
[data-palette="night"] [data-bar] { background-image: linear-gradient(90deg, var(--hud-accent), var(--hud-accent)) !important; }
[data-palette="night"] [data-part] [data-reading="tws"] strong { color: var(--globe-ui-fg); }

/* In a rough sea the panels rock a little */
[data-live-sea="rough"] [data-part="helm"], [data-live-sea="high"] [data-part="helm"], [data-live-sea="rough"] [data-part="boat-card"], [data-live-sea="high"] [data-part="boat-card"] {
  animation: rock 5s ease-in-out infinite;
}
@keyframes rock {
  0%, 100% { rotate: -0.6deg; }
  50% { rotate: 0.6deg; }
}
@media (prefers-reduced-motion: reduce) {
  [data-part] { animation: none !important; }
}

/* The picture: warmer in the evening, softer in fog */
[data-live-daylight="dusk"] [data-picture] { filter: saturate(1.25) sepia(0.12); }
[data-live-weather="fog"] [data-picture] { filter: saturate(0.7) brightness(1.05); }
[data-palette="night"] [data-picture] { filter: none; }
/* The map is light until the night */
[data-palette="dusk"] [data-part="minimap"] { filter: brightness(calc(0.75 * var(--globe-ui-dim, 1))); }
[data-palette="night"] [data-part="minimap"] { filter: brightness(calc(0.8 * var(--globe-ui-dim, 1))); }

=== keys.json
{
  "m": "toggle minimap"
}

=== script.js
// Says when the weather or the sea changes, in words
const words = {
  sea: { calm: 'The sea is calm', smooth: 'The sea is smooth', slight: 'A slight sea', moderate: 'A moderate sea', rough: 'The sea is getting rough', high: 'High seas' },
  weather: { clear: 'The sky clears', cloudy: 'Clouds are coming in', fog: 'Fog', rain: 'Rain', snow: 'Snow', thunder: 'Thunder' },
};
const before = {};
mv.on('live', (live) => {
  for (const what of ['sea', 'weather']) {
    const now = live[what + 'State'];
    if (now && before[what] && now !== before[what]) mv.notice(words[what][now]);
    before[what] = now;
  }
});
`;
