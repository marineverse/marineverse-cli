// Copied from marineverse-frontend/src/globe3d/mods/examples/glasses.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: No reading glasses

=== layout.json
{
  "desktop": {
    "bar": ["sog", "hdg", "tws", "twa"],
    "parts": {
      "instruments": { "at": "bottom-left" },
      "camera-hint": { "hidden": true },
      "races": { "hidden": true },
      "photo": { "hidden": true },
      "minimap": { "hidden": true, "at": "left" }
    }
  },
  "phone": {
    "bar": ["sog", "hdg", "tws", "twa"],
    "parts": {
      "camera-hint": { "hidden": true },
      "races": { "hidden": true },
      "photo": { "hidden": true },
      "clock": { "hidden": true },
      "minimap": { "maxWidth": 700 }
    }
  }
}

=== style.css
/* Black on white: the most contrast there is, in full sun too */
:root {
  --globe-ui-surface: #fff;
  --globe-ui-surface-strong: #fff;
  --globe-ui-fg: #000;
  --globe-ui-muted: #000;
  --globe-ui-border: #000;
  --globe-ui-raised: #fff;
  --hud-accent: #000;
  --hud-accent-fg: #fff;
  --hud-port: #b00000;
  --hud-stbd: #006428;
  --hud-radius: 14px;
  --hud-shadow: none;
  --globe-ui-font: "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif;
  --mod-columns: 4;
  --mod-cell: 180px; /* so that an opened panel has room beside them */
  --mod-number: 78px;
  --mod-word: 20px;
}
/* White on black when the sun is low, and only a soft red at night: the eyes stay used to the dark. "bright" is as by day: there is no more contrast */
:root[data-palette="dusk"] {
  --globe-ui-surface: #000; --globe-ui-surface-strong: #000; --globe-ui-raised: #000;
  --globe-ui-fg: #ddd; --globe-ui-muted: #ddd; --globe-ui-border: #999;
  --hud-accent: #ddd; --hud-accent-fg: #000; --hud-port: #ff8a80; --hud-stbd: #5ee08a;
}
:root[data-palette="night"] {
  --globe-ui-surface: #000; --globe-ui-surface-strong: #000; --globe-ui-raised: #000;
  --globe-ui-fg: #d8402e; --globe-ui-muted: #d8402e; --globe-ui-border: #6e2018;
  --hud-accent: #b5362a; --hud-accent-fg: #000; --hud-port: #d8402e; --hud-stbd: #d8402e;
}
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * { font-family: var(--globe-ui-font) !important; }
[data-part="boat-card"], [data-part="camera"] > button, [data-part="fullscreen"], [data-part="instruments"] > *, [data-part="helm"] > *,
[data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="joystick"] > * {
  background: var(--globe-ui-surface) !important;
  border: 3px solid var(--globe-ui-border) !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}

/* ---- The four numbers ---- */
[data-bar] {
  display: grid !important;
  grid-template-columns: repeat(var(--mod-columns), var(--mod-cell));
  gap: 3px !important; /* the lines between them: the bar is black behind the cells */
  padding: 0 !important;
  background: var(--globe-ui-border) !important;
}
/* Pressing them opens all the others: no arrow needed */
[data-bar] > :last-child { display: none !important; }
[data-bar] > [data-reading] { display: block; position: relative; padding: 11px 12px 6px; background: var(--globe-ui-surface); }
/* A plain word in place of SOG, HDG, TWS and TWA */
[data-bar] > [data-reading] > span:not(:last-child) { display: none; }
[data-bar] > [data-reading]::before { display: block; font-size: var(--mod-word); font-weight: 700; line-height: 1; }
[data-bar] > [data-reading="sog"]::before { content: "SPEED"; }
[data-bar] > [data-reading="hdg"]::before { content: "HEADING"; }
[data-bar] > [data-reading="tws"]::before { content: "WIND"; }
[data-bar] > [data-reading="twa"]::before { content: "ANGLE"; }
/* Digits of one width, so that nothing jumps. Not the boldest: 6 and 8 stay open */
[data-bar] strong { min-width: 0 !important; font-size: var(--mod-number) !important; font-weight: 600 !important; letter-spacing: -0.03em; line-height: 0.95 !important; font-variant-numeric: tabular-nums lining-nums; }
/* The unit beside the word, so that the number has the whole width */
[data-bar] strong + span { position: absolute; top: 11px; right: 12px; min-width: 0 !important; font-size: var(--mod-word) !important; font-weight: 700; line-height: 1; }

