// Copied from marineverse-frontend/src/globe3d/mods/examples/woodblock.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Woodblock

=== shader.glsl
// Woodblock: a Japanese print. A few inks, lines cut along our waves, foam left as paper
const float CUTS = 5.0; // slider 1.5 to 14.0: Lines in the waves
const float STROKES = 0.8; // slider 0.0 to 1.0: Short strokes
const float CLOUDS = 1.0; // slider 0.0 to 2.0: Clouds
const float FOAM = 1.0; // slider 0.0 to 2.0: Foam
const vec3 PAPER = vec3(0.86, 0.78, 0.62);
const vec3 INDIGO = vec3(0.010, 0.045, 0.145);
const vec3 BLUE = vec3(0.045, 0.190, 0.380);
const vec3 PALE = vec3(0.34, 0.56, 0.62);
const vec3 RED = vec3(0.78, 0.075, 0.035);
float light(Now n) { return mix(0.10, 1.0, n.daylight); }
float night(Now n) { return 1.0 - smoothstep(0.0, 0.5, n.daylight); }
float evening(Now n) { return (1.0 - smoothstep(0.03, 0.30, n.sun.y)) * smoothstep(-0.22, -0.02, n.sun.y); }

vec3 sky(Sky s, Now n) {
  float up = s.way.y;
  float around = atan(s.way.x, s.way.z);
  // Inks that run into each other from the horizon up
  float at = up + noise(vec2(around * 90.0, up * 14.0)) * 0.025;
  vec3 c = mix(PAPER, PALE * 1.25, smoothstep(0.05, 0.30, at));
  c = mix(c, BLUE, smoothstep(0.26, 0.62, at));
  c = mix(c, INDIGO * 1.6, smoothstep(0.62, 0.95, at));
  c = mix(c, vec3(0.80, 0.26, 0.10), (1.0 - smoothstep(0.0, 0.17, at)) * evening(n));
  c = mix(c, vec3(0.36, 0.40, 0.42), n.gray * 0.75);
  float disc = 1.0 - smoothstep(0.055, 0.057, length(s.way - normalize(n.sun + vec3(0.0, 0.03, 0.0))));
  c = mix(c, RED, disc * (1.0 - n.gray));

  // Clouds as flat shapes with an outline: more of them when there are more
  float band = noise(vec2(around * 3.0 + n.time * 0.004, up * 16.0)) * 0.65 + noise(vec2(around * 9.0, up * 34.0)) * 0.35;
  band *= smoothstep(0.015, 0.10, up) * (1.0 - smoothstep(0.55, 0.9, up));
  float level = mix(0.72, 0.42, clamp(n.cover * CLOUDS, 0.0, 1.3));
  float cloud = smoothstep(level, level + 0.012, band);
  c = mix(c, mix(PAPER * 1.12, vec3(0.30, 0.33, 0.36), n.gray), cloud);
  c = mix(c, mix(PAPER * 0.86, vec3(0.20, 0.23, 0.27), n.gray), smoothstep(level + 0.07, level + 0.082, band));
  c = mix(c, vec3(0.72, 0.36, 0.22), cloud * evening(n) * 0.4 * (1.0 - n.gray));
  c = mix(c, INDIGO, (cloud - smoothstep(level + 0.012, level + 0.024, band)) * 0.65);

  // At night one deep ink, the moon left as paper
  c = mix(c, mix(INDIGO * 3.0, INDIGO * 7.0, 1.0 - smoothstep(0.0, 0.25, up)), night(n) * (1.0 - cloud * 0.35));
  c = mix(c, PAPER * 9.0, night(n) * (1.0 - smoothstep(0.045, 0.047, length(s.way - n.moon))) * step(0.001, n.moonlight));

  // Lightning: a new crooked line for each
  float turn = around - n.strike * 6.2832;
  float crooked = (noise(vec2(up * 22.0, n.strike * 91.0)) - 0.5) * 0.20 + (hash(vec2(floor(up * 34.0), n.strike * 17.0)) - 0.5) * 0.05;
  float line = 1.0 - smoothstep(0.006 - up * 0.008, 0.0075 - up * 0.008, abs(sin(turn) + crooked));
  line *= step(0.0, cos(turn)) * step(up, 0.40) * step(0.05, n.flash);
  return mix(c * light(n), vec3(1.0, 0.96, 0.80), max(line, n.flash * 0.12));
}

