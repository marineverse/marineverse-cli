// Copied from marineverse-frontend/src/globe3d/mods/examples/pencil.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Pencil

=== shader.glsl
// Pencil: hatching in three directions, one more for every darker shade, on warm paper with a breath of colour
const float GAP = 1.0; // slider 0.5 to 2.5: Space between lines
const float LEAD = 0.88; // slider 0.3 to 1.0: Soft or hard
const float COLOUR = 0.55; // slider 0.0 to 1.0: Coloured pencils
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float hatch(vec2 at, float turn, float gap) {
  vec2 q = vec2(at.x * cos(turn) + at.y * sin(turn), at.y * cos(turn) - at.x * sin(turn));
  float hand = (noise(q / vec2(70.0, 9.0)) - 0.5) * 3.0;
  float line = abs(fract((q.y + hand) / (gap * GAP)) - 0.5) * 2.0;
  return (1.0 - smoothstep(0.25, 0.75, line)) * (0.55 + 0.45 * noise(q / vec2(16.0, 1.6)));
}
vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  vec2 at = p.at * p.size / u;
  vec2 shake = (vec2(noise(at / 26.0), noise(at / 26.0 + 9.0)) - 0.5) * 3.0 * u / p.size;
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  float edge = 0.0;
  float next = 0.0;
  float past = 6.0 + 12.0 * n.rain;
  vec3 soft = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    float turn = float(k) * 0.7854;
    vec2 way = vec2(cos(turn), sin(turn)) * u / p.size;
    vec3 a = picture(p.at + shake + way * 1.2);
    vec3 b = picture(p.at + shake - way * 1.2);
    bool first = light(a) > light(b);
    vec3 beyond = picture(p.at + shake + way * (first ? past : -past));
    float one = min(abs(light(a) - light(b)), abs(light(beyond) - light(first ? b : a)));
    next = max(next, min(edge, one));
    edge = max(edge, one);
    soft += (a + b) / 8.0;
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  float tone = pow(light(soft), mix(0.6, 0.9, n.daylight));
  float lead = 0.0;
  lead = max(lead, hatch(at, 0.72, 5.0) * (1.0 - smoothstep(0.50, 0.76, tone)) * 0.52);
  lead = max(lead, hatch(at + 13.0, -0.62, 5.5) * (1.0 - smoothstep(0.32, 0.52, tone)) * 0.75);
  lead = max(lead, hatch(at + 29.0, 1.50, 3.6) * (1.0 - smoothstep(0.14, 0.32, tone)) * 0.95);
  float grain = noise(at / 1.4);
  lead = max(lead, smoothstep(0.06, 0.22, edge) * (0.70 + 0.30 * grain));
  vec3 paper = vec3(0.965, 0.945, 0.90) * (0.96 + 0.06 * grain);
  vec3 tint = mix(vec3(light(soft)), soft, 1.7);
  paper = mix(paper, paper * (0.45 + 0.75 * tint), COLOUR);
  return mix(paper, vec3(0.16, 0.15, 0.18), clamp(lead, 0.0, 1.0) * LEAD);
}

=== shader.wgsl
// Pencil: hatching in three directions, one more for every darker shade, on warm paper with a breath of colour
const GAP = 1.0; // slider 0.5 to 2.5: Space between lines
const LEAD = 0.88; // slider 0.3 to 1.0: Soft or hard
const COLOUR = 0.55; // slider 0.0 to 1.0: Coloured pencils
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }
fn hatch(at: vec2f, turn: f32, gap: f32) -> f32 {
  let q = vec2f(at.x * cos(turn) + at.y * sin(turn), at.y * cos(turn) - at.x * sin(turn));
  let hand = (noise(q / vec2f(70.0, 9.0)) - 0.5) * 3.0;
  let line = abs(fract((q.y + hand) / (gap * GAP)) - 0.5) * 2.0;
  return (1.0 - smoothstep(0.25, 0.75, line)) * (0.55 + 0.45 * noise(q / vec2f(16.0, 1.6)));
}
fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  let at = p.at * p.size / u;
  let shake = (vec2f(noise(at / 26.0), noise(at / 26.0 + 9.0)) - 0.5) * 3.0 * u / p.size;
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  var edge = 0.0;
  var next = 0.0;
  let past = 6.0 + 12.0 * n.rain;
  var soft = vec3f(0.0);
  for (var k = 0; k < 4; k++) {
    let turn = f32(k) * 0.7854;
    let way = vec2f(cos(turn), sin(turn)) * u / p.size;
    let a = picture(p.at + shake + way * 1.2);
    let b = picture(p.at + shake - way * 1.2);
    let first = light(a) > light(b);
    let beyond = picture(p.at + shake + way * select(-past, past, first));
    let one = min(abs(light(a) - light(b)), abs(light(beyond) - light(select(a, b, first))));
    next = max(next, min(edge, one));
    edge = max(edge, one);
    soft += (a + b) / 8.0;
  }
  edge = mix(edge, next, n.rain);   // the end of a long drop is an edge one way only
  let tone = pow(light(soft), mix(0.6, 0.9, n.daylight));
  var lead = 0.0;
  lead = max(lead, hatch(at, 0.72, 5.0) * (1.0 - smoothstep(0.50, 0.76, tone)) * 0.52);
  lead = max(lead, hatch(at + 13.0, -0.62, 5.5) * (1.0 - smoothstep(0.32, 0.52, tone)) * 0.75);
  lead = max(lead, hatch(at + 29.0, 1.50, 3.6) * (1.0 - smoothstep(0.14, 0.32, tone)) * 0.95);
  let grain = noise(at / 1.4);
  lead = max(lead, smoothstep(0.06, 0.22, edge) * (0.70 + 0.30 * grain));
  var paper = vec3f(0.965, 0.945, 0.90) * (0.96 + 0.06 * grain);
  let tint = mix(vec3f(light(soft)), soft, 1.7);
  paper = mix(paper, paper * (0.45 + 0.75 * tint), COLOUR);
  return mix(paper, vec3f(0.16, 0.15, 0.18), clamp(lead, 0.0, 1.0) * LEAD);
}
`;
