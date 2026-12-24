// Copied from marineverse-frontend/src/globe3d/mods/examples/lagoon.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Lagoon

=== shader.glsl
// Lagoon: clear shallow water. You look through it at sand and seagrass, with the net of light that small waves throw on the bottom
const float DEPTH = 1.0; // slider 0.3 to 4.0: Depth
const float NET = 1.0; // slider 0.0 to 2.5: Light on the bottom
const float GRASS = 1.0; // slider 0.0 to 2.0: Seagrass
const float SHINE = 1.0; // slider 0.0 to 2.0: Shine

// Bright lines that meet and part
float net(vec2 at, float time) {
  vec2 p = at + (vec2(noise(at * 0.7 + time * 0.30), noise(at * 0.7 + 40.0 - time * 0.26)) - 0.5) * 2.4;
  float a = 1.0 - smoothstep(0.0, 0.16, abs(noise(p * 1.1 + time * 0.20) - 0.5));
  float b = 1.0 - smoothstep(0.0, 0.14, abs(noise(p * 1.9 + 17.0 - time * 0.24) - 0.5));
  return a * a * 0.7 + b * b * 0.5 + a * b * 1.2;
}
vec3 water(Water w, Now n) {
  float close = 1.0 / (1.0 + w.far * 0.02);
  vec3 normal = normalize(w.normal + vec3(w.ripples.x, 0.0, w.ripples.z) * 0.30 * close);
  float facing = max(dot(normal, w.view), 0.0);
  vec3 lamp = vec3(0.9, 0.95, 1.0) * (0.012 + 0.05 * n.moonlight + 0.75 * n.daylight) * (1.0 - 0.45 * n.gray);

  // Down through the water to the bottom
  vec3 down = refract(-w.view, normal, 0.75);
  float deep = max(DEPTH * (1.3 + 3.4 * noise(w.rest * 0.017)) + w.height, 0.2);
  float path = deep / max(-down.y, 0.35);
  vec2 bottom = w.rest + down.xz * path;
  float dunes = noise(bottom * vec2(0.9, 2.6) + noise(bottom * 0.4) * 3.0);
  vec3 sand = vec3(0.80, 0.69, 0.47) * (0.80 + 0.30 * dunes);
  float grass = smoothstep(0.60, 0.74, noise(bottom * 0.075) * 0.72 + noise(bottom * 0.5) * 0.28) * GRASS;
  sand = mix(sand, vec3(0.05, 0.13, 0.07), clamp(grass, 0.0, 1.0) * 0.85);
  sand *= 0.72 + net(bottom * 0.8, n.time) * NET * close * (0.25 + 0.75 * w.shadow) * (1.0 - 0.7 * n.gray);

  // Red goes first, then green: so it turns from sand to turquoise to blue
  vec3 left = exp(-vec3(0.42, 0.075, 0.055) * path * 1.25);
  vec3 c = (sand * left + vec3(0.004, 0.25, 0.32) * (1.0 - left)) * lamp;

  // What lies on top: the sky, sparks of the sun, and foam
  float glancing = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
  c = mix(c, w.mirror, clamp(glancing * SHINE, 0.0, 1.0));
  float spark = pow(max(dot(normal, normalize(w.view + n.sun)), 0.0), 700.0);
  c += w.sunlight * spark * 3.0 * SHINE * w.shadow * (1.0 - n.gray);
  float foam = clamp(w.foam + w.wake, 0.0, 1.0);
  foam *= smoothstep(0.9 - foam * 0.8, 1.25 - foam * 0.7, w.bubbles.r * 0.55 + w.bubbles.g * 0.8);
  return mix(c, vec3(0.92, 0.98, 0.97) * lamp, foam * 0.92);
}

=== shader.wgsl
// Lagoon: clear shallow water. You look through it at sand and seagrass, with the net of light that small waves throw on the bottom
const DEPTH = 1.0; // slider 0.3 to 4.0: Depth
const NET = 1.0; // slider 0.0 to 2.5: Light on the bottom
const GRASS = 1.0; // slider 0.0 to 2.0: Seagrass
const SHINE = 1.0; // slider 0.0 to 2.0: Shine

// Bright lines that meet and part
fn net(at: vec2f, time: f32) -> f32 {
  let p = at + (vec2f(noise(at * 0.7 + time * 0.30), noise(at * 0.7 + 40.0 - time * 0.26)) - 0.5) * 2.4;
  let a = 1.0 - smoothstep(0.0, 0.16, abs(noise(p * 1.1 + time * 0.20) - 0.5));
  let b = 1.0 - smoothstep(0.0, 0.14, abs(noise(p * 1.9 + 17.0 - time * 0.24) - 0.5));
  return a * a * 0.7 + b * b * 0.5 + a * b * 1.2;
}
fn water(w: Water, n: Now) -> vec3f {
  let close = 1.0 / (1.0 + w.far * 0.02);
  let normal = normalize(w.normal + vec3f(w.ripples.x, 0.0, w.ripples.z) * 0.30 * close);
  let facing = max(dot(normal, w.view), 0.0);
  let lamp = vec3f(0.9, 0.95, 1.0) * (0.012 + 0.05 * n.moonlight + 0.75 * n.daylight) * (1.0 - 0.45 * n.gray);

  // Down through the water to the bottom
  let down = refract(-w.view, normal, 0.75);
  let deep = max(DEPTH * (1.3 + 3.4 * noise(w.rest * 0.017)) + w.height, 0.2);
  let path = deep / max(-down.y, 0.35);
  let bottom = w.rest + down.xz * path;
  let dunes = noise(bottom * vec2f(0.9, 2.6) + noise(bottom * 0.4) * 3.0);
  var sand = vec3f(0.80, 0.69, 0.47) * (0.80 + 0.30 * dunes);
  let grass = smoothstep(0.60, 0.74, noise(bottom * 0.075) * 0.72 + noise(bottom * 0.5) * 0.28) * GRASS;
  sand = mix(sand, vec3f(0.05, 0.13, 0.07), clamp(grass, 0.0, 1.0) * 0.85);
  sand *= 0.72 + net(bottom * 0.8, n.time) * NET * close * (0.25 + 0.75 * w.shadow) * (1.0 - 0.7 * n.gray);

  // Red goes first, then green: so it turns from sand to turquoise to blue
  let left = exp(-vec3f(0.42, 0.075, 0.055) * path * 1.25);
  var c = (sand * left + vec3f(0.004, 0.25, 0.32) * (1.0 - left)) * lamp;

  // What lies on top: the sky, sparks of the sun, and foam
  let glancing = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
  c = mix(c, w.mirror, clamp(glancing * SHINE, 0.0, 1.0));
  let spark = pow(max(dot(normal, normalize(w.view + n.sun)), 0.0), 700.0);
  c += w.sunlight * spark * 3.0 * SHINE * w.shadow * (1.0 - n.gray);
  var foam = clamp(w.foam + w.wake, 0.0, 1.0);
  foam *= smoothstep(0.9 - foam * 0.8, 1.25 - foam * 0.7, w.bubbles.r * 0.55 + w.bubbles.g * 0.8);
  return mix(c, vec3f(0.92, 0.98, 0.97) * lamp, foam * 0.92);
}
`;
