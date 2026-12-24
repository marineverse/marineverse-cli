// Copied from marineverse-frontend/src/globe3d/mods/examples/gold.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Molten gold

=== shader.glsl
// Molten gold: a heavy, shining sea of metal, with heat under its skin
const float SHINE = 1.0; // slider 0.2 to 2.0: Shine
const float HEAT = 1.0; // slider 0.0 to 3.0: Heat
const float FLOW = 1.0; // slider 0.0 to 4.0: Flow
const float COPPER = 0.0; // slider 0.0 to 1.0: Gold to copper

vec3 water(Water w, Now n) {
  // Thick: it takes the big waves, and hardly the ripples
  float close = 1.0 / (1.0 + w.far * 0.03);
  vec2 lie = w.rest * 0.22;
  vec2 pull = vec2(noise(lie + n.time * 0.05 * FLOW), noise(lie + 23.0 - n.time * 0.04 * FLOW)) - 0.5;
  vec3 normal = normalize(w.normal * vec3(1.2, 1.0, 1.2) + vec3(pull.x, 0.0, pull.y) * 0.42 * close + vec3(w.ripples.x, 0.0, w.ripples.z) * 0.07 * close);
  float facing = max(dot(normal, w.view), 0.0);
  vec3 ray = reflect(-w.view, normal);

  // Metal shows only what is around it: the sky, and dark and bright bands of a workshop above it
  float around = dot(w.mirror, vec3(0.30, 0.59, 0.11));
  vec2 above = ray.xz / (abs(ray.y) + 0.35);
  float bands = smoothstep(0.30, 0.72, noise(above * 2.1 + pull * 3.0)) * 0.75 + smoothstep(0.55, 0.62, noise(above * 1.2 + 11.0)) * 0.35;
  float lamp = 0.10 + 0.10 * n.moonlight + 0.90 * n.daylight * (1.0 - 0.35 * n.gray);
  float lit = clamp((around * 0.42 + bands * 0.60 * lamp) * SHINE, 0.0, 1.6);
  vec3 deep = mix(vec3(0.085, 0.026, 0.003), vec3(0.090, 0.016, 0.006), COPPER);
  vec3 metal = mix(vec3(0.86, 0.40, 0.045), vec3(0.92, 0.30, 0.13), COPPER);
  vec3 white = mix(vec3(1.35, 0.92, 0.32), vec3(1.30, 0.78, 0.55), COPPER);
  vec3 c = mix(deep * (0.3 + lamp), metal, smoothstep(0.08, 0.66, lit));
  c = mix(c, white, smoothstep(0.60, 1.20, lit));
  c += metal * pow(1.0 - facing, 5.0) * around * 0.6;
  c += white * w.sunlight * pow(max(dot(normal, normalize(w.view + n.sun)), 0.0), 160.0) * 2.2 * SHINE * w.shadow * (1.0 - n.gray);

  // Heat: glowing cracks that wander, wide where the metal is torn open
  float vein = 1.0 - smoothstep(0.0, 0.055, abs(noise(w.rest * 0.42 + pull * 5.0) - 0.5));
  float torn = clamp(w.foam + w.wake, 0.0, 1.0);
  float hot = vein * smoothstep(0.42, 0.75, noise(w.rest * 0.09 + n.time * 0.02 * FLOW)) * 0.8 + torn * (0.5 + 0.9 * w.bubbles.g);
  c += (vec3(1.0, 0.20, 0.015) * hot + vec3(1.0, 0.65, 0.18) * hot * hot * 0.7) * HEAT * (0.55 + 0.45 * n.daylight);
  return c;
}

=== shader.wgsl
// Molten gold: a heavy, shining sea of metal, with heat under its skin
const SHINE = 1.0; // slider 0.2 to 2.0: Shine
const HEAT = 1.0; // slider 0.0 to 3.0: Heat
const FLOW = 1.0; // slider 0.0 to 4.0: Flow
const COPPER = 0.0; // slider 0.0 to 1.0: Gold to copper

fn water(w: Water, n: Now) -> vec3f {
  // Thick: it takes the big waves, and hardly the ripples
  let close = 1.0 / (1.0 + w.far * 0.03);
  let lie = w.rest * 0.22;
  let pull = vec2f(noise(lie + n.time * 0.05 * FLOW), noise(lie + 23.0 - n.time * 0.04 * FLOW)) - 0.5;
  let normal = normalize(w.normal * vec3f(1.2, 1.0, 1.2) + vec3f(pull.x, 0.0, pull.y) * 0.42 * close + vec3f(w.ripples.x, 0.0, w.ripples.z) * 0.07 * close);
  let facing = max(dot(normal, w.view), 0.0);
  let ray = reflect(-w.view, normal);

  // Metal shows only what is around it: the sky, and dark and bright bands of a workshop above it
  let around = dot(w.mirror, vec3f(0.30, 0.59, 0.11));
  let above = ray.xz / (abs(ray.y) + 0.35);
  let bands = smoothstep(0.30, 0.72, noise(above * 2.1 + pull * 3.0)) * 0.75 + smoothstep(0.55, 0.62, noise(above * 1.2 + 11.0)) * 0.35;
  let lamp = 0.10 + 0.10 * n.moonlight + 0.90 * n.daylight * (1.0 - 0.35 * n.gray);
  let lit = clamp((around * 0.42 + bands * 0.60 * lamp) * SHINE, 0.0, 1.6);
  let deep = mix(vec3f(0.085, 0.026, 0.003), vec3f(0.090, 0.016, 0.006), COPPER);
  let metal = mix(vec3f(0.86, 0.40, 0.045), vec3f(0.92, 0.30, 0.13), COPPER);
  let white = mix(vec3f(1.35, 0.92, 0.32), vec3f(1.30, 0.78, 0.55), COPPER);
  var c = mix(deep * (0.3 + lamp), metal, smoothstep(0.08, 0.66, lit));
  c = mix(c, white, smoothstep(0.60, 1.20, lit));
  c += metal * pow(1.0 - facing, 5.0) * around * 0.6;
  c += white * w.sunlight * pow(max(dot(normal, normalize(w.view + n.sun)), 0.0), 160.0) * 2.2 * SHINE * w.shadow * (1.0 - n.gray);

  // Heat: glowing cracks that wander, wide where the metal is torn open
  let vein = 1.0 - smoothstep(0.0, 0.055, abs(noise(w.rest * 0.42 + pull * 5.0) - 0.5));
  let torn = clamp(w.foam + w.wake, 0.0, 1.0);
  let hot = vein * smoothstep(0.42, 0.75, noise(w.rest * 0.09 + n.time * 0.02 * FLOW)) * 0.8 + torn * (0.5 + 0.9 * w.bubbles.g);
  c += (vec3f(1.0, 0.20, 0.015) * hot + vec3f(1.0, 0.65, 0.18) * hot * hot * 0.7) * HEAT * (0.55 + 0.45 * n.daylight);
  return c;
}
`;
