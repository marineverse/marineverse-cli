// Copied from marineverse-frontend/src/globe3d/mods/examples/atlantic.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Atlantic

=== shader.glsl
// Atlantic: a natural sea and sky. Sun, moon, clouds, wind and waves are the real ones of now
const float CLOUDS = 1.0; // slider 0.0 to 2.0: Clouds
const float SMALL = 1.0; // slider 0.0 to 2.5: Small waves
const float FOAM = 1.0; // slider 0.0 to 2.0: Foam
const float AURORA = 1.0; // slider 0.0 to 3.0: Northern lights
float fbm(vec2 at) {
  float sum = 0.0;
  float part = 0.53;
  vec2 p = at;
  for (int i = 0; i < 4; i++) {
    sum += part * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    part *= 0.5;
  }
  return sum;
}
vec2 level(vec3 way) { return normalize(way.xz + vec2(0.0001)); }

// The air: blue above, pale at the horizon, warm toward a low sun
vec3 air(vec3 way, Now n) {
  float up = way.y;
  float low = 1.0 - smoothstep(0.02, 0.32, n.sun.y);
  float toSun = max(dot(level(way), level(n.sun)), 0.0);
  float near = max(dot(way, n.sun), 0.0);
  vec3 c = mix(vec3(0.50, 0.68, 0.86), vec3(0.045, 0.17, 0.46), pow(up, 0.42));
  vec3 warm = mix(vec3(0.62, 0.36, 0.34), vec3(1.35, 0.52, 0.14), pow(toSun, 3.0));
  c = mix(c, mix(warm, vec3(0.10, 0.16, 0.38), smoothstep(0.0, 0.42, up)), low * 0.9);
  c += vec3(1.0, 0.72, 0.42) * (pow(near, 14.0) * 0.28 + pow(near, 220.0) * 0.9) * (1.0 - n.gray);
  c = mix(c, vec3(0.30, 0.35, 0.40) * mix(1.15, 0.65, up), smoothstep(0.2, 0.9, n.gray) * 0.9);
  vec3 dark = vec3(0.0025, 0.005, 0.013) * (1.0 + 2.0 * n.moonlight) * mix(1.6, 0.7, up);
  return mix(dark, c, n.daylight);
}

// Curtains of light in a dark sky, two of them
vec3 aurora(vec3 way, Now n) {
  vec2 p = way.xz / (way.y + 0.16);
  float wave = p.x * 1.1 + (noise(vec2(p.y * 0.8 + n.time * 0.03, n.time * 0.02)) - 0.5) * 3.4;
  float folds = 0.35 + 0.65 * noise(vec2(wave * 9.0, p.y * 0.7 + n.time * 0.1));
  float green = pow(1.0 - abs(fract(wave * 0.42) - 0.5) * 2.0, 6.0);
  float violet = pow(1.0 - abs(fract(wave * 0.42 + 0.07) - 0.5) * 2.0, 6.0);
  vec3 c = (vec3(0.03, 0.36, 0.17) * green + vec3(0.17, 0.07, 0.30) * violet) * folds;
  return c * smoothstep(0.02, 0.22, way.y) * (1.0 - smoothstep(0.55, 0.95, way.y)) * 0.9;
}

float bolt(vec3 way, Now n) {
  float turn = atan(way.x, way.z) - n.strike * 6.2832;
  float crooked = (noise(vec2(way.y * 24.0, n.strike * 91.0)) - 0.5) * 0.15 + (noise(vec2(way.y * 90.0, n.strike * 17.0)) - 0.5) * 0.035;
  float off = abs(sin(turn) + crooked);
  float shape = exp(-off * 520.0) * 5.0 + exp(-off * 34.0) * 0.45;
  return shape * step(0.0, cos(turn)) * (1.0 - smoothstep(0.24, 0.34, way.y)) * smoothstep(0.012, 0.016, way.y);
}

