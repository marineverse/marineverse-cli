// Copied from marineverse-frontend/src/globe3d/mods/modGuide.mjs by scripts/copy-mods.mjs. Change it there.
import { LIVE_STATES, LIVE_VALUES } from './modLive.mjs';
import { PLACES } from './modPlaces.mjs';
import { WIDGET_PALETTES, WIDGET_READINGS, WIDGETS } from './modWidgets.mjs';
import { HELD_KEYS, MOD_PANELS, MOD_PARTS, MOD_READINGS, modToText } from './modFormat.mjs';

// What someone, or an AI, needs to know to write a mod. In English, as the website console's texts

export const KEYS_EXAMPLE = '{ "t": "tack", "g": "gybe", "1": "camera follow", "2": "camera orbit", "m": "toggle minimap" }';

export const STYLE_GUIDE = `Plain CSS. It reaches the parts of the view and what is in them:
${MOD_PARTS.map(id => `[data-part="${id}"]`).join(' ')}
Example, yellow numbers: [data-bar] strong { color: yellow; }. One reading: [data-reading="tws"]. The bar: [data-bar]. The box behind the instruments: [data-part="instruments"] > *; also when opened: [data-part="instruments"] > [data-open]. A tile of your script "vmg": [data-reading="x-vmg"].
The 3D picture, for a look: [data-picture] { filter: saturate(1.3) sepia(0.2); } It colours only the 3D picture, not what your script draws.
Colours of everything: :root { --globe-ui-surface: #102030e0; --globe-ui-surface-strong: #102030; --globe-ui-fg: #fff; --globe-ui-muted: #9ab; --globe-ui-border: #fff3; --hud-accent: #4fa8e8; --hud-radius: 12px; }
Phone and desktop: @media (max-width: 700px) { ... }. The width is that of the 3D view. Or by the layout in use: [data-screen="phone"] [data-part="helm"] { ... }.
Day and night, as the person chose or by the sun: :root[data-palette="night"] { --globe-ui-fg: #ff5a4a; } and [data-palette="night"] [data-part="helm"] { ... }; also "day", "dusk", "bright" (for sunlight on the screen). Name none and the page dims your mod at night by itself. A filter of your own on a part keeps the person's dimmer with filter: brightness(calc(0.7 * var(--globe-ui-dim, 1))).
What goes on around the boat, for looks that change with it. In words, on the view: ${Object.entries(LIVE_STATES).map(([name, states]) => `[data-live-${name}="${states.join('|')}"]`).join(' ')}: [data-live-sea="rough"] [data-part="helm"] { ... }, :root[data-live-weather="rain"] { ... }, [data-live-daylight="dusk"] [data-picture] { filter: ... }.
The nearest port by its name: [data-live-port="port-of-sydney"]. Your themes: [data-theme="racing"] [data-part="helm"] { ... }, :root[data-theme="racing"] { ... }.
As numbers without unit, for calc(): ${LIVE_VALUES.map(name => `--live-${name}`).join(' ')}. Knots, metres, degrees, percent, nautical miles; land and port are how far off they are; hour is the ship's clock at the boat and my-hour the person's own, 0 to 24; sun is its height in degrees, below 0 at night. Give a value for when it isn't known: opacity: calc(var(--live-wind, 0) / 40); rotate: calc(var(--live-wind-angle, 0) * 1deg).
Some sizes and places are set in the page itself, so they need !important.
With a var() in it, write border as border-width, border-style and border-color: browsers lose "border: 3px solid var(--x)" when the same rule changes one side of it.
How the parts are built, to style them without guessing:
  boat-card, clock: [data-part] with buttons, <strong> the boat's name. camera: [data-part] > button > svg, span, kbd. photo, fullscreen: a button itself.
  motor, anchor, sails: a button itself: svg, span > strong (name) + span (state), svg; opened it has [aria-expanded="true"]. Their opened panels, [data-part="panel"], follow the :root colours.
  helm: [data-part] > button or div: svg, span > strong + span. joystick: [data-part] > div > the knob and its track.
  instruments: [data-part] > div (the box, [data-open] when opened) > button[data-bar] > span[data-reading] > span (label), span > strong (number) + span (unit); opened, rows [data-reading] below it.
  minimap: [data-state="collapsed|expanded|enlarged"]. Pressed and chosen buttons have [aria-pressed="true"] or [aria-checked="true"].
More :root variables: --globe-ui-font, --globe-ui-font-mono (the numbers), --globe-ui-raised (buttons in panels), --hud-accent-fg (text on the accent), --hud-shadow.
Fonts: only those on the person's device, so give a list: ui-rounded, ui-serif, ui-monospace, Georgia, "Bradley Hand", "Segoe Print", cursive.
The opened Motor, Anchor, Sails or steering panel: [data-part="panel"]. The boat's menu, while it is open: [data-part="menu-panel"]; the button that opens it: [data-part="menu"].
The Mod button always stays as it is.
Images: background: var(--image-wood) uses "wood" of images.json. Left out: anything that loads by itself (url(), @import, @font-face).`;

