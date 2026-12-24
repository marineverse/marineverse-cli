// Copied from marineverse-frontend/src/globe3d/mods/examples/glownight.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Glowing night

=== shader.glsl
// == sky
// Galaxy: a night far from any town, with the Milky Way across it. By day the sky is the real one
const float STARS = 1.0; // slider 0.0 to 2.5: Stars
const float BAND = 1.0; // slider 0.0 to 3.0: Milky Way
const float COLOR = 1.0; // slider 0.0 to 2.5: Colours
const float TURN = 0.0; // slider -3.2 to 3.2: Turn the sky

float cloudy(vec2 at) {
  float sum = 0.0;
  float part = 0.5;
  vec2 p = at;
  for (int i = 0; i < 5; i++) {
    sum += part * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    part *= 0.5;
  }
  return sum;
}
// Stars in squares, one in some of them. many: how many squares have one
vec3 stars(vec2 at, float many, float time) {
  vec2 id = floor(at);
  float r = hash(id);
  float s = hash(id + 61.0);
  vec2 off = fract(at) - 0.5 - (vec2(s, hash(id + 13.0)) - 0.5) * 0.6;
  float big = pow(fract(r * 91.0), 7.0);
  float point = 1.0 - smoothstep(0.0, 0.15 + 0.20 * big, length(off));
  float shine = 0.80 + 0.20 * sin(time * (1.5 + 3.0 * s) + r * 40.0);
  vec3 tint = mix(vec3(1.0, 0.72, 0.48), vec3(0.62, 0.78, 1.0), s);
  return tint * point * point * shine * (0.20 + 2.6 * big) * step(1.0 - many, r);
}
vec3 sky(Sky s, Now n) {
  float night = 1.0 - smoothstep(0.03, 0.40, n.daylight);
  if (night < 0.01) { return s.ours; }
  // The dome laid flat, without a seam
  vec3 way = vec3(s.way.x * cos(TURN) - s.way.z * sin(TURN), s.way.y, s.way.x * sin(TURN) + s.way.z * cos(TURN));
  vec2 p = way.xz / (1.0 + way.y);
  float across = dot(way, normalize(vec3(0.72, 0.30, 0.62)));
  float along = dot(way, normalize(vec3(-0.70, 0.55, 0.50)));
  float rough = cloudy(p * 3.4 + 5.0);
  float off = across + (rough - 0.48) * 0.26;
  float wide = exp(-off * off * 17.0);
  float core = exp(-off * off * 95.0) * (0.55 + 0.75 * exp(-(along - 0.25) * (along - 0.25) * 5.0));
  // Dark dust in the middle of it
  float dust = smoothstep(0.44, 0.66, cloudy(p * 6.5 + rough * 2.4)) * exp(-(off + 0.03) * (off + 0.03) * 70.0);

  vec3 c = mix(vec3(0.0022, 0.0040, 0.0105), vec3(0.0075, 0.0110, 0.0200), 1.0 - smoothstep(0.0, 0.35, s.way.y));
  vec3 milk = vec3(0.028, 0.040, 0.082) * wide + vec3(0.150, 0.112, 0.082) * core;
  milk += (vec3(0.110, 0.018, 0.060) * smoothstep(0.52, 0.78, cloudy(p * 4.2 + 31.0)) + vec3(0.010, 0.050, 0.095) * smoothstep(0.50, 0.80, cloudy(p * 3.1 + 77.0))) * wide * COLOR;
  c += milk * (0.55 + 0.9 * rough) * (1.0 - 0.86 * dust) * BAND * 3.2;
  c += (stars(p * 85.0, 0.30, n.time) + stars(p * 170.0 + 7.0, 0.16 + 0.55 * wide, n.time) * 0.55 * (1.0 - 0.7 * dust)) * STARS * smoothstep(0.0, 0.16, s.way.y);
  c = mix(c, s.clouds, s.cloud * 0.80);
  return mix(s.ours, c, night) + vec3(0.7, 0.75, 1.0) * n.flash * (0.06 + 0.3 * s.cloud);
}

// == sea
// Glowing sea: dark water full of plankton, that lights up cold where the water moves. Best at night
const float GLOW = 1.0; // slider 0.0 to 3.0: Glow
const float SPARKS = 1.0; // slider 0.0 to 3.0: Sparks
const float GREEN = 0.25; // slider 0.0 to 1.0: Blue to green
const float CLOUDS = 1.0; // slider 0.0 to 2.5: Clouds of light

