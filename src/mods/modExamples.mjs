// Copied from marineverse-frontend/src/globe3d/mods/modExamples.mjs by scripts/copy-mods.mjs. Change it there.
import { modFromText } from './modFormat.mjs';
import adventure from './examples/adventure.mjs';
import agihumans from './examples/agihumans.mjs';
import agillms from './examples/agillms.mjs';
import anime from './examples/anime.mjs';
import animesky from './examples/animesky.mjs';
import atlantic from './examples/atlantic.mjs';
import aurora from './examples/aurora.mjs';
import bosskey from './examples/bosskey.mjs';
import bridge from './examples/bridge.mjs';
import cartoon from './examples/cartoon.mjs';
import chart from './examples/chart.mjs';
import christmas from './examples/christmas.mjs';
import cinema from './examples/cinema.mjs';
import classic from './examples/classic.mjs';
import comic from './examples/comic.mjs';
import commander from './examples/commander.mjs';
import cozy from './examples/cozy.mjs';
import desktop2001 from './examples/desktop2001.mjs';
import eighties from './examples/eighties.mjs';
import flightsim from './examples/flightsim.mjs';
import frosted from './examples/frosted.mjs';
import galaxy from './examples/galaxy.mjs';
import gaming from './examples/gaming.mjs';
import glasses from './examples/glasses.mjs';
import glownight from './examples/glownight.mjs';
import glowsea from './examples/glowsea.mjs';
import gold from './examples/gold.mjs';
import greatwave from './examples/greatwave.mjs';
import helm from './examples/helm.mjs';
import impressionist from './examples/impressionist.mjs';
import jet from './examples/jet.mjs';
import lagoon from './examples/lagoon.mjs';
import lcd from './examples/lcd.mjs';
import manga from './examples/manga.mjs';
import mangasea from './examples/mangasea.mjs';
import minimal from './examples/minimal.mjs';
import nineties from './examples/nineties.mjs';
import noughties from './examples/noughties.mjs';
import openbridge from './examples/openbridge.mjs';
import painted from './examples/painted.mjs';
import pencil from './examples/pencil.mjs';
import pirate from './examples/pirate.mjs';
import pixels from './examples/pixels.mjs';
import race from './examples/race.mjs';
import radar from './examples/radar.mjs';
import regatta from './examples/regatta.mjs';
import retro from './examples/retro.mjs';
import scifi from './examples/scifi.mjs';
import starry from './examples/starry.mjs';
import storybook from './examples/storybook.mjs';
import teletext from './examples/teletext.mjs';
import tens from './examples/tens.mjs';
import traveller from './examples/traveller.mjs';
import twenties from './examples/twenties.mjs';
import watercolour from './examples/watercolour.mjs';
import weather from './examples/weather.mjs';
import woodblock from './examples/woodblock.mjs';

// What to start from: whole mods, each as its text in examples/, and for each file a few of its own. group: what kind of look it is, and label: its name, where it has one, both keys in GlobeMods. Those of the files are code, so in English

const HORIZON_SCRIPT = `// Compass bearings on the real horizon, where the camera looks, and where the wind comes from
mv.on('frame', ({ ctx, width, height, boat, camera }) => {
  if (!camera) return;
  const y = camera.horizon * height;
  const scale = height / (2 * Math.tan(camera.fov * Math.PI / 360));
  const mark = (bearing, text, color, size) => {
    const off = (bearing - camera.bearing + 540) % 360 - 180;
    if (Math.abs(off) > 75) return;
    const x = width / 2 + Math.tan(off * Math.PI / 180) * scale;
    ctx.fillStyle = color;
    ctx.fillRect(x - 0.5, y - size, 1, size);
    ctx.fillText(text, x, y - size - 4);
  };
  ctx.textAlign = 'center';
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 4;
  ctx.font = '600 12px sans-serif';
  for (let at = 0; at < 360; at += 15) mark(at, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[at] ?? at, '#ffffff', at % 90 ? 7 : 12);
  if (boat && boat.twd !== null) mark(boat.twd, 'WIND ' + Math.round(boat.tws ?? 0) + ' kt', '#ffd166', 34);
});
`;

