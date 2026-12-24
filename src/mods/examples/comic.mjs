// Copied from marineverse-frontend/src/globe3d/mods/examples/comic.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Comic print

=== shader.glsl
// Comic print: four inks in dots at four angles, a little out of register, and a heavy line
const float DOTS = 6.5; // slider 3.0 to 16.0: Dot size
const float SLIP = 1.0; // slider 0.0 to 5.0: Misprint
const float LINES = 1.0; // slider 0.0 to 2.5: Outlines
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// How much of one ink is on the paper here
float ink(Screen p, float turn, vec4 which, vec2 slip) {
  float cell = DOTS * p.size.y / 900.0;
  mat2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 q = r * (p.at * p.size + slip * SLIP) / cell;
  vec2 center = (floor(q) + 0.5) * r * cell;
  vec3 c = picture(center / p.size);
  c = clamp(mix(vec3(light(c)), c, 1.8) * 1.12, 0.0, 1.0);
  float black = 1.0 - max(c.r, max(c.g, c.b));
  vec4 inks = vec4((1.0 - c - black) / max(1.0 - black, 0.001), black * black);
  float size = sqrt(clamp(dot(inks, which), 0.0, 1.0)) * 0.74;
  return 1.0 - smoothstep(size - 0.09, size + 0.09, length(fract(q) - 0.5) + 0.02);
}
vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  float cyan = ink(p, 0.2618, vec4(1.0, 0.0, 0.0, 0.0), vec2(1.3, 0.0) * u);
  float magenta = ink(p, 1.3090, vec4(0.0, 1.0, 0.0, 0.0), vec2(-0.9, 0.9) * u);
  float yellow = ink(p, 0.0, vec4(0.0, 0.0, 1.0, 0.0), vec2(0.0, -1.1) * u);
  float black = ink(p, 0.7854, vec4(0.0, 0.0, 0.0, 1.0), vec2(0.0));
  vec3 c = vec3(0.985, 0.95, 0.86);
  c *= mix(vec3(1.0), vec3(0.05, 0.62, 0.90), cyan);
  c *= mix(vec3(1.0), vec3(0.93, 0.13, 0.50), magenta);
  c *= mix(vec3(1.0), vec3(1.0, 0.88, 0.10), yellow);
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  float edge = 0.0;
  float next = 0.0;
  float past = 6.0 + 12.0 * n.rain;
  for (int k = 0; k < 4; k++) {
    float turn = float(k) * 0.7854;
    vec2 way = vec2(cos(turn), sin(turn)) * u / p.size;
    vec3 a = picture(p.at + way * 1.9);
    vec3 b = picture(p.at - way * 1.9);
    bool first = light(a) > light(b);
    vec3 beyond = picture(p.at + way * (first ? past : -past));
    float one = min(length(a - b), length(beyond - (first ? b : a)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  float line = max(black * 0.9, smoothstep(0.26, 0.44, edge * LINES));
  return mix(c, vec3(0.07, 0.06, 0.10), line);
}

=== shader.wgsl
// Comic print: four inks in dots at four angles, a little out of register, and a heavy line
const DOTS = 6.5; // slider 3.0 to 16.0: Dot size
const SLIP = 1.0; // slider 0.0 to 5.0: Misprint
const LINES = 1.0; // slider 0.0 to 2.5: Outlines
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }

// How much of one ink is on the paper here
fn ink(p: Screen, turn: f32, which: vec4f, slip: vec2f) -> f32 {
  let cell = DOTS * p.size.y / 900.0;
  let r = mat2x2f(cos(turn), sin(turn), -sin(turn), cos(turn));
  let q = r * (p.at * p.size + slip * SLIP) / cell;
  let center = (floor(q) + 0.5) * r * cell;
  var c = picture(center / p.size);
  c = clamp(mix(vec3f(light(c)), c, 1.8) * 1.12, vec3f(0.0), vec3f(1.0));
  let black = 1.0 - max(c.r, max(c.g, c.b));
  let inks = vec4f((1.0 - c - black) / max(1.0 - black, 0.001), black * black);
  let size = sqrt(clamp(dot(inks, which), 0.0, 1.0)) * 0.74;
  return 1.0 - smoothstep(size - 0.09, size + 0.09, length(fract(q) - 0.5) + 0.02);
}
fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  let cyan = ink(p, 0.2618, vec4f(1.0, 0.0, 0.0, 0.0), vec2f(1.3, 0.0) * u);
  let magenta = ink(p, 1.3090, vec4f(0.0, 1.0, 0.0, 0.0), vec2f(-0.9, 0.9) * u);
  let yellow = ink(p, 0.0, vec4f(0.0, 0.0, 1.0, 0.0), vec2f(0.0, -1.1) * u);
  let black = ink(p, 0.7854, vec4f(0.0, 0.0, 0.0, 1.0), vec2f(0.0));
  var c = vec3f(0.985, 0.95, 0.86);
  c *= mix(vec3f(1.0), vec3f(0.05, 0.62, 0.90), cyan);
  c *= mix(vec3f(1.0), vec3f(0.93, 0.13, 0.50), magenta);
  c *= mix(vec3f(1.0), vec3f(1.0, 0.88, 0.10), yellow);
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  var edge = 0.0;
  var next = 0.0;
  let past = 6.0 + 12.0 * n.rain;
  for (var k = 0; k < 4; k++) {
    let turn = f32(k) * 0.7854;
    let way = vec2f(cos(turn), sin(turn)) * u / p.size;
    let a = picture(p.at + way * 1.9);
    let b = picture(p.at - way * 1.9);
    let first = light(a) > light(b);
    let beyond = picture(p.at + way * select(-past, past, first));
    let one = min(length(a - b), length(beyond - select(a, b, first)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  let line = max(black * 0.9, smoothstep(0.26, 0.44, edge * LINES));
  return mix(c, vec3f(0.07, 0.06, 0.10), line);
}
`;
