// Copied from marineverse-frontend/src/globe3d/mods/examples/retro.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Retro sunset

=== shader.glsl
// Retro sunset: the big striped sun of 1985, where the real sun is, in a sky of pink and violet
const float SUN = 1.0; // slider 0.3 to 2.5: Size of the sun
const float HEIGHT = 0.12; // slider -0.1 to 0.6: Height of the sun
const float STRIPES = 1.0; // slider 0.0 to 2.0: Stripes
const float CLOUDS = 1.0; // slider 0.0 to 1.5: Clouds

vec3 sky(Sky s, Now n) {
  float up = s.way.y;
  float lamp = 0.22 + 0.78 * smoothstep(0.0, 0.5, n.daylight);
  vec2 toSun = normalize(n.sun.xz + vec2(0.0001, 0.0));
  float side = dot(normalize(s.way.xz + vec2(0.0001)), toSun) * 0.5 + 0.5;

  // From the horizon up: orange, pink, violet, night blue. Warmest under the sun
  vec3 c = mix(vec3(0.98, 0.30, 0.10), vec3(0.80, 0.085, 0.30), smoothstep(0.0, 0.16, up));
  c = mix(c, vec3(0.26, 0.035, 0.36), smoothstep(0.10, 0.40, up));
  c = mix(c, vec3(0.030, 0.012, 0.135), smoothstep(0.32, 0.85, up));
  c = mix(c * vec3(0.42, 0.45, 0.85), c, side * side);

  // The sun: a flat disc, cut by stripes that get wider to the bottom
  float size = 0.17 * SUN;
  vec3 ahead = normalize(vec3(toSun.x, HEIGHT, toSun.y));
  vec3 right = normalize(vec3(ahead.z, 0.0, -ahead.x));
  vec2 at = vec2(dot(s.way, right), dot(s.way, cross(ahead, right))) / size;
  float front = step(0.0, dot(s.way, ahead));
  float far = length(at);
  float disc = (1.0 - smoothstep(0.985, 1.0, far)) * front;
  float down = clamp(0.30 - at.y, 0.0, 1.30);
  float cut = smoothstep(0.0, 0.04, abs(fract(down * 5.0) - 0.5) - (0.46 - down * 0.24 * STRIPES)) * step(0.02, down) * step(0.01, STRIPES);
  vec3 sun = mix(vec3(1.25, 0.10, 0.36), vec3(1.30, 0.80, 0.10), smoothstep(-0.80, 0.80, at.y)) * mix(vec3(1.0, 0.55, 0.9), vec3(1.0), lamp);
  c += vec3(0.95, 0.20, 0.30) * exp(-far * 1.35) * 0.75 * front;
  c = mix(c, mix(sun, c * vec3(0.30, 0.22, 0.45), cut), disc);

  // Our clouds, in the colours of this sky, behind the sun
  float bright = dot(s.clouds, vec3(0.30, 0.59, 0.11)) / (0.02 + n.daylight);
  vec3 cloud = mix(vec3(0.13, 0.025, 0.22), vec3(1.05, 0.36, 0.42), clamp(bright, 0.0, 1.0) * (0.35 + 0.65 * side));
  c = mix(c, cloud, clamp(s.cloud * CLOUDS, 0.0, 1.0) * 0.62 * (1.0 - disc) * smoothstep(0.02, 0.14, up));
  return c * lamp + vec3(0.8, 0.6, 1.0) * n.flash * (0.08 + 0.3 * s.cloud);
}

=== shader.wgsl
// Retro sunset: the big striped sun of 1985, where the real sun is, in a sky of pink and violet
const SUN = 1.0; // slider 0.3 to 2.5: Size of the sun
const HEIGHT = 0.12; // slider -0.1 to 0.6: Height of the sun
const STRIPES = 1.0; // slider 0.0 to 2.0: Stripes
const CLOUDS = 1.0; // slider 0.0 to 1.5: Clouds

fn sky(s: Sky, n: Now) -> vec3f {
  let up = s.way.y;
  let lamp = 0.22 + 0.78 * smoothstep(0.0, 0.5, n.daylight);
  let toSun = normalize(n.sun.xz + vec2f(0.0001, 0.0));
  let side = dot(normalize(s.way.xz + vec2f(0.0001)), toSun) * 0.5 + 0.5;

  // From the horizon up: orange, pink, violet, night blue. Warmest under the sun
  var c = mix(vec3f(0.98, 0.30, 0.10), vec3f(0.80, 0.085, 0.30), smoothstep(0.0, 0.16, up));
  c = mix(c, vec3f(0.26, 0.035, 0.36), smoothstep(0.10, 0.40, up));
  c = mix(c, vec3f(0.030, 0.012, 0.135), smoothstep(0.32, 0.85, up));
  c = mix(c * vec3f(0.42, 0.45, 0.85), c, side * side);

  // The sun: a flat disc, cut by stripes that get wider to the bottom
  let size = 0.17 * SUN;
  let ahead = normalize(vec3f(toSun.x, HEIGHT, toSun.y));
  let right = normalize(vec3f(ahead.z, 0.0, -ahead.x));
  let at = vec2f(dot(s.way, right), dot(s.way, cross(ahead, right))) / size;
  let front = step(0.0, dot(s.way, ahead));
  let far = length(at);
  let disc = (1.0 - smoothstep(0.985, 1.0, far)) * front;
  let down = clamp(0.30 - at.y, 0.0, 1.30);
  let cut = smoothstep(0.0, 0.04, abs(fract(down * 5.0) - 0.5) - (0.46 - down * 0.24 * STRIPES)) * step(0.02, down) * step(0.01, STRIPES);
  let sun = mix(vec3f(1.25, 0.10, 0.36), vec3f(1.30, 0.80, 0.10), smoothstep(-0.80, 0.80, at.y)) * mix(vec3f(1.0, 0.55, 0.9), vec3f(1.0), lamp);
  c += vec3f(0.95, 0.20, 0.30) * exp(-far * 1.35) * 0.75 * front;
  c = mix(c, mix(sun, c * vec3f(0.30, 0.22, 0.45), cut), disc);

  // Our clouds, in the colours of this sky, behind the sun
  let bright = dot(s.clouds, vec3f(0.30, 0.59, 0.11)) / (0.02 + n.daylight);
  let cloud = mix(vec3f(0.13, 0.025, 0.22), vec3f(1.05, 0.36, 0.42), clamp(bright, 0.0, 1.0) * (0.35 + 0.65 * side));
  c = mix(c, cloud, clamp(s.cloud * CLOUDS, 0.0, 1.0) * 0.62 * (1.0 - disc) * smoothstep(0.02, 0.14, up));
  return c * lamp + vec3f(0.8, 0.6, 1.0) * n.flash * (0.08 + 0.3 * s.cloud);
}
`;