const WIND_SCRIPT = `// Says when the wind shifts by 10 degrees or a stronger gust is forecast
let settled = null;
let gust = null;
mv.on('boat', ({ twd }) => {
  if (twd === null) return;
  settled ??= twd;
  const shift = (twd - settled + 540) % 360 - 180;
  if (Math.abs(shift) < 10) return;
  mv.notice('Wind shift: ' + Math.abs(Math.round(shift)) + '° ' + (shift > 0 ? 'right' : 'left'));
  settled = twd;
});
mv.on('weather', ({ gustKnots }) => {
  if (gust !== null && gustKnots > gust + 3) mv.notice('Gusts up to ' + Math.round(gustKnots) + ' kt');
  gust = gustKnots;
});
`;

const COMPASS_SCRIPT = `// A compass tape along the bottom, drawn on every frame. The green mark is where the wind comes from
const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
const pixels = 5; // for a degree

mv.on('frame', ({ ctx, boat }) => {
  if (!boat || boat.hdg === null) return;
  // The widest that has room, clear of the buttons. On a phone that can be none
  let half = 320;
  let spot = null;
  while (half >= 70 && !(spot = mv.free({ width: half * 2, height: 52, near: 'bottom' }))) half -= 50;
  if (!spot) return;
  const middle = spot.x + half;
  const top = spot.y + 5;
  ctx.fillStyle = 'rgba(8, 18, 28, 0.6)';
  ctx.beginPath();
  ctx.roundRect(middle - half, top, half * 2, 46, 10);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.textAlign = 'center';
  ctx.strokeStyle = ctx.fillStyle = '#e8f1f7';
  const from = Math.floor((boat.hdg - half / pixels) / 5) * 5;
  for (let at = from; at < boat.hdg + half / pixels + 5; at += 5) {
    const x = middle + (at - boat.hdg) * pixels;
    const degrees = (at + 360) % 360;
    ctx.globalAlpha = 1 - Math.abs(x - middle) / half * 0.8;
    ctx.fillRect(x - 0.5, top, 1, at % 15 ? 6 : 11);
    ctx.font = names[degrees] ? '700 15px sans-serif' : '11px sans-serif';
    if (names[degrees] || at % 15 === 0) ctx.fillText(names[degrees] ?? degrees, x, top + 31);
  }
  ctx.globalAlpha = 1;
  if (boat.twd !== null) {
    const x = middle + ((boat.twd - boat.hdg + 540) % 360 - 180) * pixels;
    ctx.fillStyle = '#5fe08a';
    ctx.beginPath();
    ctx.moveTo(x - 7, top + 46);
    ctx.lineTo(x + 7, top + 46);
    ctx.lineTo(x, top + 36);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ff6b57';
  ctx.fillRect(middle - 1, top - 5, 2, 18);
});
`;

const AMBER_STYLE = ':root {\n  --globe-ui-surface: #1a0d04e6;\n  --globe-ui-surface-strong: #1a0d04;\n  --globe-ui-fg: #ffb454;\n  --globe-ui-muted: #b07a3a;\n  --globe-ui-border: #ffb45455;\n  --hud-accent: #ff8a3d;\n  --hud-radius: 3px;\n}\n[data-bar] strong {\n  font-family: ui-monospace, monospace;\n}\n@media (max-width: 700px) {\n  [data-bar] strong {\n    font-size: 17px;\n  }\n}\n';

const HOVER_STYLE = '/* Everything fades until you point at it */\n[data-part] {\n  opacity: 0.35;\n  transition: opacity 0.2s;\n}\n[data-part]:hover {\n  opacity: 1;\n}\n';