vec3 water(Water w, Now n) {
  float steep = length(w.normal.xz) / max(w.normal.y, 0.2);
  // Three inks, by height and by the side of the wave
  float tone = w.height / max(n.waves, 0.35) * 0.8 - dot(w.normal.xz, n.windWay) * 0.7 + (noise(w.rest * vec2(9.0, 1.3)) - 0.5) * 0.09;
  vec3 c = mix(INDIGO, BLUE, smoothstep(-0.30, -0.27, tone));
  c = mix(c, PALE, smoothstep(0.24, 0.27, tone));
  // Lines along the slope, closer where it is steep
  float width = fwidth(tone * CUTS);
  float cut = 1.0 - smoothstep(0.03, 0.05 + width, abs(fract(tone * CUTS + noise(w.rest * 0.35) * 0.8) - 0.5));
  c = mix(c, INDIGO * 0.7, cut * (1.0 - smoothstep(0.25, 0.7, width)) * smoothstep(0.02, 0.14, steep) * 0.75);

  // On smooth water short strokes that come and go
  vec2 lie = vec2(dot(w.rest, vec2(-n.windWay.y, n.windWay.x)), dot(w.rest, n.windWay));
  float row = floor(lie.y / 0.9);
  float stroke = smoothstep(0.62, 0.66, noise(vec2(lie.x * 0.45 + hash(vec2(row, 3.0)) * 50.0, row * 7.3 + n.time * 0.12)));
  stroke *= 1.0 - smoothstep(0.10, 0.16, abs(fract(lie.y / 0.9) - 0.5 + (noise(lie * 0.8) - 0.5) * 0.35));
  stroke *= (1.0 - smoothstep(25.0, 90.0, w.far)) * (1.0 - smoothstep(0.8, 2.0, w.height + steep * 3.0) * 0.7);
  c = mix(c, mix(INDIGO, PALE, step(0.5, hash(vec2(row, 9.0)))), stroke * STROKES);

  // A low sun lies on it in red
  float path = length(normalize(-w.view.xz + vec2(0.0001)) - normalize(n.sun.xz + vec2(0.0001))) * (0.6 + 0.8 * noise(w.rest * vec2(0.6, 2.2)));
  c = mix(c, vec3(0.78, 0.14, 0.06), (1.0 - smoothstep(0.02, 0.12, path)) * evening(n) * smoothstep(0.45, 0.5, noise(w.rest * 1.3)) * (1.0 - n.gray) * 0.9);

  // Foam: paper, with a dark rim and fingers
  float foam = (w.foam + w.wake * 1.1) * FOAM - (w.bubbles.g * 0.35 + noise(w.rest * 2.3) * 0.2) * 0.55;
  c = mix(c, INDIGO * 0.8, smoothstep(0.20, 0.23, foam) * 0.8);
  c = mix(c, PAPER * 1.18, smoothstep(0.30, 0.33, foam));
  c = mix(c, vec3(0.50, 0.16, 0.08), evening(n) * 0.45 * smoothstep(-0.1, 0.3, tone) * (1.0 - smoothstep(0.30, 0.33, foam)));
  c = mix(c, c * vec3(0.45, 0.60, 1.0) + INDIGO * 1.5, night(n));
  c = mix(c, c * vec3(0.62, 0.66, 0.70), n.gray * 0.7) * light(n) * mix(0.8, 1.0, w.shadow);
  return mix(c, skyAt(vec3(-w.view.x, 0.012, -w.view.z), n), smoothstep(120.0, 2600.0, w.far) * 0.85);
}

