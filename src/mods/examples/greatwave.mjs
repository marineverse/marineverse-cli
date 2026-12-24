// Copied from marineverse-frontend/src/globe3d/mods/examples/greatwave.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Great wave

=== shader.glsl
// Great wave: a Japanese woodblock print. A few flat inks, blue lines, the grain of the wood and warm paper
const float SIZE = 1.0; // slider 0.4 to 2.5: Size of the shapes
const float LINES = 1.0; // slider 0.0 to 2.0: Lines
const float WOOD = 1.0; // slider 0.0 to 3.0: Wood grain
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  vec2 at = p.at * p.size / u;
  // Flat areas with sharp borders: the most even of four corners
  vec3 best = p.color;
  float least = 9.0;
  for (int i = 0; i < 4; i++) {
    float turn = float(i) * 1.5708 + 0.7854;
    vec3 a = picture(p.at + vec2(cos(turn), sin(turn)) * 2.0 * SIZE * u / p.size);
    vec3 b = picture(p.at + vec2(cos(turn - 0.6), sin(turn - 0.6)) * 6.5 * SIZE * u / p.size);
    vec3 c = picture(p.at + vec2(cos(turn + 0.6), sin(turn + 0.6)) * 6.5 * SIZE * u / p.size);
    vec3 e = picture(p.at + vec2(cos(turn), sin(turn)) * 9.0 * SIZE * u / p.size);
    vec3 mean = (a + b + c + e) * 0.25;
    float rough = dot(abs(a - mean) + abs(b - mean) + abs(c - mean) + abs(e - mean), vec3(1.0));
    if (rough < least) { least = rough; best = mean; }
  }
  // One block for each ink
  float l = pow(light(best), mix(0.55, 0.92, n.daylight));
  l += (noise(at / vec2(90.0, 14.0)) - 0.5) * 0.05;
  vec3 paper = vec3(0.945, 0.890, 0.765);
  vec3 c = vec3(0.085, 0.165, 0.330);
  c = mix(c, vec3(0.170, 0.345, 0.520), smoothstep(0.20, 0.225, l));
  c = mix(c, vec3(0.420, 0.590, 0.665), smoothstep(0.36, 0.385, l));
  c = mix(c, vec3(0.735, 0.800, 0.745), smoothstep(0.53, 0.555, l));
  c = mix(c, paper, smoothstep(0.69, 0.715, l));
  // Warm colours have blocks of their own: ochre and vermilion
  float warm = best.r - max(best.b, best.g * 0.75);
  c = mix(c, mix(vec3(0.66, 0.42, 0.30), vec3(0.93, 0.74, 0.50), smoothstep(0.34, 0.60, l)), smoothstep(0.09, 0.12, warm));
  c = mix(c, vec3(0.755, 0.235, 0.150), smoothstep(0.26, 0.30, best.r - best.g) * smoothstep(0.16, 0.22, best.r - best.b));
  // The sky darkens to the top, wiped by hand
  float wipe = 1.0 - smoothstep(0.0, 0.20 + 0.03 * noise(vec2(p.at.x * 6.0, 2.0)), p.at.y);
  c = mix(c, c * vec3(0.24, 0.38, 0.58), wipe * 0.80);
  // The lines, cut a little unevenly. A raindrop is bright but thin: the brighter side does not go on, so it gets none
  float edge = 0.0;
  float next = 0.0;
  float past = 6.0 + 12.0 * n.rain;
  vec2 shake = (vec2(noise(at / 11.0), noise(at / 11.0 + 40.0)) - 0.5) * 1.8 * u / p.size;
  for (int k = 0; k < 4; k++) {
    float turn = float(k) * 0.7854;
    vec2 way = vec2(cos(turn), sin(turn)) * u / p.size;
    vec3 a = picture(p.at + shake + way * 1.8);
    vec3 b = picture(p.at + shake - way * 1.8);
    bool first = light(a) > light(b);
    vec3 beyond = picture(p.at + shake + way * (first ? past : -past));
    float one = min(length(a - b), length(beyond - (first ? b : a)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  c = mix(c, vec3(0.065, 0.115, 0.235), smoothstep(0.17, 0.27, edge * LINES) * 0.93);
  // Wood and paper show through
  float grain = noise(vec2(at.x / 60.0, at.y / 1.8 + noise(at / 80.0) * 9.0));
  c = mix(c, paper, (grain - 0.35) * 0.17 * WOOD * (1.0 - light(c) * 0.6));
  return c * (0.955 + 0.075 * noise(at / 1.6));
}

=== shader.wgsl
// Great wave: a Japanese woodblock print. A few flat inks, blue lines, the grain of the wood and warm paper
const SIZE = 1.0; // slider 0.4 to 2.5: Size of the shapes
const LINES = 1.0; // slider 0.0 to 2.0: Lines
const WOOD = 1.0; // slider 0.0 to 3.0: Wood grain
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }

fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  let at = p.at * p.size / u;
  // Flat areas with sharp borders: the most even of four corners
  var best = p.color;
  var least = 9.0;
  for (var i = 0; i < 4; i++) {
    let turn = f32(i) * 1.5708 + 0.7854;
    let a = picture(p.at + vec2f(cos(turn), sin(turn)) * 2.0 * SIZE * u / p.size);
    let b = picture(p.at + vec2f(cos(turn - 0.6), sin(turn - 0.6)) * 6.5 * SIZE * u / p.size);
    let c = picture(p.at + vec2f(cos(turn + 0.6), sin(turn + 0.6)) * 6.5 * SIZE * u / p.size);
    let e = picture(p.at + vec2f(cos(turn), sin(turn)) * 9.0 * SIZE * u / p.size);
    let mean = (a + b + c + e) * 0.25;
    let rough = dot(abs(a - mean) + abs(b - mean) + abs(c - mean) + abs(e - mean), vec3f(1.0));
    if (rough < least) { least = rough; best = mean; }
  }
  // One block for each ink
  var l = pow(light(best), mix(0.55, 0.92, n.daylight));
  l += (noise(at / vec2f(90.0, 14.0)) - 0.5) * 0.05;
  let paper = vec3f(0.945, 0.890, 0.765);
  var c = vec3f(0.085, 0.165, 0.330);
  c = mix(c, vec3f(0.170, 0.345, 0.520), smoothstep(0.20, 0.225, l));
  c = mix(c, vec3f(0.420, 0.590, 0.665), smoothstep(0.36, 0.385, l));
  c = mix(c, vec3f(0.735, 0.800, 0.745), smoothstep(0.53, 0.555, l));
  c = mix(c, paper, smoothstep(0.69, 0.715, l));
  // Warm colours have blocks of their own: ochre and vermilion
  let warm = best.r - max(best.b, best.g * 0.75);
  c = mix(c, mix(vec3f(0.66, 0.42, 0.30), vec3f(0.93, 0.74, 0.50), smoothstep(0.34, 0.60, l)), smoothstep(0.09, 0.12, warm));
  c = mix(c, vec3f(0.755, 0.235, 0.150), smoothstep(0.26, 0.30, best.r - best.g) * smoothstep(0.16, 0.22, best.r - best.b));
  // The sky darkens to the top, wiped by hand
  let wipe = 1.0 - smoothstep(0.0, 0.20 + 0.03 * noise(vec2f(p.at.x * 6.0, 2.0)), p.at.y);
  c = mix(c, c * vec3f(0.24, 0.38, 0.58), wipe * 0.80);
  // The lines, cut a little unevenly. A raindrop is bright but thin: the brighter side does not go on, so it gets none
  var edge = 0.0;
  var next = 0.0;
  let past = 6.0 + 12.0 * n.rain;
  let shake = (vec2f(noise(at / 11.0), noise(at / 11.0 + 40.0)) - 0.5) * 1.8 * u / p.size;
  for (var k = 0; k < 4; k++) {
    let turn = f32(k) * 0.7854;
    let way = vec2f(cos(turn), sin(turn)) * u / p.size;
    let a = picture(p.at + shake + way * 1.8);
    let b = picture(p.at + shake - way * 1.8);
    let first = light(a) > light(b);
    let beyond = picture(p.at + shake + way * select(-past, past, first));
    let one = min(length(a - b), length(beyond - select(a, b, first)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  c = mix(c, vec3f(0.065, 0.115, 0.235), smoothstep(0.17, 0.27, edge * LINES) * 0.93);
  // Wood and paper show through
  let grain = noise(vec2f(at.x / 60.0, at.y / 1.8 + noise(at / 80.0) * 9.0));
  c = mix(c, paper, (grain - 0.35) * 0.17 * WOOD * (1.0 - light(c) * 0.6));
  return c * (0.955 + 0.075 * noise(at / 1.6));
}
`;
