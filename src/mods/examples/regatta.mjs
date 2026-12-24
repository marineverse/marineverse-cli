// Copied from marineverse-frontend/src/globe3d/mods/examples/regatta.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Regatta TV

=== layout.json
{
  "desktop": {
    "bar": ["hdg", "awa"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true }, "races": { "hidden": true } }
  },
  "phone": {
    "bar": ["hdg", "tws", "awa"],
    "parts": { "camera-hint": { "hidden": true }, "photo": { "hidden": true }, "races": { "hidden": true } }
  }
}

=== style.css
/* Deep blue plates, white letters, one loud colour */
:root {
  --globe-ui-surface: #0a1240f0;
  --globe-ui-surface-strong: #0a1240;
  --globe-ui-fg: #fff;
  --globe-ui-muted: #b9c4f2;
  --globe-ui-border: #0a1240;
  --globe-ui-raised: #243082;
  --hud-accent: #d6ff3d;
  --hud-accent-fg: #0a1240;
  --hud-port: #ff7a7a;
  --hud-stbd: #54e69a;
  --hud-radius: 3px;
  --hud-shadow: 0 6px 18px #0006;
  --mod-loud: #d6ff3d;
  --mod-open: #243082;
  --mod-stick: #0a124099;
  --mod-rim: #ffffff59;
  --globe-ui-font: "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif;
}
/* Dusk, night and strong sun: the same colours for the drawing are in COLORS of script.js */
:root[data-palette="dusk"] {
  --globe-ui-surface: #080d2cf5; --globe-ui-surface-strong: #080d2c; --globe-ui-border: #080d2c; --globe-ui-raised: #1a2360;
  --globe-ui-fg: #dfe4f5; --globe-ui-muted: #9aa5d0;
  --hud-accent: #a9c93a; --mod-loud: #a9c93a; --mod-open: #1a2360; --mod-stick: #080d2cb0; --mod-rim: #ffffff33;
}
:root[data-palette="night"] {
  --globe-ui-surface: #0b0806f5; --globe-ui-surface-strong: #0b0806; --globe-ui-border: #0b0806; --globe-ui-raised: #24170d;
  --globe-ui-fg: #c8803a; --globe-ui-muted: #9a6232;
  --hud-accent: #8f5f1a; --hud-accent-fg: #0b0806; --hud-port: #b0452e; --hud-stbd: #5f7a3a; --mod-loud: #8f5f1a; --mod-open: #24170d; --mod-stick: #0b0806d0; --mod-rim: #4a2f16;
}
:root[data-palette="bright"] {
  --globe-ui-surface: #000a33; --globe-ui-surface-strong: #000a33; --globe-ui-muted: #fff;
  --hud-accent: #e4ff4a; --mod-loud: #e4ff4a; --mod-open: #1b2a9c; --mod-stick: #000a33; --mod-rim: #fff;
}
[data-part]:not([data-part="minimap"]), [data-part]:not([data-part="minimap"]) * { font-family: var(--globe-ui-font) !important; }
[data-part], [data-part="camera"] > button, [data-part="instruments"] > *, [data-part="helm"] > * { border: 0 !important; border-radius: 3px !important; }
[data-part="boat-card"], [data-part="instruments"] > *, [data-part="helm"] > *,
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { border-left: 4px solid var(--mod-loud) !important; }
[data-part="motor"], [data-part="anchor"], [data-part="sails"] { gap: 7px !important; padding: 0 9px !important; font-size: 16px !important; }
[data-part="motor"] > span:last-child { bottom: 2px !important; }
[data-part="helm"] strong + span { font-size: 13px !important; }
[data-bar] strong { font-size: 26px !important; line-height: 1 !important; }
[data-bar] span, [data-part="boat-card"] small, [data-part="boat-card"] strong ~ span { font-size: 13px !important; }
[data-part="boat-card"] strong, [data-part="helm"] strong { font-size: 16px; }
[data-part="camera"] > button span { font-size: 15px; }
[data-part][aria-expanded="true"] { background: var(--mod-open) !important; }
[data-part="joystick"] > * { background: var(--mod-stick) !important; border: 2px solid var(--mod-rim) !important; }
[data-part="joystick"] > * > :last-child { background: var(--mod-loud) !important; box-shadow: none !important; }
[data-screen="phone"] [data-part="helm"] > :last-child strong + span { display: none; }
[data-screen="phone"] [data-part="helm"] > :last-child { gap: 6px; padding: 4px 8px !important; }
@media (min-width: 701px) { [data-screen="phone"] [data-part="boat-card"] small { display: none; } }