=== shader.wgsl
// Woodblock: a Japanese print. A few inks, lines cut along our waves, foam left as paper
const CUTS = 5.0; // slider 1.5 to 14.0: Lines in the waves
const STROKES = 0.8; // slider 0.0 to 1.0: Short strokes
const CLOUDS = 1.0; // slider 0.0 to 2.0: Clouds
const FOAM = 1.0; // slider 0.0 to 2.0: Foam
const PAPER = vec3f(0.86, 0.78, 0.62);
const INDIGO = vec3f(0.010, 0.045, 0.145);
const BLUE = vec3f(0.045, 0.190, 0.380);
const PALE = vec3f(0.34, 0.56, 0.62);
const RED = vec3f(0.78, 0.075, 0.035);
fn light(n: Now) -> f32 { return mix(0.10, 1.0, n.daylight); }
fn night(n: Now) -> f32 { return 1.0 - smoothstep(0.0, 0.5, n.daylight); }
fn evening(n: Now) -> f32 { return (1.0 - smoothstep(0.03, 0.30, n.sun.y)) * smoothstep(-0.22, -0.02, n.sun.y); }

fn sky(s: Sky, n: Now) -> vec3f {
  let up = s.way.y;
  let around = atan2(s.way.x, s.way.z);
  // Inks that run into each other from the horizon up
  let at = up + noise(vec2f(around * 90.0, up * 14.0)) * 0.025;
  var c = mix(PAPER, PALE * 1.25, smoothstep(0.05, 0.30, at));
  c = mix(c, BLUE, smoothstep(0.26, 0.62, at));
  c = mix(c, INDIGO * 1.6, smoothstep(0.62, 0.95, at));
  c = mix(c, vec3f(0.80, 0.26, 0.10), (1.0 - smoothstep(0.0, 0.17, at)) * evening(n));
  c = mix(c, vec3f(0.36, 0.40, 0.42), n.gray * 0.75);
  let disc = 1.0 - smoothstep(0.055, 0.057, length(s.way - normalize(n.sun + vec3f(0.0, 0.03, 0.0))));
  c = mix(c, RED, disc * (1.0 - n.gray));

  // Clouds as flat shapes with an outline: more of them when there are more
  var band = noise(vec2f(around * 3.0 + n.time * 0.004, up * 16.0)) * 0.65 + noise(vec2f(around * 9.0, up * 34.0)) * 0.35;
  band *= smoothstep(0.015, 0.10, up) * (1.0 - smoothstep(0.55, 0.9, up));
  let level = mix(0.72, 0.42, clamp(n.cover * CLOUDS, 0.0, 1.3));
  let cloud = smoothstep(level, level + 0.012, band);
  c = mix(c, mix(PAPER * 1.12, vec3f(0.30, 0.33, 0.36), n.gray), cloud);
  c = mix(c, mix(PAPER * 0.86, vec3f(0.20, 0.23, 0.27), n.gray), smoothstep(level + 0.07, level + 0.082, band));
  c = mix(c, vec3f(0.72, 0.36, 0.22), cloud * evening(n) * 0.4 * (1.0 - n.gray));
  c = mix(c, INDIGO, (cloud - smoothstep(level + 0.012, level + 0.024, band)) * 0.65);

  // At night one deep ink, the moon left as paper
  c = mix(c, mix(INDIGO * 3.0, INDIGO * 7.0, 1.0 - smoothstep(0.0, 0.25, up)), night(n) * (1.0 - cloud * 0.35));
  c = mix(c, PAPER * 9.0, night(n) * (1.0 - smoothstep(0.045, 0.047, length(s.way - n.moon))) * step(0.001, n.moonlight));

  // Lightning: a new crooked line for each
  let turn = around - n.strike * 6.2832;
  let crooked = (noise(vec2f(up * 22.0, n.strike * 91.0)) - 0.5) * 0.20 + (hash(vec2f(floor(up * 34.0), n.strike * 17.0)) - 0.5) * 0.05;
  var line = 1.0 - smoothstep(0.006 - up * 0.008, 0.0075 - up * 0.008, abs(sin(turn) + crooked));
  line *= step(0.0, cos(turn)) * step(up, 0.40) * step(0.05, n.flash);
  return mix(c * light(n), vec3f(1.0, 0.96, 0.80), max(line, n.flash * 0.12));
}