vec3 sky(Sky s, Now n) {
  float up = s.way.y;
  vec3 c = air(s.way, n);
  if (n.daylight < 0.1) { c += aurora(s.way, n) * AURORA * (1.0 - n.daylight * 10.0); }
  float disc = 1.0 - smoothstep(0.0062, 0.0078, length(s.way - n.sun));
  c += mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.95, 0.85), smoothstep(0.0, 0.3, n.sun.y)) * disc * 9.0 * (1.0 - n.gray) * n.daylight;

  // One deck of clouds. The same clouds a little nearer to the sun say how much light comes through
  vec2 stretch = vec2(1.0, 1.25);
  vec2 p = s.way.xz / (up + 0.11) * 1.15 + n.windWay * n.time * 0.004;
  float swirl = fbm(p * 0.6 + 7.0) * 0.9;
  float field = fbm(p * stretch + swirl);
  float toward = fbm((p + level(n.sun) * 0.16) * stretch + swirl);
  float edge = mix(0.66, 0.16, clamp(max(n.cover, smoothstep(0.45, 0.8, n.gray)) * CLOUDS, 0.0, 1.0));
  float thick = smoothstep(edge, edge + 0.24, field);
  float lit = clamp(0.55 + (field - toward) * 3.6, 0.0, 1.0);
  float low = 1.0 - smoothstep(0.02, 0.32, n.sun.y);
  vec3 light = mix(vec3(1.15, 1.10, 1.02), vec3(1.55, 0.62, 0.26), low);
  vec3 shade = mix(vec3(0.22, 0.28, 0.37), vec3(0.17, 0.15, 0.25), low);
  vec3 cloud = mix(shade, light, lit * lit) * mix(1.0, 0.38, n.gray) * mix(1.0, 0.72, thick);
  cloud += light * (1.0 - thick) * pow(max(dot(s.way, n.sun), 0.0), 10.0) * 0.9 * (1.0 - n.gray);
  cloud = mix(vec3(0.004, 0.006, 0.012) * (1.0 + 3.0 * n.moonlight * lit), cloud, n.daylight);
  c = mix(c, cloud, thick * smoothstep(0.0, 0.10, up) * 0.94);

  // Rain hangs under the clouds, and lightning lights them
  float shaft = smoothstep(0.35, 0.8, noise(s.way.xz * 5.0 + n.windWay * n.time * 0.02)) * (1.0 - smoothstep(0.0, 0.35, up));
  c *= 1.0 - 0.35 * n.rain * shaft;
  if (n.flash > 0.0) { c += vec3(0.70, 0.74, 1.0) * n.flash * (0.10 + 0.25 * thick + bolt(s.way, n)); }
  return c;
}

vec3 water(Water w, Now n) {
  // Small waves on ours, that fade before they flicker
  float choppy = mix(0.12, 0.65, smoothstep(2.0, 25.0, n.wind)) * SMALL / (1.0 + w.far * 0.018);
  vec3 normal = normalize(w.normal + vec3(w.ripples.x, 0.0, w.ripples.z) * choppy);
  float facing = max(dot(normal, w.view), 0.0);
  float glancing = 0.02 + 0.98 * pow(1.0 - facing, 5.0) / (1.0 + n.wind * 0.045);

  // The water itself: dark from above, green where the light comes through a crest
  vec3 body = mix(vec3(0.006, 0.040, 0.075), vec3(0.010, 0.115, 0.135), facing * 0.55);
  float through = 0.2 + 0.8 * pow(max(dot(-w.view, normalize(n.sun + vec3(0.0, 0.25, 0.0))), 0.0), 2.0);
  float crest = smoothstep(0.0, 0.9, w.height / max(n.waves, 0.4)) * smoothstep(0.05, 0.45, length(w.normal.xz));
  body += vec3(0.020, 0.165, 0.130) * crest * through * (0.4 + 0.6 * w.shadow);
  body *= mix(0.03, 1.0, n.daylight) * mix(1.0, 0.62, n.gray);

  // The sky in it, and boats in the calm
  vec3 ray = reflect(-w.view, normal);
  float still = 0.15 + 0.45 * smoothstep(14.0, 3.0, n.wind);
  vec3 c = mix(body, mix(skyAt(vec3(ray.x, abs(ray.y) + 0.04, ray.z), n), w.mirror, still), glancing);
  float spark = pow(max(dot(normal, normalize(w.view + n.sun)), 0.0), mix(900.0, 220.0, smoothstep(2.0, 30.0, n.wind)));
  c += w.sunlight * spark * 3.2 * w.shadow * (1.0 - n.gray);

  // Foam with holes in it, over water full of small bubbles
  float amount = clamp((w.foam * 1.1 + w.wake * 0.9) * FOAM, 0.0, 1.0);
  float froth = smoothstep(0.95 - amount * 0.85, 1.30 - amount * 0.75, w.bubbles.r * 0.55 + w.bubbles.g * 0.8);
  float bright = mix(0.03, 1.0, n.daylight) * mix(1.0, 0.7, n.gray);
  vec3 white = (vec3(0.42, 0.50, 0.57) + w.sunlight * (0.12 + 0.38 * max(dot(normal, n.sun), 0.0)) * w.shadow) * (0.7 + 0.45 * w.bubbles.r) * bright;
  c = mix(c, vec3(0.05, 0.22, 0.24) * bright, amount * 0.45);
  c = mix(c, white, froth * 0.92 * smoothstep(0.03, 0.2, amount));

  // Far away the air lies over it
  vec3 far = skyAt(vec3(-w.view.x, 0.02, -w.view.z), n);
  return mix(c, far, 1.0 - exp(-w.far * mix(0.00035, 0.0011, n.gray)));
}