=== keys.json
{ "m": "toggle minimap" }

=== script.js
// The graphics of a race on television. Without one: the boat, the wind and who is near
// Dark ground, second ground, loud, quiet words, words, every other row
const COLORS = {
  day: ['#0a1240', '#243082', '#d6ff3d', '#b9c4f2', '#fff', '#141e5cf0'],
  dusk: ['#080d2c', '#1a2360', '#a9c93a', '#9aa5d0', '#dfe4f5', '#141b4a'],
  night: ['#0b0806', '#24170d', '#8f5f1a', '#9a6232', '#c8803a', '#1c120b'],
  bright: ['#000a33', '#1b2a9c', '#e4ff4a', '#fff', '#fff', '#1b2a9c'],
};
let INK, BLUE, LOUD, PALE, WHITE, ROW;
const POINTS = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ');
const known = value => Number.isFinite(value);
const miles = nm => (known(nm) ? nm.toFixed(nm < 1 ? 2 : nm < 100 ? 1 : 0) : '--');

function font(ctx, size, weight = 700) {
  ctx.font = weight + ' ' + size + 'px "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
}
// Longer than "most" pixels, it ends in dots. Returns its width
function write(ctx, text, x, y, size, color, { align = 'left', weight = 700, most = 999 } = {}) {
  font(ctx, size, weight);
  let short = String(text);
  while (ctx.measureText(short).width > most && short.length > 2) short = short.replace(/…$/, '').slice(0, -1).trimEnd() + '…';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(short, x, y);
  return ctx.measureText(short).width;
}
// A plate whose right end leans, as a sail does
function plate(ctx, x, y, w, h, color, lean = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - lean, y + h); ctx.lineTo(x, y + h);
  ctx.fill();
}

// Every graphic opens from the left when it is new
const since = {};
let time = 0;
function enter(ctx, name, x, y, w, h, draw) {
  since[name] ??= time;
  const part = Math.min(1, (time - since[name]) / 0.7);
  const open = 1 - (1 - part) ** 3; // quick, then gently
  ctx.save();
  if (part < 1) { ctx.beginPath(); ctx.rect(x, y, w * open, h); ctx.clip(); }
  ctx.translate(x - (1 - open) * 24, y);
  draw();
  ctx.restore();
}

function doing(boat) {
  if (boat.anchor) return 'At anchor' + (known(boat.anchor.depth) ? ' in ' + boat.anchor.depth.toFixed(0) + ' m' : '');
  if (boat.motor?.on) return 'Under motor';
  const twa = Math.abs(boat.twa ?? 0);
  if (!known(boat.twa) || !(boat.sails?.main > 0 || boat.sails?.jib > 0) || !(boat.stw > 0.1)) return 'Not under way';
  return (twa < 60 ? 'Close-hauled' : twa < 80 ? 'Close reach' : twa < 110 ? 'Beam reach' : twa < 150 ? 'Broad reach' : 'Running') + ', ' + (boat.twa < 0 ? 'port' : 'starboard') + ' tack';
}
const two = value => String(value).padStart(2, '0');
function duration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(s / 86400);
  return (days ? days + 'd ' : '') + (days ? two(Math.floor(s / 3600) % 24) : Math.floor(s / 3600)) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
}
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] ?? 'TH');

// The race in a few words: { clock: [word, time], facts: [[word, text]], say: what to do }
function story(race) {
  const start = Date.parse(race.startTime);
  const passed = race.marks.filter(mark => mark.passed).length;
  const next = race.next && [race.next.kind === 'mark' ? 'NEXT MARK' : 'TO THE ' + race.next.kind.toUpperCase(), miles(race.next.nm) + ' nm'];
  const over = { finished: 'FINISHED', dnf: 'RETIRED', dns: 'DID NOT START' }[race.state];
  const place = race.place ? [['PLACE', nth(race.place)]] : [];
  if (over) return { clock: [over, race.finishTime ? duration(Date.parse(race.finishTime) - start) : ''], facts: place };
  if (race.state !== 'racing') return { clock: [Date.now() < start ? 'START IN' : 'STARTED', known(start) ? duration(Math.abs(start - Date.now())) : '--'], facts: next ? [next] : [], say: race.advice };
  return { clock: ['RACE TIME', duration(Date.now() - start)], facts: [
    ...place, ...(next && race.next.kind !== 'finish' ? [next] : []), ...(known(race.finishNm) ? [['TO FINISH', miles(race.finishNm) + ' nm']] : []),
    ...(race.marks.length ? [['MARKS', passed + ' of ' + race.marks.length]] : [])] };
}

