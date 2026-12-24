// Copied from marineverse-frontend/src/globe3d/mods/examples/cartoon.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Cartoon

=== shader.glsl
// Cartoon: flat paint in a few steps, strong colours, a dark line around things
const float PAINT = 1.0; // slider 0.3 to 2.5: Smooth paint
const float SHADES = 6.0; // slider 2.0 to 14.0: Shades
const float LINES = 1.0; // slider 0.0 to 2.5: Outlines
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 screen(Screen p, Now n) {
  vec2 d = p.size.y / 900.0 / p.size;
  // The most even of four corners around the pixel: smooth paint with sharp borders
  vec3 best = p.color;
  float least = 9.0;
  for (int i = 0; i < 4; i++) {
    vec2 way = vec2(i == 0 || i == 3 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0);
    vec3 a = picture(p.at + d * PAINT * way * vec2(1.5, 1.5));
    vec3 b = picture(p.at + d * PAINT * way * vec2(5.0, 1.5));
    vec3 c = picture(p.at + d * PAINT * way * vec2(1.5, 5.0));
    vec3 e = picture(p.at + d * PAINT * way * vec2(4.5, 4.5));
    vec3 mean = (a + b + c + e) * 0.25;
    float rough = dot(abs(a - mean) + abs(b - mean) + abs(c - mean) + abs(e - mean), vec3(1.0));
    if (rough < least) { least = rough; best = mean; }
  }
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  float edge = 0.0;
  float next = 0.0;
  float past = 6.0 + 12.0 * n.rain;
  for (int k = 0; k < 4; k++) {
    float turn = float(k) * 0.7854;
    vec2 way = vec2(cos(turn), sin(turn)) * d;
    vec3 a = picture(p.at + way * 1.7);
    vec3 b = picture(p.at - way * 1.7);
    bool first = light(a) > light(b);
    vec3 beyond = picture(p.at + way * (first ? past : -past));
    float one = min(length(a - b), length(beyond - (first ? b : a)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  float l = max(light(best), 0.001);
  float steps = l * SHADES;
  float paint = (floor(steps) + smoothstep(0.42, 0.58, fract(steps)) + 0.15) / SHADES;
  vec3 c = best * paint / l;
  c = mix(vec3(light(c)), c, 1.55);
  c = pow(max(c, vec3(0.0)), vec3(0.86));
  return mix(c, vec3(0.04, 0.05, 0.13), smoothstep(0.24, 0.44, edge * LINES) * 0.92);
}

=== shader.wgsl
// Cartoon: flat paint in a few steps, strong colours, a dark line around things
const PAINT = 1.0; // slider 0.3 to 2.5: Smooth paint
const SHADES = 6.0; // slider 2.0 to 14.0: Shades
const LINES = 1.0; // slider 0.0 to 2.5: Outlines
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }

fn screen(p: Screen, n: Now) -> vec3f {
  let d = p.size.y / 900.0 / p.size;
  // The most even of four corners around the pixel: smooth paint with sharp borders
  var best = p.color;
  var least = 9.0;
  for (var i = 0; i < 4; i++) {
    let way = vec2f(select(1.0, -1.0, i == 0 || i == 3), select(1.0, -1.0, i < 2));
    let a = picture(p.at + d * PAINT * way * vec2f(1.5, 1.5));
    let b = picture(p.at + d * PAINT * way * vec2f(5.0, 1.5));
    let c = picture(p.at + d * PAINT * way * vec2f(1.5, 5.0));
    let e = picture(p.at + d * PAINT * way * vec2f(4.5, 4.5));
    let mean = (a + b + c + e) * 0.25;
    let rough = dot(abs(a - mean) + abs(b - mean) + abs(c - mean) + abs(e - mean), vec3f(1.0));
    if (rough < least) { least = rough; best = mean; }
  }
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  var edge = 0.0;
  var next = 0.0;
  let past = 6.0 + 12.0 * n.rain;
  for (var k = 0; k < 4; k++) {
    let turn = f32(k) * 0.7854;
    let way = vec2f(cos(turn), sin(turn)) * d;
    let a = picture(p.at + way * 1.7);
    let b = picture(p.at - way * 1.7);
    let first = light(a) > light(b);
    let beyond = picture(p.at + way * select(-past, past, first));
    let one = min(length(a - b), length(beyond - select(a, b, first)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  let l = max(light(best), 0.001);
  let steps = l * SHADES;
  let paint = (floor(steps) + smoothstep(0.42, 0.58, fract(steps)) + 0.15) / SHADES;
  var c = best * paint / l;
  c = mix(vec3f(light(c)), c, 1.55);
  c = pow(max(c, vec3f(0.0)), vec3f(0.86));
  return mix(c, vec3f(0.04, 0.05, 0.13), smoothstep(0.24, 0.44, edge * LINES) * 0.92);
}
`;