=== shader.wgsl
// Atlantic: a natural sea and sky. Sun, moon, clouds, wind and waves are the real ones of now
const CLOUDS = 1.0; // slider 0.0 to 2.0: Clouds
const SMALL = 1.0; // slider 0.0 to 2.5: Small waves
const FOAM = 1.0; // slider 0.0 to 2.0: Foam
const AURORA = 1.0; // slider 0.0 to 3.0: Northern lights
fn fbm(at: vec2f) -> f32 {
  var sum = 0.0;
  var part = 0.53;
  var p = at;
  for (var i = 0; i < 4; i++) {
    sum += part * noise(p);
    p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p;
    part *= 0.5;
  }
  return sum;
}
fn level(way: vec3f) -> vec2f { return normalize(way.xz + vec2f(0.0001)); }

// The air: blue above, pale at the horizon, warm toward a low sun
fn air(way: vec3f, n: Now) -> vec3f {
  let up = way.y;
  let low = 1.0 - smoothstep(0.02, 0.32, n.sun.y);
  let toSun = max(dot(level(way), level(n.sun)), 0.0);
  let near = max(dot(way, n.sun), 0.0);
  var c = mix(vec3f(0.50, 0.68, 0.86), vec3f(0.045, 0.17, 0.46), pow(up, 0.42));
  let warm = mix(vec3f(0.62, 0.36, 0.34), vec3f(1.35, 0.52, 0.14), pow(toSun, 3.0));
  c = mix(c, mix(warm, vec3f(0.10, 0.16, 0.38), smoothstep(0.0, 0.42, up)), low * 0.9);
  c += vec3f(1.0, 0.72, 0.42) * (pow(near, 14.0) * 0.28 + pow(near, 220.0) * 0.9) * (1.0 - n.gray);
  c = mix(c, vec3f(0.30, 0.35, 0.40) * mix(1.15, 0.65, up), smoothstep(0.2, 0.9, n.gray) * 0.9);
  let dark = vec3f(0.0025, 0.005, 0.013) * (1.0 + 2.0 * n.moonlight) * mix(1.6, 0.7, up);
  return mix(dark, c, n.daylight);
}

// Curtains of light in a dark sky, two of them
fn aurora(way: vec3f, n: Now) -> vec3f {
  let p = way.xz / (way.y + 0.16);
  let wave = p.x * 1.1 + (noise(vec2f(p.y * 0.8 + n.time * 0.03, n.time * 0.02)) - 0.5) * 3.4;
  let folds = 0.35 + 0.65 * noise(vec2f(wave * 9.0, p.y * 0.7 + n.time * 0.1));
  let green = pow(1.0 - abs(fract(wave * 0.42) - 0.5) * 2.0, 6.0);
  let violet = pow(1.0 - abs(fract(wave * 0.42 + 0.07) - 0.5) * 2.0, 6.0);
  let c = (vec3f(0.03, 0.36, 0.17) * green + vec3f(0.17, 0.07, 0.30) * violet) * folds;
  return c * smoothstep(0.02, 0.22, way.y) * (1.0 - smoothstep(0.55, 0.95, way.y)) * 0.9;
}

fn bolt(way: vec3f, n: Now) -> f32 {
  let turn = atan2(way.x, way.z) - n.strike * 6.2832;
  let crooked = (noise(vec2f(way.y * 24.0, n.strike * 91.0)) - 0.5) * 0.15 + (noise(vec2f(way.y * 90.0, n.strike * 17.0)) - 0.5) * 0.035;
  let off = abs(sin(turn) + crooked);
  let shape = exp(-off * 520.0) * 5.0 + exp(-off * 34.0) * 0.45;
  return shape * step(0.0, cos(turn)) * (1.0 - smoothstep(0.24, 0.34, way.y)) * smoothstep(0.012, 0.016, way.y);
}