// Single lights in the water: one in some of the squares, each with its own time
float sparks(vec2 at, float time, float size) {
  vec2 id = floor(at);
  float r = hash(id);
  vec2 off = fract(at) - 0.5 - (vec2(hash(id + 7.0), hash(id + 19.0)) - 0.5) * 0.6;
  float on = pow(0.5 + 0.5 * sin(time * (0.6 + r * 1.8) + r * 60.0), 6.0);
  return (1.0 - smoothstep(0.0, size, length(off))) * on * step(0.45, r);
}
vec3 water(Water w, Now n) {
  float close = 1.0 / (1.0 + w.far * 0.025);
  vec3 normal = normalize(w.normal + vec3(w.ripples.x, 0.0, w.ripples.z) * 0.35 * close);
  float facing = max(dot(normal, w.view), 0.0);
  float dark = 1.0 - 0.72 * n.daylight;
  vec3 cold = mix(vec3(0.010, 0.22, 0.95), vec3(0.02, 0.85, 0.40), GREEN);
  vec3 pale = mix(vec3(0.30, 0.80, 1.00), vec3(0.45, 1.00, 0.70), GREEN);

  vec3 c = mix(vec3(0.0015, 0.004, 0.010), vec3(0.004, 0.035, 0.070), n.daylight);
  c = mix(c, w.mirror * 0.75, 0.02 + 0.98 * pow(1.0 - facing, 5.0));

  // Clouds of it, that slowly drift through each other
  vec2 p = w.rest * 0.10;
  vec2 bend = vec2(noise(p + n.time * 0.020), noise(p + 31.0 - n.time * 0.017)) - 0.5;
  float cloud = smoothstep(0.40, 0.82, noise(p * 1.4 + bend * 4.5) * 0.62 + noise(p * 5.0 - bend * 3.0) * 0.38);
  float stirred = clamp(length(w.ripples.xz) * 1.5, 0.0, 1.0);
  float alive = cloud * (0.12 + 0.88 * stirred) * CLOUDS * 0.75 * (0.35 + 0.65 * close);
  // The slopes of the waves, and most of all where they break and in the wake
  alive += smoothstep(0.06, 0.40, length(w.normal.xz)) * smoothstep(-0.1, 0.8, w.height / max(n.waves, 0.4)) * (0.25 + 0.75 * noise(w.rest * vec2(1.6, 1.1) + n.time * 0.15)) * 0.75;
  float torn = 0.35 + 0.95 * w.bubbles.r * w.bubbles.g + 0.45 * w.bubbles.g;
  float foam = clamp(w.foam + w.wake * 1.2, 0.0, 1.0) * torn;
  c += cold * alive * GLOW * dark * 1.1;
  c += (cold * foam + pale * foam * foam * 0.9) * GLOW * dark * 2.6;

  float near = (1.0 - smoothstep(18.0, 60.0, w.far)) * SPARKS * dark;
  c += pale * (sparks(w.rest * 2.2, n.time, 0.16) + sparks(w.rest * 5.0 + 9.0, n.time, 0.24) * 0.6) * near * (0.35 + 2.4 * cloud + 3.0 * foam);
  return c;
}

=== shader.wgsl
// == sky
// Galaxy: a night far from any town, with the Milky Way across it. By day the sky is the real one
const STARS = 1.0; // slider 0.0 to 2.5: Stars
const BAND = 1.0; // slider 0.0 to 3.0: Milky Way
const COLOR = 1.0; // slider 0.0 to 2.5: Colours
const TURN = 0.0; // slider -3.2 to 3.2: Turn the sky

fn cloudy(at: vec2f) -> f32 {
  var sum = 0.0;
  var part = 0.5;
  var p = at;
  for (var i = 0; i < 5; i++) {
    sum += part * noise(p);
    p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p;
    part *= 0.5;
  }
  return sum;
}
// Stars in squares, one in some of them. many: how many squares have one
fn stars(at: vec2f, many: f32, time: f32) -> vec3f {
  let id = floor(at);
  let r = hash(id);
  let s = hash(id + 61.0);
  let off = fract(at) - 0.5 - (vec2f(s, hash(id + 13.0)) - 0.5) * 0.6;
  let big = pow(fract(r * 91.0), 7.0);
  let point = 1.0 - smoothstep(0.0, 0.15 + 0.20 * big, length(off));
  let shine = 0.80 + 0.20 * sin(time * (1.5 + 3.0 * s) + r * 40.0);
  let tint = mix(vec3f(1.0, 0.72, 0.48), vec3f(0.62, 0.78, 1.0), s);
  return tint * point * point * shine * (0.20 + 2.6 * big) * step(1.0 - many, r);
}
fn sky(s: Sky, n: Now) -> vec3f {
  let night = 1.0 - smoothstep(0.03, 0.40, n.daylight);
  if (night < 0.01) { return s.ours; }
  // The dome laid flat, without a seam
  let way = vec3f(s.way.x * cos(TURN) - s.way.z * sin(TURN), s.way.y, s.way.x * sin(TURN) + s.way.z * cos(TURN));
  let p = way.xz / (1.0 + way.y);
  let across = dot(way, normalize(vec3f(0.72, 0.30, 0.62)));
  let along = dot(way, normalize(vec3f(-0.70, 0.55, 0.50)));
  let rough = cloudy(p * 3.4 + 5.0);
  let off = across + (rough - 0.48) * 0.26;
  let wide = exp(-off * off * 17.0);
  let core = exp(-off * off * 95.0) * (0.55 + 0.75 * exp(-(along - 0.25) * (along - 0.25) * 5.0));
  // Dark dust in the middle of it
  let dust = smoothstep(0.44, 0.66, cloudy(p * 6.5 + rough * 2.4)) * exp(-(off + 0.03) * (off + 0.03) * 70.0);

  var c = mix(vec3f(0.0022, 0.0040, 0.0105), vec3f(0.0075, 0.0110, 0.0200), 1.0 - smoothstep(0.0, 0.35, s.way.y));
  var milk = vec3f(0.028, 0.040, 0.082) * wide + vec3f(0.150, 0.112, 0.082) * core;
  milk += (vec3f(0.110, 0.018, 0.060) * smoothstep(0.52, 0.78, cloudy(p * 4.2 + 31.0)) + vec3f(0.010, 0.050, 0.095) * smoothstep(0.50, 0.80, cloudy(p * 3.1 + 77.0))) * wide * COLOR;
  c += milk * (0.55 + 0.9 * rough) * (1.0 - 0.86 * dust) * BAND * 3.2;
  c += (stars(p * 85.0, 0.30, n.time) + stars(p * 170.0 + 7.0, 0.16 + 0.55 * wide, n.time) * 0.55 * (1.0 - 0.7 * dust)) * STARS * smoothstep(0.0, 0.16, s.way.y);
  c = mix(c, s.clouds, s.cloud * 0.80);
  return mix(s.ours, c, night) + vec3f(0.7, 0.75, 1.0) * n.flash * (0.06 + 0.3 * s.cloud);
}

