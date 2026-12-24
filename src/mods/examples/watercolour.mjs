// Copied from marineverse-frontend/src/globe3d/mods/examples/watercolour.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Watercolour

=== shader.glsl
// Watercolour: thin washes that run a little, darker where they dry, on rough white paper
const float RUN = 13.0; // slider 0.0 to 40.0: Runny paint
const float BORDERS = 0.50; // slider 0.0 to 1.0: Dark borders
const float PAPER = 0.30; // slider 0.0 to 0.9: Paper grain
const float WATER = 0.74; // slider 0.35 to 1.0: Paint in the water
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  vec2 at = p.at * p.size / u;
  // Wet paint does not stay where it was put
  vec2 run = vec2(noise(at / 34.0), noise(at / 34.0 + 71.0)) - 0.5;
  run += (vec2(noise(at / 9.0), noise(at / 9.0 + 33.0)) - 0.5) * 0.45;
  vec2 here = p.at + run * RUN * u / p.size;
  vec3 near = vec3(0.0);
  vec3 far = vec3(0.0);
  for (int i = 0; i < 10; i++) {
    float turn = float(i) * 2.4;
    vec2 way = vec2(cos(turn), sin(turn)) * u / p.size;
    near += picture(here + way * (1.0 + 0.35 * float(i))) * 0.1;
    far += picture(here + way * (5.0 + 1.5 * float(i))) * 0.1;
  }
  // Washes: a few steps, one over the other
  float l = max(light(near), 0.001);
  float steps = l * 4.0 + (noise(at / 90.0) - 0.5) * 0.25;
  float wash = (floor(steps) + smoothstep(0.30, 0.70, fract(steps)) + 0.2) / 4.0;
  vec3 c = near * mix(1.0, wash / l, 0.45);
  c = max(mix(vec3(light(c)), c, 1.9), vec3(0.0));
  c = 1.0 - (1.0 - c) * WATER;
  c = mix(c, vec3(1.0), 0.10);
  // Pigment gathers at the borders and in the hollows of the paper
  float border = clamp(length(near - far) * 2.2, 0.0, 1.0);
  c *= 1.0 - border * BORDERS;
  float grain = noise(at / 1.7) * 0.6 + noise(at / 4.5) * 0.4;
  c *= 1.0 - (grain - 0.45) * PAPER * (1.2 - light(c));
  // Bare paper around the picture
  vec2 rim = min(p.at, 1.0 - p.at) * p.size / u;
  float ragged = (noise(at / 22.0) - 0.5) * 26.0 + (noise(at / 5.0) - 0.5) * 9.0;
  return mix(vec3(0.985, 0.972, 0.94) * (0.97 + 0.05 * grain), c, smoothstep(16.0, 24.0, min(rim.x, rim.y) + ragged));
}

=== shader.wgsl
// Watercolour: thin washes that run a little, darker where they dry, on rough white paper
const RUN = 13.0; // slider 0.0 to 40.0: Runny paint
const BORDERS = 0.50; // slider 0.0 to 1.0: Dark borders
const PAPER = 0.30; // slider 0.0 to 0.9: Paper grain
const WATER = 0.74; // slider 0.35 to 1.0: Paint in the water
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }

fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  let at = p.at * p.size / u;
  // Wet paint does not stay where it was put
  var run = vec2f(noise(at / 34.0), noise(at / 34.0 + 71.0)) - 0.5;
  run += (vec2f(noise(at / 9.0), noise(at / 9.0 + 33.0)) - 0.5) * 0.45;
  let here = p.at + run * RUN * u / p.size;
  var near = vec3f(0.0);
  var far = vec3f(0.0);
  for (var i = 0; i < 10; i++) {
    let turn = f32(i) * 2.4;
    let way = vec2f(cos(turn), sin(turn)) * u / p.size;
    near += picture(here + way * (1.0 + 0.35 * f32(i))) * 0.1;
    far += picture(here + way * (5.0 + 1.5 * f32(i))) * 0.1;
  }
  // Washes: a few steps, one over the other
  let l = max(light(near), 0.001);
  let steps = l * 4.0 + (noise(at / 90.0) - 0.5) * 0.25;
  let wash = (floor(steps) + smoothstep(0.30, 0.70, fract(steps)) + 0.2) / 4.0;
  var c = near * mix(1.0, wash / l, 0.45);
  c = max(mix(vec3f(light(c)), c, 1.9), vec3f(0.0));
  c = 1.0 - (1.0 - c) * WATER;
  c = mix(c, vec3f(1.0), 0.10);
  // Pigment gathers at the borders and in the hollows of the paper
  let border = clamp(length(near - far) * 2.2, 0.0, 1.0);
  c *= 1.0 - border * BORDERS;
  let grain = noise(at / 1.7) * 0.6 + noise(at / 4.5) * 0.4;
  c *= 1.0 - (grain - 0.45) * PAPER * (1.2 - light(c));
  // Bare paper around the picture
  let rim = min(p.at, 1.0 - p.at) * p.size / u;
  let ragged = (noise(at / 22.0) - 0.5) * 26.0 + (noise(at / 5.0) - 0.5) * 9.0;
  return mix(vec3f(0.985, 0.972, 0.94) * (0.97 + 0.05 * grain), c, smoothstep(16.0, 24.0, min(rim.x, rim.y) + ragged));
}
`;