export const KEYS_GUIDE = `A key and what it does: ${KEYS_EXAMPLE}
Keys: a letter, a digit, - = [ ] ; ' , . / \\\\, "space", "arrowup", and "shift+t". They come before the view's own keys. "" takes a key away.
Sail: tack, gybe, raise-sails, lower-sails, set-sails --main 0.5 --jib 1, set-heading 270, set-wind-angle 45, start-motor, stop-motor, set-throttle 0.5, drop-anchor, retrieve-anchor, set-steering compass|wind|destination
Hold: ${Object.keys(HELD_KEYS).join(', ')}
View: camera follow|first-person|orbit, fullscreen, show|hide|toggle <part>, open ${Object.keys(MOD_PANELS).join('|')}
Parts: ${MOD_PARTS.join(', ')}. The motor, anchor and sails parts and the joystick, and the logbook in the menu, are there only for the boat's skipper and crew.
Themes: "1": "theme clean", "2": "theme racing", "0": "theme none" (the usual look), "n": "theme next" (the next one of layout.json).
Your script: "script lap" calls mv.on('lap', ...).
Shift+M always turns the mod on or off.`;

export const SCRIPT_GUIDE = `JavaScript that is told of new data and of every frame, as in a game engine.
mv.on('frame', ({ ctx, width, height, dt, time, boat, camera, photo }) => { ... })  draw every frame, over the 3D picture and under the controls: ctx is an empty 2D canvas in CSS pixels, dt and time are seconds, boat's numbers glide between readings. camera can be null in the first frames: { mode: 'follow' | 'first-person' | 'orbit', bearing (compass), pitch (degrees up), fov (of the height, in degrees), horizon (its place down the picture, 0 to 1) }. photo: true in the photo view: what you draw is also in saved photos, so you may leave out what belongs to sailing. Something at compass bearing b is at x = width / 2 + Math.tan((b - camera.bearing) * Math.PI / 180) * height / (2 * Math.tan(camera.fov * Math.PI / 360))
mv.on('boat', boat => { ... })        up to 5 times a second: { name, hdg, stw, cog, sog, awa, aws, twa, tws, twd, currentTo, currentKnots, landNm, portNm, port (the nearest one's name), inPort (true or false), waypoint: { kind, name, bearing, nm }, sails: { main, jib }, motor: { on, throttle, battery }, anchor: { depth, rode } in metres, helm, lat, lng }. Degrees, knots, nautical miles; awa and twa are negative to port; null when not known
mv.on('weather', weather => { ... })  when it changes: { windKnots, windFrom, gustKnots, waveMetres, waveFrom, temperature, pressure, visibilityMetres, cloudPercent, code (WMO), daylight: 'day' | 'dusk' | 'night' }
mv.on('nearby', boats => { ... })     when it changes: [{ name, lat, lng, heading, knots }]
mv.on('race', race => { ... })        when it changes: the race the boat sails, else its next one, as on the map, or null: { name, startTime, state: 'registered' | 'racing' | 'finished' | 'dnf' | 'dns', place (now, while racing), finishNm, finishTime, advice (what to do to start, as a sentence, or null), marks: [{ name, kind: 'mark' | 'gate' | 'waypoint', lat, lng, line: a gate's two ends or null, state: 'passed' | 'next' | 'locked', passed }], startLine and finishLine: [{ lat, lng }, { lat, lng }] or null, start and finish: { lat, lng } or null, next: { kind: 'start' | 'mark' | 'finish', name, bearing, nm } or null }
mv.on('races', races => { ... })      the same for all races the boat is in or signed up for
mv.on('stats', stats => { ... })      once loaded: { totalNm, motorNm, yearNm, monthNm }, under sail but for motorNm; this year and month so far
mv.on('ports', ports => { ... })      once loaded: { count: different ports visited, last: up to 10 [{ name, event: 'arrival' | 'departure', at }] }, the latest first
mv.on('passages', passages => { ... })  once loaded: up to 10, the latest first [{ from, to, departed, arrived, hours, nm }]
mv.on('seas', seas => { ... })        once loaded: the names of the seas and oceans sailed
mv.on('forecast', hours => { ... })   when it changes: the next hours [{ time, windKnots, windFrom, gustKnots, waveMetres, pressure, temperature }]
mv.on('viewer', viewer => { ... })    who looks: 'skipper', 'crew' or 'spectator'
mv.free({ width: 180, height: 90, near: 'bottom' })  the free spot of that size nearest to there: { x, y }, or null when there is no room, as often on a phone: then draw it smaller or not at all. It keeps clear of the controls and of the boat in the picture, not of what you have drawn yourself. Ask in every frame, before you draw anything that must not lie under a button. near: ${PLACES.join(', ')}. avoid: [{ left, top, width, height }] for what you have drawn yourself
mv.parts  where the controls are now, and "boat", about where the boat is in the picture: { minimap: { left, top, width, height }, ... }
mv.on('view', ({ width, height }) => { ... })  the view's size. mv.on('lap', () => { ... })  a shortcut "script lap"
mv.images.wood is "wood" of images.json, for ctx.drawImage, once mv.on('images', () => { ... }) has come.
mv.on('live', live => { ... })  what the CSS has as --live-... and data-live-...: live.wind, live.hour, live['wind-angle'], live.seaState, live.weatherState, live.daylightState, live.boatState, live.regionState, live.climateState, live.placeState
mv.palette  'day', 'dusk', 'night' or 'bright': the colours of the view now, as the person chose or by the sun; mv.on('palette', palette => { ... }). mv.brightness is what they chose, 'auto' or one of these, and mv.dim their dimmer, 0.4 to 1. What you draw is dimmed by it already. A mod that names no palette, here or in style.css, is dimmed by the page at dusk and at night; one that does has to be dark at night itself.
mv.boat, mv.weather, mv.nearby, mv.race, mv.races, mv.stats, mv.ports, mv.passages, mv.seas, mv.forecast, mv.viewer, mv.view hold the latest. Times are ISO texts in UTC.
mv.tile('vmg', { label: 'VMG', value: '4.2', unit: 'kt', color: '#7fe0a0' })  a readout at the end of the bar (up to 8); it needs nothing in layout.json. mv.removeTile('vmg')
mv.button('tack', { label: 'TACK', near: 'bottom-left', command: 'tack' })  a real button to press or touch (up to 4), placed by the page where there is room; command as in keys.json, or none: then mv.on('tack', () => { ... }) is told. One that sails the boat shows its command. mv.removeButton('tack')
mv.area('close', { left, top, width, height, label: 'Close' })  makes a place of your own drawing clickable (up to 20), in pixels of the view: mv.on('close', () => { ... }) is told. Say it again when it moves. It lies under the view's controls. mv.removeArea('close')
mv.on('theme', name => { ... })  the theme was changed, null for the usual look; mv.theme has it. await mv.command('theme racing') changes it, also by itself: say in port, or when a race starts
mv.store({ best: 7.2 })  a small notebook, up to 10 KB, kept in this browser only; mv.stored is what was kept before this visit, mv.on('stored', notes => { ... }) when it is there
mv.notice('Text')  a short message. await mv.command('hide minimap')  as in keys.json; sailing commands only if the person allows it
There is no page, no network and no storage: only plain JavaScript.`;

