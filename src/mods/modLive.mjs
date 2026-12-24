// Copied from marineverse-frontend/src/globe3d/mods/modLive.mjs by scripts/copy-mods.mjs. Change it there.
// What is going on around the boat, for the look of a mod: numbers as CSS variables, --live-wind: 18.2, and what they mean as attributes of the view,
// [data-live-sea="rough"], both on the scene's frame. A script gets the same: mv.on('live'). Nothing is there that isn't known.

const step = (value, steps) => (value === null ? null : steps.find(([below]) => value < below)[1]);
const WIND = [[1, 'calm'], [11, 'light'], [17, 'moderate'], [28, 'fresh'], [34, 'strong'], [Infinity, 'gale']]; // knots
const SEA = [[0.1, 'calm'], [0.5, 'smooth'], [1.25, 'slight'], [2.5, 'moderate'], [4, 'rough'], [Infinity, 'high']]; // metres, as sailors name them
const WEATHER = [[2, 'clear'], [4, 'cloudy'], [45, 'cloudy'], [49, 'fog'], [68, 'rain'], [78, 'snow'], [83, 'rain'], [87, 'snow'], [Infinity, 'thunder']]; // WMO codes
const SUN = [[-6, 'night'], [6, 'dusk'], [Infinity, 'day']];
// Where in the world: roughly, for a look. The first box the boat is in: [name, south, north, west, east]
const REGIONS = [['japan', 30, 38, 129.5, 142], ['japan', 38, 46, 138.5, 149], ['japan', 24, 30, 123.5, 132], ['caribbean', 9, 24, -88, -59], ['caribbean', 24, 27.5, -79.5, -70], ['mediterranean', 30, 41.5, -5.6, 36.5], ['mediterranean', 41.5, 44.5, 2.5, 20], ['mediterranean', 44.5, 46, 11.5, 16],
  ['europe', 34, 72, -26, 45], ['middle-east', 12, 31, 32, 62], ['southeast-asia', -10, 18, 92, 128], ['east-asia', 18, 54, 105, 145], ['south-asia', -2, 28, 62, 92], ['australia', -45, -10, 112, 156], ['new-zealand', -48, -33, 165, 180],
  ['pacific-islands', -28, 25, 145, 180], ['pacific-islands', -28, 24, -180, -130], ['central-america', 7, 23, -110, -77], ['north-america', 23, 72, -170, -52], ['south-america', -23, 13, -93, -33], ['south-america', -57, -23, -82, -45],
  ['africa', 4, 38, -19, 52], ['africa', -36, 4, 7, 52]];
const inBox = (lat, lng) => ([, south, north, west, east]) => lat >= south && lat <= north && lng >= west && lng <= east;
const oceanOf = (lat, lng) => (lat > 66 ? 'arctic' : lat < -60 ? 'antarctic' : lng > -70 && lng < 20 ? 'atlantic' : lng >= 20 && lng < 147 && lat < 30 ? 'indian-ocean' : 'pacific');
export const regionOf = (lat, lng) => REGIONS.find(inBox(lat, lng))?.[0] ?? oceanOf(lat, lng);
const CLIMATE = [[23.5, 'tropical'], [35, 'subtropical'], [60, 'temperate'], [Infinity, 'polar']]; // degrees from the equator
const COAST_NM = 12;
// A port's name as a word for CSS: "Port of São Tomé" is port-of-sao-tome
const word = name => name?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || null;
const number = value => (Number.isFinite(value) ? value : null);
const known = object => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== null && value !== undefined));

