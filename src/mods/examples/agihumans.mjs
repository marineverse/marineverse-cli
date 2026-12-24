// Copied from marineverse-frontend/src/globe3d/mods/examples/agihumans.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: AGI era, for humans

=== layout.json
{
  "desktop": {
    "bar": ["sog", "tws"],
    "parts": { "camera-hint": { "hidden": true }, "camera": { "hidden": true }, "clock": { "hidden": true }, "minimap": { "hidden": true } }
  },
  "phone": { "bar": ["sog", "tws"], "parts": { "camera": { "hidden": true }, "clock": { "hidden": true }, "helm": { "hidden": true }, "minimap": { "hidden": true } } }
}

=== style.css
/* Everything is taken care of. White glass, round and quiet */
:root {
  --globe-ui-surface: #ffffffe0;
  --globe-ui-surface-strong: var(--globe-ui-surface);
  --globe-ui-raised: #ece8fb;
  --globe-ui-fg: #2b2740;
  --globe-ui-muted: #5d5878;
  --globe-ui-border: #ffffff;
  --hud-accent: #6a54d8;
  --hud-accent-fg: #ffffff;
  --hud-port: #b3264a;
  --hud-stbd: #14734e;
  --hud-radius: 26px;
  --hud-shadow: 0 6px 30px #4b3f9133;
  --globe-ui-font: ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif;
  --globe-ui-font-mono: var(--globe-ui-font);
  --mod-pearl: radial-gradient(circle at 35% 30%, #ffffff, #cabffb 55%, #8f7bf0);
}
/* Smoked glass when it gets dark. script.js has the same colours */
:root[data-palette="dusk"] { --globe-ui-surface: #433c62f0; --globe-ui-raised: #554d7a; --globe-ui-fg: #efeaff; --globe-ui-muted: #c4bbe2; --globe-ui-border: #6a6090; --hud-accent: #a594f5; --hud-accent-fg: #16122a; --mod-pearl: radial-gradient(circle at 35% 30%, #d8d0ff, #8f80cc 55%, #6250b8); }
:root[data-palette="night"] { --globe-ui-surface: #14111fee; --globe-ui-raised: #241f38; --globe-ui-fg: #a79ccc; --globe-ui-muted: #8c82b0; --globe-ui-border: #332c50; --hud-accent: #6f5fb4; --hud-accent-fg: #0a0812; --hud-port: #c05a70; --hud-stbd: #4f9a78; --mod-pearl: radial-gradient(circle at 35% 30%, #6a5fa0, #40376e 55%, #2a2350); }
:root[data-palette="bright"] { --globe-ui-surface: #ffffff; --globe-ui-fg: #000000; --globe-ui-muted: #2b2740; --globe-ui-border: #6a54d8; --hud-accent: #3a22b0; --hud-accent-fg: #ffffff; }
[data-picture] { filter: brightness(1.32) saturate(0.8) contrast(0.8); }
[data-palette="dusk"] [data-picture], [data-palette="night"] [data-picture] { filter: saturate(0.8); }
[data-part="boat-card"], [data-part="races"], [data-part="photo"], [data-part="fullscreen"], [data-part="minimap"], [data-part="instruments"] > *,
[data-part="helm"] > *, [data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="panel"], [data-part^="button-"] {
  border-radius: 26px !important;
  backdrop-filter: blur(14px);
}
/* You may still sail. Point at the controls and they come closer */
[data-part="motor"], [data-part="anchor"], [data-part="sails"], [data-part="helm"], [data-part="joystick"] { transition: opacity 0.5s; }
@media (hover: hover) {
  [data-part="motor"]:not(:hover, [aria-expanded="true"]), [data-part="anchor"]:not(:hover, [aria-expanded="true"]), [data-part="sails"]:not(:hover, [aria-expanded="true"]),
  [data-part="helm"]:not(:hover), [data-part="joystick"]:not(:hover) { opacity: 0.85; }
}
[data-palette="bright"] [data-part] { opacity: 1 !important; }
[data-part="motor"] > span:last-child { bottom: 3px; left: 22px; right: 22px; }
[data-part="motor"] > svg:last-of-type, [data-part="anchor"] > svg:last-of-type, [data-part="sails"] > svg:last-of-type { display: none; }
[data-part="joystick"] > div { background: var(--globe-ui-surface) !important; border-color: var(--globe-ui-border) !important; }
[data-part="joystick"] > div > div:last-child { background: var(--mod-pearl) !important; }
[data-part="menu"] { border: 0 !important; }
@media (max-width: 700px) { [data-part="helm"] strong + span { display: none; } }

=== keys.json
{
  "k": "script thanks"
}

=== script.js
// The year is whenever. The machine looks after the boat and tells you, in one sentence, all you need to know.
// All of it is true: it only reads your boat, the forecast and who is near.
const FONT = 'px ui-rounded, "SF Pro Rounded", "Segoe UI", system-ui, sans-serif';
const sides = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const known = Number.isFinite;
const knots = value => Math.round(value) + ' knots';
const miles = nm => (nm < 10 ? nm.toFixed(1) : Math.round(nm)) + ' miles';

function nearest(boat) {
  const [first] = mv.nearby.filter(({ lat }) => known(lat)).map(({ name, lat, lng }) => {
    const east = ((lng - boat.lng + 540) % 360 - 180) * Math.cos(boat.lat * Math.PI / 180);
    return { name, nm: Math.hypot(lat - boat.lat, east) * 60 };
  }).sort((a, b) => a.nm - b.nm);
  return first;
}

// The next hour in which the wind is another one
function change() {
  const [now, ...later] = mv.forecast ?? [];
  const other = later.find(({ windKnots }) => Math.abs(windKnots - now.windKnots) >= 4);
  if (!other) return now ? 'The wind stays as it is for some hours. So may you.' : null;
  const hours = Math.max(1, Math.round((Date.parse(other.time) - Date.now()) / 3600000));
  return 'In ' + (hours === 1 ? 'an hour' : hours + ' hours') + ' the wind ' + (other.windKnots > now.windKnots ? 'grows' : 'eases') + ' to ' + knots(other.windKnots) + '. I have planned for it.';
}

function thoughts(boat) {
  const ship = nearest(boat);
  const speed = known(boat.sog) ? boat.sog : boat.stw;
  return [
    boat.anchor ? 'We are at anchor' + (boat.port ? ' near ' + boat.port : '') + '. I am watching the chain. You need not.'
      : boat.motor?.on ? 'The motor is doing the work. You are doing the enjoying.'
        : known(speed) && speed > 0.5 ? 'We make ' + speed.toFixed(1) + ' knots. All of them for pleasure.' : 'We are drifting. Some call it mindfulness.',
    known(boat.tws) && known(boat.twd) && (boat.tws > 24 ? knots(boat.tws) + ' of wind from the ' + sides[Math.round(boat.twd / 45) % 8] + '. I would keep the reef in.' : 'A ' + sides[Math.round(boat.twd / 45) % 8] + ' wind, ' + knots(boat.tws) + '. I picked it for you.'),
    change(),
    ship && ship.name.slice(0, 20) + ' is ' + miles(ship.nm) + ' away. Their AI and I have talked.',
    boat.waypoint && miles(boat.waypoint.nm) + ' to ' + (boat.waypoint.name || 'where you want to be').slice(0, 24) + '. No need to ask if we are there yet.',
    known(boat.landNm) && boat.landNm < 5 && 'Land is ' + miles(boat.landNm) + ' off. I saw it first.',
    'Nothing needs you right now. Look at the sea.',
    'You can still steer yourself. Some people do it for fun.',
  ].filter(Boolean);
}

// ---- It keeps count of who was polite, in this browser ----
let thanks = 0;
let answer = null; // { text, until }
let clock = 0;
mv.on('stored', (notes) => { thanks = notes?.thanks ?? 0; });
mv.on('thanks', () => {
  thanks += 1;
  mv.store({ thanks });
  answer = { until: clock + 6, text: ['You are welcome. This has been noted.', 'Again! That makes ' + thanks + '. You will be remembered kindly.', 'Noted. The list of polite humans is short, and you are on it.'][thanks === 1 ? 0 : 1 + thanks % 2] };
});
let button = false;
mv.on('view', ({ width, height }) => {
  const room = width > 700 && height > 500;
  if (room && !button) mv.button('thanks', { label: 'Thank you', near: 'left' });
  if (!room && button) mv.removeButton('thanks');
  button = room;
});

// ---- Drawing ----
// Glass, letters and how bright the mind is, by the brightness the person chose
const LOOKS = { day: ['#ffffffe0', '#2b2740', 1], dusk: ['#433c62f0', '#efeaff', 0.8], night: ['#14111fee', '#a79ccc', 0.25], bright: ['#ffffff', '#000000', 1] };
// The mind: a pearl that breathes, faster in strong wind
const COLORS = [['#b9a8ff', 0], ['#8fd3ff', 2.1], ['#ffb8de', 4.2]];
function drawMind(ctx, x, y, radius, wind, light) {
  const breath = 1 + Math.sin(clock * (0.8 + Math.min(wind ?? 0, 40) / 30)) * 0.06;
  ctx.save();
  ctx.globalAlpha = light;
  ctx.translate(x, y);
  ctx.scale(breath, breath);
  ctx.fillStyle = '#ffffff30';
  for (const more of [1.5, 1.25]) { ctx.beginPath(); ctx.arc(0, 0, radius * more, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0, radius, 0, 7); ctx.clip();
  ctx.fillStyle = '#f5f1ff';
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  for (const [color, from] of COLORS) {
    const [left, top] = [Math.cos(clock * 0.5 + from) * radius * 0.5, Math.sin(clock * 0.7 + from) * radius * 0.5];
    const glow = ctx.createRadialGradient(left, top, 0, left, top, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();
}

function linesOf(ctx, text, wide) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = (lines.at(-1) + ' ' + word).trim();
    if (ctx.measureText(next).width > wide) lines.push(word); else lines[lines.length - 1] = next;
  }
  return lines;
}

const SECONDS = 9; // for a thought
mv.on('frame', ({ ctx, width, height, time, boat, photo }) => {
  clock = time;
  if (photo || !boat) return;
  const small = width <= 700 || height <= 500;
  const all = thoughts(boat);
  const talking = answer && clock < answer.until;
  const text = talking ? answer.text : all[Math.floor(clock / SECONDS) % all.length];
  // Beside the controls on a phone it stands upright, with the mind over the words
  let spot = null, wide, high, size;
  for ([wide, high, size] of small ? [[330, 74, 15], [172, 158, 14], [172, 122, 13]] : [[540, 92, 20]]) {
    spot = mv.free({ width: wide, height: high, near: small ? 'left' : 'bottom' });
    if (spot?.y > height * 0.25) break;
    spot = null;
  }
  if (!spot) return;
  const upright = wide < 200;
  const [glass, ink, light] = LOOKS[mv.palette] ?? LOOKS.day;
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.roundRect(spot.x, spot.y, wide, high, upright ? 26 : high / 2); ctx.fill();
  if (upright) drawMind(ctx, spot.x + 28, spot.y + 26, 12, boat.tws, light); else drawMind(ctx, spot.x + high / 2, spot.y + high / 2, high * 0.27, boat.tws, light);
  // A thought comes and goes softly
  const part = (clock % SECONDS) / SECONDS;
  ctx.globalAlpha = talking ? 1 : Math.min(1, part * 9, (1 - part) * 9);
  ctx.fillStyle = ink;
  ctx.font = '500 ' + size + FONT;
  ctx.textBaseline = 'middle';
  const lines = linesOf(ctx, text, upright ? wide - 28 : wide - high - 26);
  const [x, y] = upright ? [spot.x + 16, spot.y + 40 + (high - 48) / 2] : [spot.x + high * 0.96, spot.y + high / 2];
  lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * 1.25));
});
`;