export const IMAGES_GUIDE = `Names and addresses, up to 12: { "wood": "https://example.com/wood.png" }. PNG, JPEG, WebP, AVIF or GIF, up to 4096 pixels, or a data:image/...;base64 address. Or draw it yourself as SVG text: { "frame": "<svg viewBox='0 0 100 100' width='200' height='200'><path d='...'/></svg>" }, with single quotes. Only: g, defs, title, desc, path, rect, circle, ellipse, line, polyline, polygon, text, tspan, linearGradient, radialGradient, stop, pattern; no style=, filters, masks, clip paths, markers, dashes, links, use, images or comments. Good for borders, dials and patterns.
The site has to let other sites read the image (CORS), as GitHub (raw.githubusercontent.com) and most image CDNs do. The address must be the image's own: one that sends on to another (github.com/.../raw/...) is not followed. All together may have 24 million pixels.
In style.css: background: var(--image-wood). In script.js: ctx.drawImage(mv.images.wood, 0, 0).
The person allows each site once.`;

export const LAYOUT_GUIDE = `{ "desktop": screen, "phone": screen }, phone being a view up to 700 px wide, or up to 500 px high as a phone on its side. A screen:
{ "bar": [readings always shown, in order], "details": [readings shown after a click; all when left out], "sizes": { "sog": 1.5 }, "parts": { "minimap": { "hidden": true }, "instruments": { "size": 1.4, "at": "bottom", "move": [0, -10] } } }
Readings: ${MOD_READINGS.join(', ')}
Parts: ${MOD_PARTS.join(', ')}. size 0.5 to 3. minWidth, maxWidth: the part shows only while the view is that wide, in pixels: { "minimap": { "minWidth": 900 } }. at: ${PLACES.join(', ')}: the part sticks there in every size of the view, 16 pixels from the edges, and move is pixels right and down from it. Without at, a part is where it normally is, and move counts from there: boat-card and camera top left and middle, instruments top right, minimap bottom left, the rest bottom right. A bigger part pushes its neighbours.
Themes: one mod can have several looks, up to 8, for a shortcut or a button "theme racing": { "desktop": ..., "phone": ..., "themes": { "racing": { "desktop": { "bar": ["sog", "twa"], "parts": { "minimap": { "hidden": true }, "helm": {} } } } } }. A theme says only what is other than usual; a part it names is just as it says, {} being the view's own. Colours and all else: [data-theme="racing"] in style.css.
Phones: there is little room. The boat card and buttons are on top, under them the bar (3 readings fit), at the bottom the closed minimap's button on the left, the helm in the middle, and for the crew Motor, Anchor, Sails and the joystick on the right. Leave these where they are, don't enlarge them, and check your mod with the Phone switch of the editor.`;