// boat: as a script gets it (ModLayer's boatFor). weather: likewise (weatherFor), or null. sun: its height at the boat in degrees, or null. { values: { speed: 5.2 }, states: { sea: 'rough' } }
export function liveOf(boat, weather, sun = null, now = new Date()) {
  const placed = Number.isFinite(boat.lat) && Number.isFinite(boat.lng);
  // The ship's clock: a zone for every 15 degrees
  const hour = placed ? (now.getUTCHours() + now.getUTCMinutes() / 60 + Math.round(boat.lng / 15) + 24) % 24 : null;
  const wind = number(boat.tws) ?? number(weather?.windKnots);
  const waves = number(weather?.waveMetres);
  return {
    values: known({
      speed: number(boat.sog) ?? number(boat.stw), heading: number(boat.hdg), course: number(boat.cog), wind, 'wind-from': number(boat.twd) ?? number(weather?.windFrom), 'wind-angle': number(boat.twa), 'apparent-wind': number(boat.aws), 'apparent-angle': number(boat.awa),
      gust: number(weather?.gustKnots), waves, 'waves-from': number(weather?.waveFrom), temperature: number(weather?.temperature), pressure: number(weather?.pressure), cloud: number(weather?.cloudPercent), visibility: number(weather?.visibilityMetres),
      battery: number(boat.motor?.battery), throttle: boat.motor?.on ? number(boat.motor.throttle) : 0, land: number(boat.landNm), port: number(boat.portNm), lat: number(boat.lat), lng: number(boat.lng), hour, 'my-hour': now.getHours() + now.getMinutes() / 60, sun,
    }),
    states: known({
      wind: step(wind, WIND), sea: step(waves, SEA), weather: step(number(weather?.code), WEATHER), daylight: step(sun, SUN),
      boat: boat.anchor ? 'anchored' : boat.motor?.on ? 'motoring' : (boat.sails?.main > 0 || boat.sails?.jib > 0) && (number(boat.stw) ?? 0) > 0.1 ? 'sailing' : 'still',
      place: boat.inPort ? 'port' : step(number(boat.landNm), [[COAST_NM, 'coast'], [Infinity, 'sea']]), port: word(boat.port),
      region: placed ? regionOf(boat.lat, boat.lng) : null, climate: placed ? step(Math.abs(boat.lat), CLIMATE) : null, hemisphere: placed ? (boat.lat < 0 ? 'south' : 'north') : null,
      tack: boat.twa === null || boat.twa === undefined ? null : boat.twa < 0 ? 'port' : 'starboard',
    }),
  };
}

export const LIVE_VALUES = ['speed', 'heading', 'course', 'wind', 'wind-from', 'wind-angle', 'apparent-wind', 'apparent-angle', 'gust', 'waves', 'waves-from', 'temperature', 'pressure', 'cloud', 'visibility', 'battery', 'throttle', 'land', 'port', 'lat', 'lng', 'hour', 'my-hour', 'sun'];
export const LIVE_STATES = { wind: WIND.map(([, name]) => name), sea: SEA.map(([, name]) => name), weather: ['clear', 'cloudy', 'fog', 'rain', 'snow', 'thunder'], daylight: ['day', 'dusk', 'night'], boat: ['sailing', 'motoring', 'anchored', 'still'], tack: ['port', 'starboard'], place: ['port', 'coast', 'sea'],
  region: [...new Set(REGIONS.map(([name]) => name)), 'atlantic', 'pacific', 'indian-ocean', 'arctic', 'antarctic'], climate: CLIMATE.map(([, name]) => name), hemisphere: ['north', 'south'] };

// On the frame. before: what this gave last time; it writes only what changed, as every write makes the browser look at the styles again. values: only when
// the mod's CSS uses them
export function showLive(frame, live, before = { values: {}, states: {} }, { values: wanted = true } = {}) {
  const values = Object.fromEntries(Object.entries(wanted ? live.values : {}).map(([name, value]) => [name, String(Math.round(value * 100) / 100)]));
  for (const name of new Set([...Object.keys(before.values), ...Object.keys(values)])) if (before.values[name] !== values[name]) { if (values[name] === undefined) frame.style.removeProperty(`--live-${name}`); else frame.style.setProperty(`--live-${name}`, values[name]); }
  for (const name of new Set([...Object.keys(before.states), ...Object.keys(live.states)])) if (before.states[name] !== live.states[name]) { if (live.states[name] === undefined) frame.removeAttribute(`data-live-${name}`); else frame.setAttribute(`data-live-${name}`, live.states[name]); }
  return { values, states: live.states };
}