const PHONE_STYLE = '/* Bigger numbers on a phone, a round map on a desktop */\n@media (max-width: 700px) {\n  [data-bar] strong {\n    font-size: 24px;\n  }\n}\n@media (min-width: 701px) {\n  [data-part="minimap"][data-state="expanded"] {\n    width: 200px !important;\n    border-radius: 50% !important;\n  }\n}\n';

const WOOD = JSON.stringify({ wood: 'data:image/webp;base64,UklGRjYBAABXRUJQVlA4ICoBAADQDACdASqAAIAAPu12slWtJy+toIkh8B2JZ24t/737gJX4ivgAu/+zssRW/1qjnLu8AB8+4UjNNJ6xh8r2njk2J9Q6EaLeBBuIQitbVweMiZH1GzAmst5OnnQq9EpOSGNSqLE8zqRZAd9m9JVCauQA/uvovijvctFIrtmvmxVFr2cWTUKvYEi3LFlz9goA1geyRtd/wSLqHh0sOz0HwUqM3R2gYbuuTBSENTcYKgXejddoTTNhdnJ/qGhheiD5uksg/wBGWpJDRy54mzPja/qga7q8mbxDp5CSG8I1DpS37ieUUUrdAiwU+nVDl5AT5UGhoN16JbjpNo2rCSW3UqdLAZXqb1c3g1rIfggyk8mvE4t5AmM8bLOKFAd8NhYQRS3Dtx3i3jGsAAAA' }, null, 2);

const json = value => `${JSON.stringify(value, null, 2)}\n`;
const BRIDGE_WIDGETS = json({
  compass: { use: 'compass', at: 'bottom', size: 230 },
  speed: { use: 'speed-gauge', at: 'bottom', size: 170, move: [-208, 0] },
  wind: { use: 'gauge', at: 'bottom', size: 170, move: [208, 0], bind: 'tws', label: 'TWS kt', set: { maxValue: 40 } },
});

export const MOD_EXAMPLES = [
  // On top, without a group, for the season
  { id: 'christmas', text: christmas },
  { id: 'minimal', group: 'looksSimple', label: 'exampleMinimal', text: minimal },
  { id: 'glasses', group: 'looksSimple', text: glasses },
  { id: 'frosted', group: 'looksSimple', text: frosted },
  { id: 'classic', group: 'looksSimple', label: 'exampleClassic', text: classic },
  { id: 'cozy', group: 'looksSimple', label: 'exampleCozy', text: cozy },
  { id: 'race', group: 'looksSimple', label: 'exampleRace', text: race },
  { id: 'cinema', group: 'looksSimple', label: 'exampleCinema', text: cinema },
  { id: 'weather', group: 'looksSimple', text: weather },
  { id: 'helm', group: 'looksBoard', text: helm },
  { id: 'lcd', group: 'looksBoard', text: lcd },
  { id: 'chart', group: 'looksBoard', text: chart },
  { id: 'radar', group: 'looksBoard', text: radar },
  { id: 'bridge', group: 'looksBoard', label: 'exampleBridge', text: bridge },
  { id: 'openbridge', group: 'looksBoard', text: openbridge },
  { id: 'gaming', group: 'looksGames', label: 'exampleGaming', text: gaming },
  { id: 'eighties', group: 'looksGames', text: eighties },
  { id: 'nineties', group: 'looksGames', text: nineties },
  { id: 'noughties', group: 'looksGames', text: noughties },
  { id: 'tens', group: 'looksGames', text: tens },
  { id: 'twenties', group: 'looksGames', text: twenties },
  { id: 'jet', group: 'looksGames', text: jet },
  { id: 'flightsim', group: 'looksGames', text: flightsim },
  { id: 'scifi', group: 'looksGames', label: 'exampleScifi', text: scifi },
  { id: 'adventure', group: 'looksGames', text: adventure },
  { id: 'storybook', group: 'looksFun', text: storybook },
  { id: 'teletext', group: 'looksFun', text: teletext },
  { id: 'regatta', group: 'looksFun', text: regatta },
  { id: 'pirate', group: 'looksFun', text: pirate },
  { id: 'traveller', group: 'looksFun', text: traveller },
  { id: 'desktop2001', group: 'looksFun', text: desktop2001 },
  { id: 'commander', group: 'looksFun', text: commander },
  { id: 'bosskey', group: 'looksFun', text: bosskey },
  { id: 'agihumans', group: 'looksFun', text: agihumans },
  { id: 'agillms', group: 'looksFun', text: agillms },
  { id: 'anime', group: 'looksPicture', text: anime },
  { id: 'manga', group: 'looksPicture', text: manga },
  { id: 'greatwave', group: 'looksPicture', text: greatwave },
  { id: 'impressionist', group: 'looksPicture', text: impressionist },
  { id: 'starry', group: 'looksPicture', text: starry },
  { id: 'watercolour', group: 'looksPicture', text: watercolour },
  { id: 'comic', group: 'looksPicture', text: comic },
  { id: 'cartoon', group: 'looksPicture', text: cartoon },
  { id: 'pencil', group: 'looksPicture', text: pencil },
  { id: 'pixels', group: 'looksPicture', text: pixels },
  { id: 'mangasea', group: 'looksMixed', text: mangasea },
  { id: 'animesky', group: 'looksMixed', text: animesky },
  { id: 'painted', group: 'looksMixed', text: painted },
  { id: 'glownight', group: 'looksMixed', text: glownight },
  { id: 'lagoon', group: 'looksSea', text: lagoon },
  { id: 'glowsea', group: 'looksSea', text: glowsea },
  { id: 'gold', group: 'looksSea', text: gold },
  { id: 'atlantic', group: 'looksSea', text: atlantic },
  { id: 'woodblock', group: 'looksSea', text: woodblock },
  { id: 'aurora', group: 'looksSky', text: aurora },
  { id: 'galaxy', group: 'looksSky', text: galaxy },
  { id: 'retro', group: 'looksSky', text: retro },
].map(({ text, ...example }) => ({ ...example, mod: modFromText(text).mod }));