const kind = options => Object.entries(options).map(([name, value]) => `${name} (${Array.isArray(value) ? value.join('|') : value})`).join(', ') || 'nothing';
export const WIDGETS_GUIDE = `Ready-made ship's instruments, from OpenBridge: { "compass": { "use": "compass", "at": "bottom", "size": 220 }, "wind": { "use": "gauge", "at": "top-left", "size": 160, "move": [0, 90], "bind": "tws", "set": { "maxValue": 40 } } }
Up to 12, each with a name of your own. They follow the boat by themselves; you need no script. A press opens the view's panel for what one shows: Motor, Sails, Anchor, steering, or the instruments. Where one would lie over a control, the boat or another one, it goes where there is room, smaller if need be, or is left out, unless layout.json has an "at" for it.
at: ${PLACES.join(', ')} of the view: they stick there in every size of the view. move: pixels right and down from there. size: the width in pixels, 40 to 900. label: a short text at the bottom of it; gauges show what feeds them unless you say otherwise. palette: ${WIDGET_PALETTES.join(', ')}; normally that of the view.
bind: what feeds it, for all but the main value { "windSpeed": "windForce" }: ${Object.keys(WIDGET_READINGS).join(', ')}, or "x-vmg", the tile "vmg" of your script.
Each is a part, "widget-compass": layout.json hides, sizes and moves it for phone and desktop, style.css has [data-part="widget-compass"], keys.json "toggle widget-compass". They have no background: add one in style.css where they are hard to read.
A gauge has up to 100 ticks: with a big maxValue also set its intervals.
"use", what it shows, and what "set" can hold:
${Object.entries(WIDGETS).map(([use, { about, main, options, bind }]) => `- ${use}: ${about}. bind: ${Object.keys(bind).map(name => (name === main ? `${name} (main, ${[bind[name]].flat()[0]})` : name)).join(', ')}. set: ${kind(options)}`).join('\n')}`;

