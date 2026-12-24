// Copied from marineverse-frontend/src/globe3d/mods/modGuide.mjs by scripts/copy-mods.mjs. Change it there.
import { PLACES } from './modPlaces.mjs';
import { WIDGET_PALETTES, WIDGET_READINGS, WIDGETS } from './modWidgets.mjs';
import { HELD_KEYS, MOD_PANELS, MOD_PARTS, MOD_READINGS, modToText } from './modFormat.mjs';

// What someone, or an AI, needs to know to write a mod. In English, as the website console's texts

export const KEYS_EXAMPLE = '{ "t": "tack", "g": "gybe", "1": "camera follow", "2": "camera orbit", "m": "toggle minimap" }';

export const STYLE_GUIDE = `Plain CSS. It reaches the parts of the view and what is in them:
${MOD_PARTS.map(id => `[data-part="${id}"]`).join(' ')}
Example, yellow numbers: [data-bar] strong { color: yellow; }. One reading: [data-reading="tws"]. The bar: [data-bar]. The box behind the instruments: [data-part="instruments"] > *; also when opened: [data-part="instruments"] > [data-open]. A tile of your script "vmg": [data-reading="x-vmg"].
The 3D picture, for a look: [data-picture] { filter: saturate(1.3) sepia(0.2); }
Colours of everything: :root { --globe-ui-surface: #102030e0; --globe-ui-surface-strong: #102030; --globe-ui-fg: #fff; --globe-ui-muted: #9ab; --globe-ui-border: #fff3; --hud-accent: #4fa8e8; --hud-radius: 12px; }
Phone and desktop: @media (max-width: 700px) { ... }. The width is that of the 3D view.
Some sizes and places are set in the page itself, so they need !important.
Fonts: only those on the person's device, so give a list: ui-rounded, ui-serif, ui-monospace, Georgia, "Bradley Hand", "Segoe Print", cursive.
The Mod button always stays as it is.
Images: background: var(--image-wood) uses "wood" of images.json. Left out: anything that loads by itself (url(), @import, @font-face).`;

export const KEYS_GUIDE = `A key and what it does: ${KEYS_EXAMPLE}
Keys: a letter, a digit, - = [ ] ; ' , . / \\\\, "space", "arrowup", and "shift+t". They come before the view's own keys. "" takes a key away.
Sail: tack, gybe, raise-sails, lower-sails, set-sails --main 0.5 --jib 1, set-heading 270, set-wind-angle 45, start-motor, stop-motor, set-throttle 0.5, drop-anchor, retrieve-anchor, set-steering compass|wind|destination
Hold: ${Object.keys(HELD_KEYS).join(', ')}
View: camera follow|first-person|orbit, fullscreen, show|hide|toggle <part>, open ${Object.keys(MOD_PANELS).join('|')}
Parts: ${MOD_PARTS.join(', ')}. The motor, anchor and sails parts and the joystick are there only for the boat's skipper and crew.
Your script: "script lap" calls mv.on('lap', ...).
Shift+M always turns the mod on or off.`;

export const SCRIPT_GUIDE = `JavaScript that is told of new data and of every frame, as in a game engine.
mv.on('frame', ({ ctx, width, height, dt, time, boat, camera, photo }) => { ... })  draw every frame, over the 3D picture and under the controls: ctx is an empty 2D canvas in CSS pixels, dt and time are seconds, boat's numbers glide between readings. camera: { mode: 'follow' | 'first-person' | 'orbit', bearing (compass), pitch (degrees up), fov (of the height, in degrees), horizon (its place down the picture, 0 to 1) }. photo: true in the photo view: what you draw is also in saved photos, so you may leave out what belongs to sailing. Something at compass bearing b is at x = width / 2 + Math.tan((b - camera.bearing) * Math.PI / 180) * height / (2 * Math.tan(camera.fov * Math.PI / 360))
mv.on('boat', boat => { ... })        up to 5 times a second: { hdg, stw, cog, sog, awa, aws, twa, tws, twd, currentTo, currentKnots, landNm, portNm, port, waypoint: { kind, name, bearing, nm }, sails: { main, jib }, motor: { on, throttle, battery }, anchor: { depth, rode }, helm, lat, lng }. Degrees, knots, nautical miles; awa and twa are negative to port; null when not known
mv.on('weather', weather => { ... })  when it changes: { windKnots, windFrom, gustKnots, waveMetres, waveFrom, temperature, pressure, visibilityMetres, cloudPercent, code (WMO), daylight: 'day' | 'dusk' | 'night' }
mv.on('nearby', boats => { ... })     when it changes: [{ name, lat, lng, heading, knots }]
mv.on('race', race => { ... })        when it changes: null or { name, startTime, state }
mv.free({ width: 180, height: 90, near: 'bottom' })  the free spot of that size nearest to there: { x, y }, or null when there is no room, as often on a phone: then draw it smaller or not at all. Ask in every frame, before you draw anything that must not lie under a button. near: ${PLACES.join(', ')}
mv.parts  where the controls are now: { minimap: { left, top, width, height }, ... }
mv.on('view', ({ width, height }) => { ... })  the view's size. mv.on('lap', () => { ... })  a shortcut "script lap"
mv.images.wood is "wood" of images.json, for ctx.drawImage, once mv.on('images', () => { ... }) has come.
mv.boat, mv.weather, mv.nearby, mv.race, mv.view hold the latest.
mv.tile('vmg', { label: 'VMG', value: '4.2', unit: 'kt', color: '#7fe0a0' })  a readout in the bar (up to 8). mv.removeTile('vmg')
mv.notice('Text')  a short message. await mv.command('hide minimap')  as in keys.json; sailing commands only if the person allows it
There is no page, no network and no storage: only plain JavaScript.`;