// == sea
// Glowing sea: dark water full of plankton, that lights up cold where the water moves. Best at night
const GLOW = 1.0; // slider 0.0 to 3.0: Glow
const SPARKS = 1.0; // slider 0.0 to 3.0: Sparks
const GREEN = 0.25; // slider 0.0 to 1.0: Blue to green
const CLOUDS = 1.0; // slider 0.0 to 2.5: Clouds of light

// Single lights in the water: one in some of the squares, each with its own time
fn sparks(at: vec2f, time: f32, size: f32) -> f32 {
  let id = floor(at);
  let r = hash(id);
  let off = fract(at) - 0.5 - (vec2f(hash(id + 7.0), hash(id + 19.0)) - 0.5) * 0.6;
  let on = pow(0.5 + 0.5 * sin(time * (0.6 + r * 1.8) + r * 60.0), 6.0);
  return (1.0 - smoothstep(0.0, size, length(off))) * on * step(0.45, r);
}
fn water(w: Water, n: Now) -> vec3f {
  let close = 1.0 / (1.0 + w.far * 0.025);
  let normal = normalize(w.normal + vec3f(w.ripples.x, 0.0, w.ripples.z) * 0.35 * close);
  let facing = max(dot(normal, w.view), 0.0);
  let dark = 1.0 - 0.72 * n.daylight;
  let cold = mix(vec3f(0.010, 0.22, 0.95), vec3f(0.02, 0.85, 0.40), GREEN);
  let pale = mix(vec3f(0.30, 0.80, 1.00), vec3f(0.45, 1.00, 0.70), GREEN);

  var c = mix(vec3f(0.0015, 0.004, 0.010), vec3f(0.004, 0.035, 0.070), n.daylight);
  c = mix(c, w.mirror * 0.75, 0.02 + 0.98 * pow(1.0 - facing, 5.0));

  // Clouds of it, that slowly drift through each other
  let p = w.rest * 0.10;
  let bend = vec2f(noise(p + n.time * 0.020), noise(p + 31.0 - n.time * 0.017)) - 0.5;
  let cloud = smoothstep(0.40, 0.82, noise(p * 1.4 + bend * 4.5) * 0.62 + noise(p * 5.0 - bend * 3.0) * 0.38);
  let stirred = clamp(length(w.ripples.xz) * 1.5, 0.0, 1.0);
  var alive = cloud * (0.12 + 0.88 * stirred) * CLOUDS * 0.75 * (0.35 + 0.65 * close);
  // The slopes of the waves, and most of all where they break and in the wake
  alive += smoothstep(0.06, 0.40, length(w.normal.xz)) * smoothstep(-0.1, 0.8, w.height / max(n.waves, 0.4)) * (0.25 + 0.75 * noise(w.rest * vec2f(1.6, 1.1) + n.time * 0.15)) * 0.75;
  let torn = 0.35 + 0.95 * w.bubbles.r * w.bubbles.g + 0.45 * w.bubbles.g;
  let foam = clamp(w.foam + w.wake * 1.2, 0.0, 1.0) * torn;
  c += cold * alive * GLOW * dark * 1.1;
  c += (cold * foam + pale * foam * foam * 0.9) * GLOW * dark * 2.6;

  let near = (1.0 - smoothstep(18.0, 60.0, w.far)) * SPARKS * dark;
  c += pale * (sparks(w.rest * 2.2, n.time, 0.16) + sparks(w.rest * 5.0 + 9.0, n.time, 0.24) * 0.6) * near * (0.35 + 2.4 * cloud + 3.0 * foam);
  return c;
}
`;
