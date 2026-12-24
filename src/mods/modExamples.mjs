// Copied from marineverse-frontend/src/globe3d/mods/modExamples.mjs by scripts/copy-mods.mjs. Change it there.
import { defaultLayout, defaultScreen, emptyMod, modFromText } from './modFormat.mjs';
import { JET_HUD, STORYBOOK } from './modShowcase.mjs';

// What to start from: whole mods, and for each file a few of its own. label: the key of its name in GlobeMods, where it has one. Those of the files are code, so in English

const screen = change => ({ ...defaultScreen(), ...change });

const RACE_SCRIPT = `// Speed made good to windward, as a tile in the bar
mv.on('boat', ({ stw, twa }) => {
  if (stw === null || twa === null) return;
  const vmg = stw * Math.cos(twa * Math.PI / 180);
  mv.tile('vmg', { label: 'VMG', value: vmg.toFixed(1), unit: 'kt', color: vmg >= 0 ? '#7fe0a0' : '#ffb27f' });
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

const GRID_SCRIPT = `// A grid that runs toward you over the sea, falling signs, and a sight around the boat's course
const signs = 'アイウエオカキクケコ0123456789NESW';
const columns = [];
let run = 0;

mv.on('frame', ({ ctx, width, height, dt, boat, camera }) => {
  if (!camera) return;
  const horizon = Math.max(0, camera.horizon * height);
  run = (run + dt * (0.15 + (boat?.stw ?? 0) * 0.08)) % 1;
  ctx.strokeStyle = '#38ff9c';
  ctx.lineWidth = 1;
  // Lines across, closer together toward the horizon
  for (let row = 0; row < 14; row += 1) {
    const near = ((row + run) / 14) ** 2.4;
    ctx.globalAlpha = near * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, horizon + near * (height - horizon));
    ctx.lineTo(width, horizon + near * (height - horizon));
    ctx.stroke();
  }
  // Lines to the horizon, turning with the camera
  const turn = (camera.bearing % 3) / 3;
  ctx.globalAlpha = 0.16;
  ctx.beginPath();
  for (let line = -16; line <= 16; line += 1) {
    ctx.moveTo(width / 2 + (line - turn) * 26, horizon);
    ctx.lineTo(width / 2 + (line - turn) * 190, height);
  }
  ctx.stroke();
  // Falling signs in the sky
  ctx.font = '13px monospace';
  ctx.fillStyle = '#7dffbf';
  for (let at = 0; at < width / 26; at += 1) {
    columns[at] ??= { y: Math.random() * horizon, speed: 20 + Math.random() * 50 };
    const column = columns[at];
    column.y = (column.y + column.speed * dt) % (horizon + 80);
    for (let tail = 0; tail < 6; tail += 1) {
      const y = column.y - tail * 15;
      if (y < 0 || y > horizon) continue;
      ctx.globalAlpha = (1 - tail / 6) * 0.35;
      ctx.fillText(signs[(at * 7 + Math.floor(y / 15)) % signs.length], at * 26 + 6, y);
    }
  }
});
`;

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

const AMBER_STYLE = ':root {\n  --globe-ui-surface: #1a0d04e6;\n  --globe-ui-surface-strong: #1a0d04;\n  --globe-ui-fg: #ffb454;\n  --globe-ui-muted: #b07a3a;\n  --globe-ui-border: #ffb45455;\n  --hud-accent: #ff8a3d;\n  --hud-radius: 3px;\n}\n[data-bar] strong {\n  font-family: ui-monospace, monospace;\n}\n@media (max-width: 700px) {\n  [data-bar] strong {\n    font-size: 17px;\n  }\n}\n';
const COZY_STYLE = `/* Warm light, soft corners */
:root {
  --globe-ui-surface: #fff3e2f0;
  --globe-ui-surface-strong: #fff3e2;
  --globe-ui-fg: #5a3d2b;
  --globe-ui-muted: #a07a5f;
  --globe-ui-border: #e8c9a6;
  --hud-accent: #e58a5b;
  --hud-radius: 22px;
}
[data-picture] {
  filter: saturate(1.35) sepia(0.28) brightness(1.08) contrast(0.92);
}
[data-part] {
  font-family: ui-rounded, 'Arial Rounded MT Bold', 'Nunito', sans-serif;
}
[data-part='boat-card'], [data-part='photo'], [data-part='fullscreen'], [data-part='minimap'], [data-testid='camera-toggle'] {
  border-radius: 22px !important;
}
`;
const SCIFI_STYLE = `/* A green screen */
:root {
  --globe-ui-surface: #00140ccc;
  --globe-ui-surface-strong: #00140c;
  --globe-ui-fg: #6dffb3;
  --globe-ui-muted: #2fae74;
  --globe-ui-border: #38ff9c66;
  --hud-accent: #38ff9c;
  --hud-radius: 0px;
}
[data-picture] {
  filter: grayscale(1) contrast(1.5) brightness(0.55) sepia(1) hue-rotate(85deg) saturate(4);
}
[data-part] {
  font-family: ui-monospace, monospace;
}
[data-bar] strong {
  text-shadow: 0 0 8px #38ff9c;
}
[data-part='minimap'] {
  filter: invert(1) grayscale(1) sepia(1) hue-rotate(85deg) saturate(3);
  border-radius: 0 !important;
}
`;
const MINIMAL_STYLE = `/* No boxes: thin white type on the picture */
:root {
  --globe-ui-surface: transparent;
  --globe-ui-surface-strong: #0e1820f2;
  --globe-ui-fg: #ffffff;
  --globe-ui-muted: #ffffffb8;
  --globe-ui-border: transparent;
  --hud-shadow: none;
  --hud-accent: #ffffff;
}
[data-part] {
  text-shadow: 0 1px 6px #0009;
}
[data-part='instruments'] > *, [data-part='boat-card'], [data-part='helm'] > *, [data-part='motor'], [data-part='anchor'], [data-part='sails'] {
  backdrop-filter: none !important;
}
[data-bar] strong {
  font-size: 30px;
  font-weight: 300;
  letter-spacing: -0.02em;
}
/* Opened, it needs a ground to be read on */
[data-part='instruments'] > [data-open] {
  background: #0e1820d9 !important;
}
[data-part='minimap'][data-state='expanded'] {
  border-radius: 16px !important;
}
`;
const GAMING_STYLE = `/* Slanted plates and neon edges */
:root {
  --globe-ui-surface: #0b0f1ee6;
  --globe-ui-surface-strong: #0b0f1e;
  --globe-ui-fg: #f2f6ff;
  --globe-ui-muted: #8fa0d8;
  --globe-ui-border: #7c5cff80;
  --hud-accent: #ff3d81;
  --hud-radius: 4px;
}
[data-part='instruments'] > *, [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='helm'] > :last-child {
  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
  border-inline-start: 3px solid #ff3d81 !important;
}
[data-bar] strong {
  font-style: italic;
  font-weight: 900;
}
[data-reading='sog'] strong {
  color: #4df3ff;
  text-shadow: 0 0 12px #4df3ffaa;
}
[data-part='minimap'][data-state='expanded'] {
  border: 2px solid #7c5cff;
  box-shadow: 0 0 18px #7c5cff99 !important;
}
`;
const CLASSIC_STYLE = `/* Wood and brass. "wood" is in images.json */
:root {
  --globe-ui-surface: #4a2a16;
  --globe-ui-surface-strong: #3a2010;
  --globe-ui-fg: #ffeec9;
  --globe-ui-muted: #d9b377;
  --globe-ui-border: #c89b4a;
  --hud-accent: #e0b050;
  --hud-radius: 6px;
}
[data-part='instruments'] > *, [data-part='boat-card'], [data-part='motor'], [data-part='anchor'], [data-part='sails'], [data-part='helm'] > :last-child {
  background: var(--image-wood) !important;
  border: 2px solid #c89b4a !important;
  box-shadow: inset 0 0 14px #0008, 0 4px 12px #0007 !important;
}
[data-part] {
  font-family: Georgia, 'Times New Roman', serif;
}
[data-part='minimap'][data-state='expanded'] {
  border: 3px solid #c89b4a;
}
`;
const WOOD = JSON.stringify({ wood: 'data:image/webp;base64,UklGRjYBAABXRUJQVlA4ICoBAADQDACdASqAAIAAPu12slWtJy+toIkh8B2JZ24t/737gJX4ivgAu/+zssRW/1qjnLu8AB8+4UjNNJ6xh8r2njk2J9Q6EaLeBBuIQitbVweMiZH1GzAmst5OnnQq9EpOSGNSqLE8zqRZAd9m9JVCauQA/uvovijvctFIrtmvmxVFr2cWTUKvYEi3LFlz9goA1geyRtd/wSLqHh0sOz0HwUqM3R2gYbuuTBSENTcYKgXejddoTTNhdnJ/qGhheiD5uksg/wBGWpJDRy54mzPja/qga7q8mbxDp5CSG8I1DpS37ieUUUrdAiwU+nVDl5AT5UGhoN16JbjpNo2rCSW3UqdLAZXqb1c3g1rIfggyk8mvE4t5AmM8bLOKFAd8NhYQRS3Dtx3i3jGsAAAA' }, null, 2);

const GAUGE_SCRIPT = `// A speedometer at the bottom, up to 12 knots
mv.on('frame', ({ ctx, width, boat, photo }) => {
  const speed = boat?.sog ?? boat?.stw ?? 0;
  const size = Math.min(90, width / 7);
  // Where there is room: on a phone that can be nowhere
  const spot = mv.free({ width: size * 2 + 14, height: size + 16, near: 'bottom' });
  if (!spot || photo) return;
  const x = spot.x + size + 7;
  const y = spot.y + size + 7;
  const arc = (from, to, color, thick) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.arc(x, y, size, Math.PI * (1 + from), Math.PI * (1 + to));
    ctx.stroke();
  };
  arc(0, 1, 'rgba(11, 15, 30, 0.75)', 14);
  ctx.shadowColor = '#4df3ff';
  ctx.shadowBlur = 14;
  arc(0, Math.min(1, Math.abs(speed) / 12), '#4df3ff', 8);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 ' + Math.round(size * 0.38) + 'px sans-serif';
  ctx.fillText(speed.toFixed(1), x, y - 14);
  ctx.font = '700 11px sans-serif';
  ctx.fillText('KNOTS', x, y + 4);
});
`;

const DIAL_SCRIPT = `// A brass compass at the bottom. The card turns, the lubber line stays; the blue feather is where the wind comes from
mv.on('frame', ({ ctx, width, boat }) => {
  if (!boat || boat.hdg === null) return;
  const size = Math.min(70, width / 8);
  // Where there is room: on a phone that can be nowhere
  const spot = mv.free({ width: size * 2 + 14, height: size * 2 + 14, near: 'bottom' });
  if (!spot) return;
  ctx.translate(spot.x + size + 7, spot.y + size + 7);
  const brass = ctx.createLinearGradient(-size, -size, size, size);
  brass.addColorStop(0, '#f6dc94');
  brass.addColorStop(0.5, '#a87328');
  brass.addColorStop(1, '#f0cf80');
  const disc = (radius, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, radius, 0, 7); ctx.fill(); };
  disc(size + 7, brass);
  disc(size, '#f7ecd0');
  ctx.save();
  ctx.rotate(-boat.hdg * Math.PI / 180);
  ctx.fillStyle = '#3a2010';
  ctx.textAlign = 'center';
  for (let at = 0; at < 360; at += 10) {
    ctx.fillRect(-0.6, -size + 2, 1.2, at % 30 ? 5 : 9);
    if (at % 90 === 0) {
      ctx.font = '700 16px Georgia, serif';
      ctx.fillText('NESW'[at / 90], 0, -size + 26);
    } else if (at % 30 === 0) {
      ctx.font = '10px Georgia, serif';
      ctx.fillText(at, 0, -size + 21);
    }
    ctx.rotate(Math.PI / 18);
  }
  if (boat.twd !== null) {
    ctx.rotate(boat.twd * Math.PI / 180);
    ctx.fillStyle = '#2d6ea3';
    ctx.beginPath();
    ctx.moveTo(-5, -size + 32);
    ctx.lineTo(5, -size + 32);
    ctx.lineTo(0, -size + 48);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#b3261e';
  ctx.fillRect(-1, -size - 3, 2, 16);
});
`;

const HOVER_STYLE = '/* Everything fades until you point at it */\n[data-part] {\n  opacity: 0.35;\n  transition: opacity 0.2s;\n}\n[data-part]:hover {\n  opacity: 1;\n}\n';
const PHONE_STYLE = '/* Bigger numbers on a phone, a round map on a desktop */\n@media (max-width: 700px) {\n  [data-bar] strong {\n    font-size: 24px;\n  }\n}\n@media (min-width: 701px) {\n  [data-part="minimap"][data-state="expanded"] {\n    width: 200px !important;\n    border-radius: 50% !important;\n  }\n}\n';

const json = value => `${JSON.stringify(value, null, 2)}\n`;
const BRIDGE_WIDGETS = json({
  compass: { use: 'compass', at: 'bottom', size: 230 },
  speed: { use: 'speed-gauge', at: 'bottom', size: 170, move: [-208, 0] },
  wind: { use: 'gauge', at: 'bottom', size: 170, move: [208, 0], bind: 'tws', label: 'TWS kt', set: { maxValue: 40 } },
});
const PANEL_STYLE = `/* A ground for the instruments to be read on */
[data-part^='widget-'] {
  background: var(--globe-ui-surface);
  border: 1px solid var(--globe-ui-border);
  border-radius: var(--hud-radius);
}
`;

export const FILE_EXAMPLES = {
  widgets: [
    ['Bridge', BRIDGE_WIDGETS],
    ['Heading strip', json({ heading: { use: 'compass-flat', at: 'top', size: 420, move: [0, 80] } })],
    ['Motor and battery', json({ motor: { use: 'motor', at: 'right', size: 70, palette: 'night' }, battery: { use: 'gauge-horizontal', at: 'bottom', size: 220, bind: 'battery' } })],
  ],
  css: [['Minimalist', MINIMAL_STYLE], ['Gaming', GAMING_STYLE], ['Classic', CLASSIC_STYLE], ['Cozy', COZY_STYLE], ['Sci-fi', SCIFI_STYLE], ['Amber night', AMBER_STYLE], ['Fade out', HOVER_STYLE], ['Phone and desktop', PHONE_STYLE]],
  keys: [
    ['Racing', '{\n  "t": "tack",\n  "g": "gybe",\n  "r": "raise-sails",\n  "l": "lower-sails",\n  "w": "set-steering wind",\n  "c": "set-steering compass"\n}\n'],
    ['Camera and view', '{\n  "1": "camera follow",\n  "2": "camera first-person",\n  "3": "camera orbit",\n  "f": "fullscreen",\n  "m": "toggle minimap",\n  "space": "open instruments"\n}\n'],
    ['Left hand', '{\n  "q": "steer left",\n  "e": "steer right",\n  "z": "look left",\n  "c": "look right",\n  "x": "look behind",\n  "s": "open sails"\n}\n'],
  ],
  images: [['Wood', WOOD], ['From the web', '{\n  "mark": "https://raw.githubusercontent.com/github/explore/main/topics/javascript/javascript.png"\n}\n']],
  script: [['VMG tile', RACE_SCRIPT], ['Horizon compass', HORIZON_SCRIPT], ['Compass tape', COMPASS_SCRIPT], ['Speedometer', GAUGE_SCRIPT], ['Brass compass', DIAL_SCRIPT], ['Sci-fi grid', GRID_SCRIPT], ['Wind shift alert', WIND_SCRIPT]],
};

export const MOD_EXAMPLES = [
  { id: 'minimal', label: 'exampleMinimal', mod: { ...emptyMod(), name: 'Minimalist',
    layout: {
      desktop: screen({ bar: ['sog', 'hdg', 'twa'], parts: { 'camera-hint': { hidden: true }, clock: { hidden: true }, photo: { hidden: true }, minimap: { size: 0.8 } } }),
      phone: screen({ bar: ['sog', 'hdg', 'twa'], parts: { clock: { hidden: true }, photo: { hidden: true } } }),
    }, css: MINIMAL_STYLE } },
  { id: 'gaming', label: 'exampleGaming', mod: { ...emptyMod(), name: 'Gaming',
    layout: { ...defaultLayout(), desktop: screen({ bar: ['hdg', 'twa', 'tws', 'fps'], parts: { 'camera-hint': { hidden: true } } }) },
    css: GAMING_STYLE, keys: '{\n  "q": "look left",\n  "e": "look right",\n  "t": "tack",\n  "g": "gybe",\n  "m": "toggle minimap"\n}\n', script: GAUGE_SCRIPT } },
  { id: 'classic', label: 'exampleClassic', mod: { ...emptyMod(), name: 'Classic',
    layout: { ...defaultLayout(), desktop: screen({ bar: ['hdg', 'sog', 'twd', 'tws'], parts: { 'camera-hint': { hidden: true } } }) },
    css: CLASSIC_STYLE, images: WOOD, script: DIAL_SCRIPT } },
  { id: 'race', label: 'exampleRace', mod: { ...emptyMod(), name: 'Race bar',
    layout: {
      desktop: screen({ bar: ['sog', 'hdg', 'twa', 'tws', 'awa', 'waypoint'], sizes: { sog: 1.4 }, parts: { 'camera-hint': { hidden: true }, photo: { hidden: true } } }),
      phone: screen({ bar: ['sog', 'twa', 'tws'], sizes: { sog: 1.3 }, parts: { photo: { hidden: true } } }),
    },
    keys: '{\n  "t": "tack",\n  "g": "gybe",\n  "m": "toggle minimap"\n}\n', script: RACE_SCRIPT } },
  { id: 'cinema', label: 'exampleCinema', mod: { ...emptyMod(), name: 'Clean view',
    layout: (() => {
      const hidden = Object.fromEntries(['clock', 'camera', 'camera-hint', 'photo', 'motor', 'anchor', 'sails', 'helm', 'minimap'].map(id => [id, { hidden: true }]));
      const clean = screen({ bar: ['sog', 'hdg'], parts: { ...hidden, instruments: { size: 0.9 }, 'boat-card': { size: 0.8 } } });
      return { desktop: clean, phone: clean };
    })(),
    css: HOVER_STYLE, keys: '{\n  "h": "toggle minimap",\n  "x": "open sails"\n}\n' } },
  { id: 'bridge', label: 'exampleBridge', mod: { ...emptyMod(), name: 'Night bridge', layout: { ...defaultLayout(), desktop: screen({ bar: ['hdg', 'cog', 'sog', 'tws', 'twd'], parts: { 'camera-hint': { hidden: true } } }) },
    css: AMBER_STYLE, script: COMPASS_SCRIPT } },
  { id: 'cozy', label: 'exampleCozy', mod: { ...emptyMod(), name: 'Cozy',
    layout: { ...defaultLayout(), desktop: screen({ bar: ['sog', 'tws', 'port'], parts: { 'camera-hint': { hidden: true } } }) }, css: COZY_STYLE } },
  { id: 'scifi', label: 'exampleScifi', mod: { ...emptyMod(), name: 'Sci-fi grid',
    layout: { ...defaultLayout(), desktop: screen({ bar: ['hdg', 'sog', 'twa', 'tws', 'fps'], parts: { 'camera-hint': { hidden: true } } }) }, css: SCIFI_STYLE, script: GRID_SCRIPT } },
  { id: 'openbridge', mod: { ...emptyMod(), name: 'OpenBridge',
    layout: {
      desktop: screen({ bar: ['hdg', 'cog', 'sog', 'twa', 'tws'], parts: { 'camera-hint': { hidden: true }, photo: { hidden: true }, helm: { move: [0, -160] } } }),
      phone: screen({ bar: ['hdg', 'sog', 'tws'], parts: { photo: { hidden: true } } }),
    }, css: PANEL_STYLE, widgets: BRIDGE_WIDGETS } },
  { id: 'storybook', mod: modFromText(STORYBOOK).mod },
  { id: 'jet', mod: modFromText(JET_HUD).mod },
];