export const IMAGES_GUIDE = `Names and addresses, up to 12: { "wood": "https://example.com/wood.png" }. PNG, JPEG, WebP, AVIF or GIF, up to 4096 pixels, or a data:image/...;base64 address.
The site has to let other sites read the image (CORS), as GitHub (raw.githubusercontent.com) and most image CDNs do.
In style.css: background: var(--image-wood). In script.js: ctx.drawImage(mv.images.wood, 0, 0).
The person allows each site once.`;

export const LAYOUT_GUIDE = `{ "desktop": screen, "phone": screen }, phone being a view up to 700 px wide. A screen:
{ "bar": [readings always shown, in order], "details": [readings shown after a click], "sizes": { "sog": 1.5 }, "parts": { "minimap": { "hidden": true }, "instruments": { "size": 1.4, "at": "bottom", "move": [0, -10] } } }
Readings: ${MOD_READINGS.join(', ')}
Parts: ${MOD_PARTS.join(', ')}. size 0.5 to 3. minWidth, maxWidth: the part shows only while the view is that wide, in pixels: { "minimap": { "minWidth": 900 } }. at: ${PLACES.join(', ')}: the part sticks there in every size of the view, 16 pixels from the edges, and move is pixels right and down from it. Without at, a part is where it normally is, and move counts from there: boat-card and camera top left and middle, instruments top right, minimap bottom left, the rest bottom right. A bigger part pushes its neighbours.
Phones: there is little room. The boat card and buttons are on top, under them the bar (3 readings fit), at the bottom the closed minimap's button on the left, the helm in the middle, and for the crew Motor, Anchor, Sails and the joystick on the right. Leave these where they are, don't enlarge them, and check your mod with the Phone switch of the editor.`;

const kind = options => Object.entries(options).map(([name, value]) => `${name} (${Array.isArray(value) ? value.join('|') : value})`).join(', ') || 'nothing';
export const WIDGETS_GUIDE = `Ready-made ship's instruments, from OpenBridge: { "compass": { "use": "compass", "at": "bottom", "size": 220 }, "wind": { "use": "gauge", "at": "top-left", "size": 160, "move": [0, 90], "bind": "tws", "set": { "maxValue": 40 } } }
Up to 12, each with a name of your own. They follow the boat by themselves; you need no script. On a phone they go where there is room, smaller if need be, or are left out, unless layout.json has an "at" for them under "phone".
at: ${PLACES.join(', ')} of the view: they stick there in every size of the view. move: pixels right and down from there. size: the width in pixels, 40 to 900. label: a short text at the bottom of it; gauges show what feeds them unless you say otherwise. palette: ${WIDGET_PALETTES.join(', ')}; normally that of the view.
bind: what feeds it, for all but the main value { "windSpeed": "windForce" }: ${Object.keys(WIDGET_READINGS).join(', ')}, or "x-vmg", the tile "vmg" of your script.
Each is a part, "widget-compass": layout.json hides, sizes and moves it for phone and desktop, style.css has [data-part="widget-compass"], keys.json "toggle widget-compass". They have no background: add one in style.css where they are hard to read.
"use", what it shows, and what "set" can hold:
${Object.entries(WIDGETS).map(([use, { about, main, options, bind }]) => `- ${use}: ${about}. bind: ${Object.keys(bind).map(name => (name === main ? `${name} (main, ${[bind[name]].flat()[0]})` : name)).join(', ')}. set: ${kind(options)}`).join('\n')}`;

// Each file's own, for the editor and for "mod guide style"
export const GUIDES = { layout: LAYOUT_GUIDE, style: STYLE_GUIDE, keys: KEYS_GUIDE, script: SCRIPT_GUIDE, images: IMAGES_GUIDE, widgets: WIDGETS_GUIDE };

// problems: what is wrong with it now, to be put right
export const forAi = (mod, problems = []) => `Help me change my mod of the MarineVerse 3D sailing view. A mod is one text with up to six files, each after a line "=== name". Answer with only the files you changed, each one whole, in one code block in this same format, without the line "MarineVerse mod 1: ..." (with that line it replaces the whole mod). I paste it back. Ask me first what I want if I haven't said it below.

${Object.entries(GUIDES).map(([name, text]) => `== ${name}\n${text}`).join('\n\n')}

== My mod now

${modToText(mod)}
${problems.length ? `== What is wrong with it now\n\n${problems.join('\n')}\n\n` : ''}== What I want

`;