export const PICTURE_GUIDE = `The whole picture, as in a photo editor: sea, sky, boats and land, not the controls. {"temperature": 25, "contrast": 15}. Leave out what stays as it is. It works by itself, and over a shader's screen().
From -100 to 100: temperature (100 is warm), tint (-100 green, 100 magenta), brightness, contrast, highlights and shadows (lighter or darker there), whites and blacks (the ends), vibrance (colours that are weak), saturation (-100 is black and white), vignette (100 dark corners, -100 white ones).
A part of the picture can have values of its own, "sky" (with birds), "sea" (with dolphins and whales), "boats" or "land" (with piers and buildings): {"contrast": 10, "sky": {"temperature": 40}, "boats": {"saturation": 20}}. What a part doesn't name is as in the whole picture.
From 0 to 100: fade (washed-out blacks, as old film), grain, invert (100 is a negative), strength (of screen() in the shader, usually 100; less mixes in the picture as it was).
Where to start: warm evening {"temperature": 35, "contrast": 10, "shadows": 15, "vibrance": 25}; old film {"fade": 45, "grain": 35, "saturation": -30, "temperature": 20, "vignette": 35}; drama {"contrast": 40, "shadows": -20, "highlights": 20, "saturation": -15, "vignette": 45}; black and white {"saturation": -100, "contrast": 30, "grain": 25}. Most looks need no more than 15 to 40.`;

