// Copied from marineverse-frontend/src/globe3d/mods/examples/aurora.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Aurora

=== shader.glsl
// Aurora: curtains of light that hang high in the sky and move slowly. The sky behind them, its clouds and stars are the real ones
const float LIGHT = 1.0; // slider 0.0 to 3.0: Light
const float MOTION = 1.0; // slider 0.0 to 6.0: Movement
const float VIOLET = 1.0; // slider 0.0 to 2.5: Violet
const float DAY = 0.35; // slider 0.0 to 1.0: By day

vec3 sky(Sky s, Now n) {
  float up = s.way.y;
  float time = n.time * MOTION;
  vec2 way = s.way.xz / (up + 0.22) * 0.8;
  vec2 bend = (vec2(noise(way * 0.7 + time * 0.012), noise(way * 0.7 + 50.0 - time * 0.010)) - 0.5) * 2.6;
  // Up through the curtains, a slice at a time: sharp and green below, wide and violet above
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    float high = (float(i) + 0.25 + 0.5 * hash(s.way.xz * 917.0)) / 9.0;
    vec2 p = way * (1.0 + high * 0.55) + bend;
    float fold = noise(p * 0.62 + time * 0.008);
    float curtain = 1.0 - smoothstep(0.0, 0.075 + 0.07 * high, abs(fold - 0.5));
    float rays = 0.25 + 0.75 * noise(vec2(dot(p, vec2(5.2, 3.1)) + fold * 26.0, time * 0.10));
    vec3 color = mix(vec3(0.05, 1.00, 0.42), vec3(0.46, 0.14, 0.95) * VIOLET, smoothstep(0.12, 0.85, high));
    sum += color * curtain * rays * rays * exp(-high * 2.1) * smoothstep(0.0, 0.10, high);
  }
  float open = smoothstep(0.03, 0.22, up) * (1.0 - 0.55 * smoothstep(0.55, 1.0, up)) * (0.45 + 0.55 * smoothstep(0.30, 0.60, noise(way * 0.45 + 9.0)));
  float shown = mix(1.0, DAY * 0.8, smoothstep(0.0, 0.45, n.daylight));
  vec3 c = s.ours * (1.0 - 0.25 * DAY * n.daylight) + sum * open * LIGHT * shown * 1.2 * (1.0 - 0.60 * s.cloud);
  return c + vec3(0.7, 0.75, 1.0) * n.flash * (0.06 + 0.3 * s.cloud);
}

=== shader.wgsl
// Aurora: curtains of light that hang high in the sky and move slowly. The sky behind them, its clouds and stars are the real ones
const LIGHT = 1.0; // slider 0.0 to 3.0: Light
const MOTION = 1.0; // slider 0.0 to 6.0: Movement
const VIOLET = 1.0; // slider 0.0 to 2.5: Violet
const DAY = 0.35; // slider 0.0 to 1.0: By day

fn sky(s: Sky, n: Now) -> vec3f {
  let up = s.way.y;
  let time = n.time * MOTION;
  let way = s.way.xz / (up + 0.22) * 0.8;
  let bend = (vec2f(noise(way * 0.7 + time * 0.012), noise(way * 0.7 + 50.0 - time * 0.010)) - 0.5) * 2.6;
  // Up through the curtains, a slice at a time: sharp and green below, wide and violet above
  var sum = vec3f(0.0);
  for (var i = 0; i < 9; i++) {
    let high = (f32(i) + 0.25 + 0.5 * hash(s.way.xz * 917.0)) / 9.0;
    let p = way * (1.0 + high * 0.55) + bend;
    let fold = noise(p * 0.62 + time * 0.008);
    let curtain = 1.0 - smoothstep(0.0, 0.075 + 0.07 * high, abs(fold - 0.5));
    let rays = 0.25 + 0.75 * noise(vec2f(dot(p, vec2f(5.2, 3.1)) + fold * 26.0, time * 0.10));
    let color = mix(vec3f(0.05, 1.00, 0.42), vec3f(0.46, 0.14, 0.95) * VIOLET, smoothstep(0.12, 0.85, high));
    sum += color * curtain * rays * rays * exp(-high * 2.1) * smoothstep(0.0, 0.10, high);
  }
  let open = smoothstep(0.03, 0.22, up) * (1.0 - 0.55 * smoothstep(0.55, 1.0, up)) * (0.45 + 0.55 * smoothstep(0.30, 0.60, noise(way * 0.45 + 9.0)));
  let shown = mix(1.0, DAY * 0.8, smoothstep(0.0, 0.45, n.daylight));
  let c = s.ours * (1.0 - 0.25 * DAY * n.daylight) + sum * open * LIGHT * shown * 1.2 * (1.0 - 0.60 * s.cloud);
  return c + vec3f(0.7, 0.75, 1.0) * n.flash * (0.06 + 0.3 * s.cloud);
}
`;