// The lower third: name, what the boat does, speed
function lowerThird(ctx, w, boat, small) {
  const h = small ? 62 : 88;
  const speed = small ? 66 : 122;
  plate(ctx, 0, 0, w, h * 0.62, INK, 12);
  plate(ctx, 0, h * 0.62, w - (small ? 8 : 30), h * 0.38, LOUD, 10);
  plate(ctx, 0, 0, speed, h, BLUE, 0);
  plate(ctx, 0, 0, 5, h, LOUD);
  write(ctx, known(boat.sog) ? boat.sog.toFixed(1) : '--', speed / 2 + 2, h * 0.6, small ? 34 : 54, WHITE, { align: 'center' });
  write(ctx, 'KNOTS', speed / 2 + 2, h * 0.88, small ? 13 : 16, LOUD, { align: 'center' });
  write(ctx, (boat.name ?? '').toUpperCase(), speed + (small ? 9 : 12), h * 0.44, small ? 17 : 36, WHITE, { most: w - speed - (small ? 16 : 34) });
  write(ctx, doing(boat), speed + (small ? 9 : 12), h * 0.89, small ? 12 : 19, INK, { weight: 600, most: w - speed - (small ? 16 : 54) });
}

// Name and clock, then the facts in a row
function raceStrip(ctx, w, race, { clock, facts, say }) {
  const first = 250;
  plate(ctx, 0, 0, first, 62, LOUD);
  write(ctx, race.name, 12, 21, 16, INK, { most: first - 24 });
  const wide = write(ctx, clock[0], 12, 50, 16, INK, { weight: 600 });
  write(ctx, clock[1], 20 + wide, 51, 28, INK);
  const each = 126;
  plate(ctx, first, 0, w - first, 62, INK, 14);
  facts.forEach(([name, text], i) => {
    if (i) { ctx.globalAlpha = 0.35; ctx.fillStyle = PALE; ctx.fillRect(first + i * each, 12, 1, 38); ctx.globalAlpha = 1; }
    write(ctx, name, first + i * each + 14, 22, 14, PALE, { weight: 600 });
    write(ctx, text, first + i * each + 14, 50, 26, WHITE, { most: each - 18 });
  });
  if (!say) return;
  // In two lines
  const x = first + facts.length * each + 14;
  const words = say.split(' ');
  let line = words.shift();
  font(ctx, 16, 600);
  while (words.length && ctx.measureText(line + ' ' + words[0]).width < w - x - 14) line += ' ' + words.shift();
  write(ctx, line, x, 25, 16, WHITE, { weight: 600 });
  write(ctx, words.join(' '), x, 46, 16, WHITE, { weight: 600, most: w - x - 14 });
}

// On a phone: the clock, and the two facts that matter most
function smallRace(ctx, w, race) {
  const { clock, facts } = story(race);
  plate(ctx, 0, 0, w, 30, LOUD);
  write(ctx, clock[0], 10, 21, 14, INK, { weight: 600 });
  write(ctx, clock[1], w - 10, 22, 20, INK, { align: 'right' });
  plate(ctx, 0, 30, w, 32, INK, 8);
  const place = facts[0]?.[0] === 'PLACE' ? facts.shift()[1] : '';
  write(ctx, place, 10, 53, 19, WHITE);
  if (facts[0]) write(ctx, facts[0].join(' '), w - 14, 53, 16, WHITE, { align: 'right', weight: 600 });
}