/* ---- Big controls: the word, and under it how it is ---- */
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { min-height: 60px !important; gap: 7px !important; padding: 0 9px !important; }
[data-part="motor"] > span:nth-child(2), [data-part="anchor"] > span:nth-child(2), [data-part="sails"] > span:nth-child(2) { flex-direction: column; gap: 0 !important; margin: 0 !important; line-height: 1.15; }
[data-part="motor"] > span:nth-child(2) > *, [data-part="anchor"] > span:nth-child(2) > *, [data-part="sails"] > span:nth-child(2) > * { font-size: 17px !important; }
[data-part="motor"] strong + span, [data-part="anchor"] strong + span, [data-part="sails"] strong + span { display: none; } /* a dot */
[data-part="motor"] > svg:last-of-type, [data-part="anchor"] > svg:last-of-type, [data-part="sails"] > svg:last-of-type { display: none; }
[data-part="motor"] > span:last-child { height: 4px !important; bottom: 2px !important; }
[data-part="helm"] strong, [data-part="boat-card"] strong { font-size: 18px !important; }
[data-part="helm"] strong + span, [data-part="boat-card"] strong ~ * { display: none !important; }
/* The boat's own time, and nothing after it */
[data-part="clock"] small, [data-part="clock"] > div > span + span { display: none !important; }
[data-part="boat-card"] { max-width: 420px !important; }
[data-part="menu"] { border-top: 0 !important; }
[data-part="clock"] b { font-size: 20px !important; }
[data-part="helm"] > :last-child { gap: 6px; padding: 6px 8px !important; }
[data-part="camera"] > button, [data-part="fullscreen"] { min-width: 46px !important; }
[data-part="camera"] > button span { font-size: 18px; }
[data-part="camera"] kbd, [data-part="camera"] kbd ~ * { display: none !important; }
[data-part="joystick"] > * > :last-child { background: var(--globe-ui-fg) !important; box-shadow: none !important; }
[data-palette="night"] [data-part="joystick"] > * > :last-child { background: #6e2018 !important; }
[data-part="minimap"] { border: 3px solid var(--globe-ui-border) !important; }
/* Opened, all the words are bigger */
[data-part="instruments"] > [data-open] > :last-child, [data-part="instruments"] > [data-open] > :last-child * { font-size: 17px; }

/* At the bottom, and no room kept for them at the top */
[data-screen="desktop"] [data-part="instruments"] { position: absolute; right: 0; width: max-content; max-width: none !important; }
/* Opened, it ends under the boat card */
[data-screen="desktop"] [data-part="instruments"] > [data-open] > :last-child { max-height: calc(var(--hud-max-height) - 64px) !important; }
/* Big screens */
@media (min-width: 1400px) { [data-bar] { --mod-number: 94px; --mod-word: 22px; --mod-cell: 214px; } }
@media (min-width: 1700px) { [data-bar] { --mod-number: 120px; --mod-word: 26px; --mod-cell: 274px; } }
/* A tablet: two by two */
@media (max-width: 1240px) { [data-bar] { --mod-columns: 2; --mod-number: 88px; --mod-cell: 196px; } }
@media (max-width: 1000px) { [data-bar] { --mod-number: 67px; --mod-cell: 151px; } }
/* A phone upright: as wide as it is */
@media (max-width: 700px) { [data-bar] { --mod-number: 72px; --mod-word: 17px; --mod-cell: calc(50cqw - 21px); } }
/* A phone on its side: all in a row under the buttons */
@media (min-width: 701px) { [data-screen="phone"] [data-part="instruments"] { position: absolute; top: 60px; right: 0; width: max-content; max-width: none !important; } }
@media (min-width: 701px) { [data-screen="phone"] [data-bar] { --mod-columns: 4; --mod-number: 66px; --mod-word: 17px; --mod-cell: 150px; } }

[data-screen="phone"] [data-part="helm"] svg:last-child { display: none; }
[data-screen="phone"] [data-part="boat-card"] strong { font-size: 15px !important; }
/* A low view, as that of a phone in the page: script.js says so with a tile, which is only a mark and stays hidden */
[data-bar] > [data-reading="x-low"] { display: none !important; }
@media (max-width: 700px) {
  [data-bar]:has([data-reading="x-low"]) { --mod-number: 46px; --mod-word: 15px; }
  [data-bar]:has([data-reading="x-low"]) > [data-reading] { padding: 7px 10px 2px; }
  [data-bar]:has([data-reading="x-low"]) strong + span { top: 7px; }
  [data-screen="phone"]:has([data-reading="x-low"]) :is([data-part="motor"], [data-part="anchor"], [data-part="sails"]) { min-height: 48px !important; }
  [data-screen="phone"]:has([data-reading="x-low"]) :is([data-part="motor"], [data-part="anchor"], [data-part="sails"]) > span > * { font-size: 15px !important; line-height: 1; }
  /* The panel of the motor, anchor or sails needs the room of the second row */
  [data-screen="phone"]:has([data-reading="x-low"]):has(:is([data-part="motor"], [data-part="anchor"], [data-part="sails"])[aria-expanded="true"]) [data-bar] > :is([data-reading="tws"], [data-reading="twa"]) { display: none; }
}

=== keys.json
{ "m": "toggle minimap", "n": "open instruments" }

=== script.js
// The style can't ask how high the view is, so a tile tells it: see x-low in style.css
mv.on('view', ({ height }) => (height < 700 ? mv.tile('low', { label: 'Low view' }) : mv.removeTile('low')));
`;