// The CSS, the scripts and the shaders of the looks, by the look's name
const ofLooks = file => MOD_EXAMPLES.filter(({ mod }) => mod[file].trim()).map(({ mod }) => [mod.name, mod[file]]);

export const FILE_EXAMPLES = {
  wgsl: ofLooks('wgsl'),
  glsl: ofLooks('glsl'),
  widgets: [
    ['Bridge', BRIDGE_WIDGETS],
    ['Heading strip', json({ heading: { use: 'compass-flat', at: 'top', size: 420, move: [0, 80] } })],
    ['Motor and battery', json({ motor: { use: 'motor', at: 'right', size: 70, palette: 'night' }, battery: { use: 'gauge-horizontal', at: 'bottom', size: 220, bind: 'battery' } })],
  ],
  css: [...ofLooks('css'), ['Amber night', AMBER_STYLE], ['Fade out', HOVER_STYLE], ['Phone and desktop', PHONE_STYLE]],
  keys: [
    ['Racing', '{\n  "t": "tack",\n  "g": "gybe",\n  "r": "raise-sails",\n  "l": "lower-sails",\n  "w": "set-steering wind",\n  "c": "set-steering compass"\n}\n'],
    ['Camera and view', '{\n  "1": "camera follow",\n  "2": "camera first-person",\n  "3": "camera orbit",\n  "f": "fullscreen",\n  "m": "toggle minimap",\n  "space": "open instruments"\n}\n'],
    ['Left hand', '{\n  "q": "steer left",\n  "e": "steer right",\n  "z": "look left",\n  "c": "look right",\n  "x": "look behind",\n  "s": "open sails"\n}\n'],
  ],
  images: [['Wood', WOOD], ['From the web', '{\n  "mark": "https://raw.githubusercontent.com/github/explore/main/topics/javascript/javascript.png"\n}\n']],
  script: [['Horizon compass', HORIZON_SCRIPT], ['Compass tape', COMPASS_SCRIPT], ['Wind shift alert', WIND_SCRIPT], ...ofLooks('script')],
};