fn sky(s: Sky, n: Now) -> vec3f {
  let up = s.way.y;
  var c = air(s.way, n);
  if (n.daylight < 0.1) { c += aurora(s.way, n) * AURORA * (1.0 - n.daylight * 10.0); }
  let disc = 1.0 - smoothstep(0.0062, 0.0078, length(s.way - n.sun));
  c += mix(vec3f(1.0, 0.42, 0.12), vec3f(1.0, 0.95, 0.85), smoothstep(0.0, 0.3, n.sun.y)) * disc * 9.0 * (1.0 - n.gray) * n.daylight;

  // One deck of clouds. The same clouds a little nearer to the sun say how much light comes through
  let stretch = vec2f(1.0, 1.25);
  let p = s.way.xz / (up + 0.11) * 1.15 + n.windWay * n.time * 0.004;
  let swirl = fbm(p * 0.6 + 7.0) * 0.9;
  let field = fbm(p * stretch + swirl);
  let toward = fbm((p + level(n.sun) * 0.16) * stretch + swirl);
  let edge = mix(0.66, 0.16, clamp(max(n.cover, smoothstep(0.45, 0.8, n.gray)) * CLOUDS, 0.0, 1.0));
  let thick = smoothstep(edge, edge + 0.24, field);
  let lit = clamp(0.55 + (field - toward) * 3.6, 0.0, 1.0);
  let low = 1.0 - smoothstep(0.02, 0.32, n.sun.y);
  let light = mix(vec3f(1.15, 1.10, 1.02), vec3f(1.55, 0.62, 0.26), low);
  let shade = mix(vec3f(0.22, 0.28, 0.37), vec3f(0.17, 0.15, 0.25), low);
  var cloud = mix(shade, light, lit * lit) * mix(1.0, 0.38, n.gray) * mix(1.0, 0.72, thick);
  cloud += light * (1.0 - thick) * pow(max(dot(s.way, n.sun), 0.0), 10.0) * 0.9 * (1.0 - n.gray);
  cloud = mix(vec3f(0.004, 0.006, 0.012) * (1.0 + 3.0 * n.moonlight * lit), cloud, n.daylight);
  c = mix(c, cloud, thick * smoothstep(0.0, 0.10, up) * 0.94);

  // Rain hangs under the clouds, and lightning lights them
  let shaft = smoothstep(0.35, 0.8, noise(s.way.xz * 5.0 + n.windWay * n.time * 0.02)) * (1.0 - smoothstep(0.0, 0.35, up));
  c *= 1.0 - 0.35 * n.rain * shaft;
  if (n.flash > 0.0) { c += vec3f(0.70, 0.74, 1.0) * n.flash * (0.10 + 0.25 * thick + bolt(s.way, n)); }
  return c;
}

fn water(w: Water, n: Now) -> vec3f {
  // Small waves on ours, that fade before they flicker
  let choppy = mix(0.12, 0.65, smoothstep(2.0, 25.0, n.wind)) * SMALL / (1.0 + w.far * 0.018);
  let normal = normalize(w.normal + vec3f(w.ripples.x, 0.0, w.ripples.z) * choppy);
  let facing = max(dot(normal, w.view), 0.0);
  let glancing = 0.02 + 0.98 * pow(1.0 - facing, 5.0) / (1.0 + n.wind * 0.045);

  // The water itself: dark from above, green where the light comes through a crest
  var body = mix(vec3f(0.006, 0.040, 0.075), vec3f(0.010, 0.115, 0.135), facing * 0.55);
  let through = 0.2 + 0.8 * pow(max(dot(-w.view, normalize(n.sun + vec3f(0.0, 0.25, 0.0))), 0.0), 2.0);
  let crest = smoothstep(0.0, 0.9, w.height / max(n.waves, 0.4)) * smoothstep(0.05, 0.45, length(w.normal.xz));
  body += vec3f(0.020, 0.165, 0.130) * crest * through * (0.4 + 0.6 * w.shadow);
  body *= mix(0.03, 1.0, n.daylight) * mix(1.0, 0.62, n.gray);

  // The sky in it, and boats in the calm
  let ray = reflect(-w.view, normal);
  let still = 0.15 + 0.45 * smoothstep(14.0, 3.0, n.wind);
  var c = mix(body, mix(skyAt(vec3f(ray.x, abs(ray.y) + 0.04, ray.z), n), w.mirror, still), glancing);
  let spark = pow(max(dot(normal, normalize(w.view + n.sun)), 0.0), mix(900.0, 220.0, smoothstep(2.0, 30.0, n.wind)));
  c += w.sunlight * spark * 3.2 * w.shadow * (1.0 - n.gray);

  // Foam with holes in it, over water full of small bubbles
  let amount = clamp((w.foam * 1.1 + w.wake * 0.9) * FOAM, 0.0, 1.0);
  let froth = smoothstep(0.95 - amount * 0.85, 1.30 - amount * 0.75, w.bubbles.r * 0.55 + w.bubbles.g * 0.8);
  let bright = mix(0.03, 1.0, n.daylight) * mix(1.0, 0.7, n.gray);
  let white = (vec3f(0.42, 0.50, 0.57) + w.sunlight * (0.12 + 0.38 * max(dot(normal, n.sun), 0.0)) * w.shadow) * (0.7 + 0.45 * w.bubbles.r) * bright;
  c = mix(c, vec3f(0.05, 0.22, 0.24) * bright, amount * 0.45);
  c = mix(c, white, froth * 0.92 * smoothstep(0.03, 0.2, amount));

  // Far away the air lies over it
  let far = skyAt(vec3f(-w.view.x, 0.02, -w.view.z), n);
  return mix(c, far, 1.0 - exp(-w.far * mix(0.00035, 0.0011, n.gray)));
}
`;