// The boats nearby, the nearest first. They glide to their new row when that changes
const rowOf = {};
function nearest(boat) {
  const rad = Math.PI / 180;
  return mv.nearby.map(({ name, lat, lng }) => ({ name, nm: Math.hypot((lat - boat.lat) * 60, ((lng - boat.lng + 540) % 360 - 180) * 60 * Math.cos(boat.lat * rad)) })).sort((a, b) => a.nm - b.nm);
}
function nearby(ctx, w, list, dt) {
  plate(ctx, 0, 0, w, 30, LOUD, 8);
  write(ctx, 'NEARBY', 12, 21, 17, INK);
  write(ctx, 'NM', w - 16, 21, 14, INK, { align: 'right', weight: 600 });
  list.forEach(({ name, nm }, i) => {
    rowOf[name] = (rowOf[name] ?? i) + (i - (rowOf[name] ?? i)) * Math.min(1, dt * 5);
    const y = 32 + rowOf[name] * 30;
    plate(ctx, 0, y, w, 28, i % 2 ? INK : ROW, 8);
    write(ctx, name, 12, y + 20, 17, WHITE, { weight: 600, most: w - 84 });
    write(ctx, miles(nm), w - 16, y + 20, 17, LOUD, { align: 'right' });
  });
}

// The wind: an arrow that blows as you see it in the picture, its speed and gusts
function wind(ctx, boat, bearing) {
  plate(ctx, 0, 0, 200, 92, INK, 12);
  plate(ctx, 0, 0, 82, 92, BLUE);
  if (known(boat.twd)) {
    ctx.save();
    ctx.translate(41, 46);
    ctx.rotate((boat.twd + 180 - bearing) * Math.PI / 180); // it comes from twd
    ctx.fillStyle = LOUD;
    ctx.beginPath();
    ctx.moveTo(0, -31); ctx.lineTo(20, 24); ctx.lineTo(0, 12); ctx.lineTo(-20, 24);
    ctx.fill();
    ctx.restore();
  }
  write(ctx, 'WIND ' + (known(boat.twd) ? POINTS[Math.round(boat.twd / 22.5) % 16] : ''), 94, 23, 16, PALE, { weight: 600 });
  const w = write(ctx, known(boat.tws) ? boat.tws.toFixed(0) : '--', 94, 58, 38, WHITE);
  write(ctx, 'kn', 99 + w, 58, 17, WHITE, { weight: 600 });
  write(ctx, 'Gusts ' + (known(mv.weather?.gustKnots) ? mv.weather.gustKnots.toFixed(0) : '--'), 94, 80, 16, LOUD, { weight: 600 });
}

mv.on('frame', ({ ctx, width, height, dt, time: now, boat, camera, photo }) => {
  if (photo || !boat) return;
  time = now;
  [INK, BLUE, LOUD, PALE, WHITE, ROW] = COLORS[mv.palette] ?? COLORS.day;
  const race = mv.race;
  if (width <= 700 || height <= 500) { // a phone: one graphic, about the race when there is one
    const spot = mv.free({ width: 192, height: 62, near: 'bottom-left' });
    if (!spot) return;
    enter(ctx, race ? 'small race' : 'small boat', spot.x, spot.y, 192, 62, () => (race ? smallRace(ctx, 192, race) : lowerThird(ctx, 192, boat, true)));
    return;
  }
  // The most important first; each keeps clear of the ones before it
  const avoid = [];
  const show = (name, w, h, near, draw) => {
    const spot = mv.free({ width: w, height: h, near, avoid });
    if (!spot) { delete since[name]; return; }
    avoid.push({ left: spot.x, top: spot.y, width: w, height: h });
    enter(ctx, name, spot.x, spot.y, w, h, draw);
  };
  const third = width > 1000 ? 480 : 380;
  show('third', third, 88, 'bottom', () => lowerThird(ctx, third, boat, false));
  const told = race && story(race), strip = told && 250 + told.facts.length * 126 + (told.say ? 260 : 0);
  if (race) show('race' + race.name, strip, 62, 'bottom', () => raceStrip(ctx, strip, race, told));
  show('wind', 200, 92, 'top-right', () => wind(ctx, boat, camera?.bearing ?? 0));
  const list = known(boat.lat) ? nearest(boat).slice(0, 5) : [];
  if (list.length) show('nearby', 230, 32 + list.length * 30, 'top-left', () => nearby(ctx, 230, list, dt));
});
`;
