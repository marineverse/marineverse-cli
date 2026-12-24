// Copied from marineverse-frontend/src/globe3d/mods/examples/glowsea.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Glowing sea

=== shader.glsl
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