export const SHADER_GUIDE = `Your own water and sky, as functions that say the colour of a pixel. shader.wgsl runs on WebGPU, which most people have; shader.glsl on WebGL 2. One of them is enough, with both it looks the same everywhere. They are used while you type; a mistake is shown with its line, and the shader before it stays.
We move the waves and the boat floats on them, so a mod can't change their shape: it gets them, and answers with a colour (linear, 0 to 1, brighter for light), before fog. Write any of these three, and as many functions and constants of your own as you like:
WGSL: fn water(w: Water, n: Now) -> vec3f { ... }    fn sky(s: Sky, n: Now) -> vec3f { ... }
GLSL: vec3 water(Water w, Now n) { ... }             vec3 sky(Sky s, Now n) { ... }
The third is for the whole finished picture, with boats and land, but not the controls and the map, which lie over it: fn screen(p: Screen, n: Now) -> vec3f, or vec3 screen(Screen p, Now n).
water() colours both waters: the ocean with waves, and the flat water in harbours, where height and crest are about 0.
Water: place (metres, east and south of a point near the boat, for patterns), rest (the same place on a sea without waves: patterns laid on it ride the waves), height (metres), normal (of the wave alone, straight up on flat water), crest (how much the water is pressed together, highest where waves break), foam and wake (0 to 1; 0 near land, where the wake is drawn by itself), far (metres from the eye), view (from the water to the eye), sunlight (its colour), shadow (0 in shadow, 1 in light), mirror (what the water reflects here), ripples (the normal of the small waves, y is up), bubbles (our texture of foam), ours (the colour as MarineVerse has it)
Sky: way (from the eye; way.y is up, from 0), cloud (0 to 1) and clouds (their colour) as we have them, clear (the sky without them), ours (all of it, without the flash of lightning: draw that yourself with n.flash). The stars and the moon are drawn over it. The sea and the fog take their colours from your sky.
Now: time (seconds), wind (knots), waves (metres), rain, snow, cover (clouds), gray, daylight, moonlight, flash (lightning), all 0 to 1; strike (another number for each lightning), windWay (where the wind blows to), sun and moon (the ways to them; below the horizon y is negative)
Screen: at (0 to 1, from the top left), size (in pixels), color (this pixel as it is shown), far (metres, 0 when not known), sky, sea, boats and land (1 where that is, else 0, to treat them differently). Only in screen(): picture(at), the picture somewhere else, up to 32 times for a pixel: to bend, blur, ripple or pixelate it. The picture styles among the examples (Manga, Watercolour, Pixels and others) are written this way.
Also there: hash(vec2) and noise(vec2), 0 to 1, and skyAt(way, n), your own sky in a direction, for reflections: skyAt(reflect(-w.view, w.normal), n).
Another style for a part of the picture: a line "// == sky", "// == sea", "// == boats" or "// == land" starts what is for that part alone, up to the next such line: a screen() of its own, with functions, constants and sliders of its own, whose names may be the same as elsewhere. The part sea can have a water(), and the part sky a sky(), as well. What stands before the first of these lines is for the rest of the picture. A part that should stay as it is: screen() that returns p.color.
Sliders: a constant with a note becomes a slider in the editor, so the person can tune the look without you. Give a look two to four of them, with a usual value that is good already:
WGSL: const BRUSH = 1.0; // slider 0.4 to 2.5: Brush size        GLSL: const float BRUSH = 1.0; // slider 0.4 to 2.5: Brush size
The same name, range and words in both files, as one slider moves both. The person's own setting is the number in the text: keep it when you change something else. Not as the end of a loop.
Loops only as for (int i = 0; i < 8; i++) { ... } with a number or a const of yours, no while, no recursion, no textures, no #. Outside of functions only constants. Water covers most of the screen: a few noise() calls are fine, clouds computed again in every reflection are slow. A shader that is too slow is switched off.
Porting a look from elsewhere: its colours, light and foam go here, its wave functions are dropped, as w.normal and w.height have ours. Mind its licence.
Start small, with ours: WGSL  fn water(w: Water, n: Now) -> vec3f { return mix(w.ours, vec3f(0.0, 0.3, 0.35), 0.5); }`;

// Each file's own, for the editor and for "mod guide style"
export const GUIDES = { layout: LAYOUT_GUIDE, style: STYLE_GUIDE, keys: KEYS_GUIDE, script: SCRIPT_GUIDE, images: IMAGES_GUIDE, widgets: WIDGETS_GUIDE, picture: PICTURE_GUIDE, shader: SHADER_GUIDE };

// problems: what is wrong with it now, to be put right
export const forAi = (mod, problems = []) => `Help me change my mod of the MarineVerse 3D sailing view. A mod is one text with up to nine files, each after a line "=== name". Answer with only the files you changed, each one whole, in one code block in this same format, without the line "MarineVerse mod 1: ..." (with that line it replaces the whole mod). I paste it back. Ask me first what I want if I haven't said it below. For how the picture looks, try picture.json first, then the sliders of a shader, then a shader of your own. Small steps: tell me in a sentence what you changed and what I could turn next.

${Object.entries(GUIDES).map(([name, text]) => `== ${name}\n${text}`).join('\n\n')}

== My mod now

${modToText(mod)}
${problems.length ? `== What is wrong with it now\n\n${problems.join('\n')}\n\n` : ''}== What I want

`;
