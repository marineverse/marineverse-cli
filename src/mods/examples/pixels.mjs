// Copied from marineverse-frontend/src/globe3d/mods/examples/pixels.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Pixels

=== shader.glsl
// Pixels: a console of 1990. Big pixels, few colours, and a pattern of dots between two of them
const float ROWS = 170.0; // slider 50.0 to 400.0: Rows of pixels
const float COLOURS = 5.0; // slider 2.0 to 12.0: Shades
float pattern(vec2 at) {
  float sum = 0.0;
  float part = 0.5;
  vec2 q = at;
  for (int i = 0; i < 3; i++) {
    vec2 bit = mod(floor(q), 2.0);
    sum += part * (bit.x < 0.5 ? (bit.y < 0.5 ? 0.0 : 0.75) : (bit.y < 0.5 ? 0.5 : 0.25)) * 1.5;
    q /= 2.0;
    part *= 0.25;
  }
  return sum;
}
vec3 screen(Screen p, Now n) {
  float side = max(floor(p.size.y / ROWS), 2.0);
  vec2 id = floor(p.at * p.size / side);
  vec3 c = vec3(0.0);
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) { c += picture((id + 0.25 + 0.5 * vec2(float(i), float(j))) * side / p.size) * 0.25; }
  }
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.5);
  c = pow(clamp(c, 0.0, 1.0), vec3(0.82));
  c = floor(c * floor(COLOURS) + pattern(id)) / floor(COLOURS);
  vec2 inside = fract(p.at * p.size / side);
  return c * (inside.y > 1.0 - 1.0 / side ? 0.92 : 1.04);
}

=== shader.wgsl
// Pixels: a console of 1990. Big pixels, few colours, and a pattern of dots between two of them
const ROWS = 170.0; // slider 50.0 to 400.0: Rows of pixels
const COLOURS = 5.0; // slider 2.0 to 12.0: Shades
fn pattern(at: vec2f) -> f32 {
  var sum = 0.0;
  var part = 0.5;
  var q = at;
  for (var i = 0; i < 3; i++) {
    let bit = floor(q) % 2.0;
    sum += part * select(select(0.25, 0.5, bit.y < 0.5), select(0.75, 0.0, bit.y < 0.5), bit.x < 0.5) * 1.5;
    q /= 2.0;
    part *= 0.25;
  }
  return sum;
}
fn screen(p: Screen, n: Now) -> vec3f {
  let side = max(floor(p.size.y / ROWS), 2.0);
  let id = floor(p.at * p.size / side);
  var c = vec3f(0.0);
  for (var j = 0; j < 2; j++) {
    for (var i = 0; i < 2; i++) { c += picture((id + 0.25 + 0.5 * vec2f(f32(i), f32(j))) * side / p.size) * 0.25; }
  }
  c = mix(vec3f(dot(c, vec3f(0.299, 0.587, 0.114))), c, 1.5);
  c = pow(clamp(c, vec3f(0.0), vec3f(1.0)), vec3f(0.82));
  c = floor(c * floor(COLOURS) + pattern(id)) / floor(COLOURS);
  let inside = fract(p.at * p.size / side);
  return c * select(1.04, 0.92, inside.y > 1.0 - 1.0 / side);
}
`;