fn water(w: Water, n: Now) -> vec3f {
  let steep = length(w.normal.xz) / max(w.normal.y, 0.2);
  // Three inks, by height and by the side of the wave
  let tone = w.height / max(n.waves, 0.35) * 0.8 - dot(w.normal.xz, n.windWay) * 0.7 + (noise(w.rest * vec2f(9.0, 1.3)) - 0.5) * 0.09;
  var c = mix(INDIGO, BLUE, smoothstep(-0.30, -0.27, tone));
  c = mix(c, PALE, smoothstep(0.24, 0.27, tone));
  // Lines along the slope, closer where it is steep
  let width = fwidth(tone * CUTS);
  let cut = 1.0 - smoothstep(0.03, 0.05 + width, abs(fract(tone * CUTS + noise(w.rest * 0.35) * 0.8) - 0.5));
  c = mix(c, INDIGO * 0.7, cut * (1.0 - smoothstep(0.25, 0.7, width)) * smoothstep(0.02, 0.14, steep) * 0.75);

  // On smooth water short strokes that come and go
  let lie = vec2f(dot(w.rest, vec2f(-n.windWay.y, n.windWay.x)), dot(w.rest, n.windWay));
  let row = floor(lie.y / 0.9);
  var stroke = smoothstep(0.62, 0.66, noise(vec2f(lie.x * 0.45 + hash(vec2f(row, 3.0)) * 50.0, row * 7.3 + n.time * 0.12)));
  stroke *= 1.0 - smoothstep(0.10, 0.16, abs(fract(lie.y / 0.9) - 0.5 + (noise(lie * 0.8) - 0.5) * 0.35));
  stroke *= (1.0 - smoothstep(25.0, 90.0, w.far)) * (1.0 - smoothstep(0.8, 2.0, w.height + steep * 3.0) * 0.7);
  c = mix(c, mix(INDIGO, PALE, step(0.5, hash(vec2f(row, 9.0)))), stroke * STROKES);

  // A low sun lies on it in red
  let path = length(normalize(-w.view.xz + vec2f(0.0001)) - normalize(n.sun.xz + vec2f(0.0001))) * (0.6 + 0.8 * noise(w.rest * vec2f(0.6, 2.2)));
  c = mix(c, vec3f(0.78, 0.14, 0.06), (1.0 - smoothstep(0.02, 0.12, path)) * evening(n) * smoothstep(0.45, 0.5, noise(w.rest * 1.3)) * (1.0 - n.gray) * 0.9);

  // Foam: paper, with a dark rim and fingers
  let foam = (w.foam + w.wake * 1.1) * FOAM - (w.bubbles.g * 0.35 + noise(w.rest * 2.3) * 0.2) * 0.55;
  c = mix(c, INDIGO * 0.8, smoothstep(0.20, 0.23, foam) * 0.8);
  c = mix(c, PAPER * 1.18, smoothstep(0.30, 0.33, foam));
  c = mix(c, vec3f(0.50, 0.16, 0.08), evening(n) * 0.45 * smoothstep(-0.1, 0.3, tone) * (1.0 - smoothstep(0.30, 0.33, foam)));
  c = mix(c, c * vec3f(0.45, 0.60, 1.0) + INDIGO * 1.5, night(n));
  c = mix(c, c * vec3f(0.62, 0.66, 0.70), n.gray * 0.7) * light(n) * mix(0.8, 1.0, w.shadow);
  return mix(c, skyAt(vec3f(-w.view.x, 0.012, -w.view.z), n), smoothstep(120.0, 2600.0, w.far) * 0.85);
}
`;
