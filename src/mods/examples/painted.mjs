// Copied from marineverse-frontend/src/globe3d/mods/examples/painted.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Painted world

=== shader.glsl
// == sky
// Starry night: long strokes that follow a slow swirl, in deep blue and yellow
const float BRUSH = 1.0; // slider 0.4 to 2.5: Brush size
const float WHIRLS = 1.0; // slider 0.0 to 2.0: Whirls
const float MOTION = 1.0; // slider 0.0 to 8.0: Movement
const float DETAIL = 0.90; // slider 0.0 to 1.0: Clear boats

// Which way the paint runs here: around a few whirls, and level towards the bottom
float flow(vec2 at, float time) {
  vec2 way = vec2(1.0, 0.15);
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    vec2 eye = vec2(0.22 + 0.36 * k, 0.16 + 0.24 * hash(vec2(k, 3.0)));
    vec2 off = at - eye;
    float near = exp(-dot(off, off) * 26.0);
    way += vec2(-off.y, off.x) * near * 30.0 * WHIRLS * (mod(k, 2.0) < 0.5 ? 1.0 : -1.0);
  }
  return atan(way.y, way.x) + (noise(at * 5.0 + time * 0.03 * MOTION) - 0.5) * 0.9;
}
vec3 strokes(Screen p, vec3 under, float wide, float seed, float detail, float turn) {
  float u = p.size.y / 900.0;
  vec2 cell = vec2(wide * u);
  vec2 q = p.at * p.size / cell;
  vec3 c = under;
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 3; i++) {
      vec2 id = floor(q) + vec2(float(i), float(j)) - 1.0;
      float r = hash(id + seed);
      float s = hash(id + seed + 23.1);
      vec2 center = id + 0.5 + (vec2(r, s) - 0.5) * 0.6;
      vec3 paint = picture(center * cell / p.size);
      vec2 off = q - center;
      off = vec2(off.x * cos(turn) + off.y * sin(turn), off.y * cos(turn) - off.x * sin(turn));
      float on = 1.0 - smoothstep(0.7, 1.0, length(off / vec2(1.25, 0.34)));
      if (detail > 0.0) { on *= smoothstep(detail, detail * 1.6, length(paint - under)); }
      paint = paint * (0.80 + 0.40 * r) + 0.10 * r * s;
      paint += (off.y * 0.5 + 0.05) * 0.30 * (0.25 + dot(paint, vec3(0.333)));   // the ridge of thick paint
      c = mix(c, paint, on);
    }
  }
  return c;
}
// Oil colours for a shade: deep blue, blue, pale green and yellow. What is warm turns orange
vec3 oil(vec3 paint, float daylight) {
  float l = dot(paint, vec3(0.299, 0.587, 0.114)) * mix(1.7, 1.0, daylight);
  vec3 c = mix(vec3(0.05, 0.10, 0.31), vec3(0.17, 0.40, 0.75), smoothstep(0.03, 0.42, l));
  c = mix(c, vec3(0.66, 0.83, 0.80), smoothstep(0.45, 0.80, l));
  c = mix(c, vec3(1.0, 0.87, 0.40), smoothstep(0.76, 0.96, l));
  float warm = smoothstep(0.08, 0.40, paint.r - paint.b);
  return mix(c, vec3(1.0, 0.58, 0.13) * (0.60 + 0.65 * l), warm);
}
vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  float way = flow(p.at * vec2(p.size.x / p.size.y, 1.0), n.time);
  vec3 c = strokes(p, p.color * 0.5, 21.0 * BRUSH, 5.0, 0.0, way);
  c = strokes(p, c, 13.0 * BRUSH, 31.0, 0.0, way);
  c = strokes(p, c, 6.0 * BRUSH, 11.0, 0.22, way);
  // Last a fine brush: where the strokes went over the edge of a boat, a mast or a flag, its own colour comes back
  vec2 shake = (vec2(noise(p.at * p.size / u / 3.0), noise(p.at * p.size / u / 3.0 + 50.0)) - 0.5) * 2.4 * u / p.size;
  vec3 fine = (picture(p.at + shake) + picture(p.at + shake * 0.3)) * 0.5;
  c = mix(c, fine, smoothstep(0.10, 0.26, length(fine - c)) * DETAIL);
  return max(oil(c, n.daylight), vec3(0.0));
}

// == sea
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

// == land
// Impressionist: the picture painted again with thousands of dabs, wide ones first and small ones where there is detail
const float BRUSH = 1.0; // slider 0.4 to 2.5: Brush size
const float LOOSE = 1.0; // slider 0.0 to 3.0: Loose hand
const float PLAY = 0.055; // slider 0.0 to 0.25: Play of colours
const float DETAIL = 0.88; // slider 0.0 to 1.0: Clear boats
float bristle(vec2 q, float seed) { return noise(vec2(q.x * 1.5, q.y * 11.0) + seed * 57.0); }

// One layer of dabs over what is there. wide: of a dab, in steps of 1/900 of the height. detail: how far off the colour must be for a dab to go on
vec3 dabs(Screen p, vec3 under, float wide, float seed, float detail, float way) {
  vec2 cell = vec2(wide * p.size.y / 900.0);
  vec2 q = p.at * p.size / cell;
  vec3 c = under;
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 3; i++) {
      vec2 id = floor(q) + vec2(float(i), float(j)) - 1.0;
      float r = hash(id + seed);
      float s = hash(id + seed + 41.7);
      vec2 center = id + 0.5 + (vec2(r, s) - 0.5) * 0.7;
      vec3 paint = picture(center * cell / p.size);
      float turn = way + (s - 0.5) * 0.7 * LOOSE;
      vec2 off = q - center;
      off = vec2(off.x * cos(turn) + off.y * sin(turn), off.y * cos(turn) - off.x * sin(turn));
      float hair = bristle(off, r);
      float on = 1.0 - smoothstep(0.75, 1.0, length(off / vec2(1.18, 0.46)) + (hair - 0.5) * 0.5);
      if (detail > 0.0) { on *= smoothstep(detail, detail * 1.6, length(paint - under)); }
      paint += (vec3(r, s, fract(r * 7.0 + s)) - 0.5) * PLAY + (hair - 0.5) * 0.11;
      c = mix(c, paint, on * 0.94);
    }
  }
  return c;
}
// The colours of the palette: strong ones, and violet instead of black
vec3 mixed(vec3 c, float daylight) {
  c = mix(vec3(dot(c, vec3(0.333))), c, 1.5) * mix(1.5, 1.0, daylight);
  return mix(c, vec3(0.26, 0.25, 0.50), 0.42 * (1.0 - smoothstep(0.0, 0.42, dot(c, vec3(0.333)))));
}
vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  float way = (noise(p.at * vec2(4.0, 3.0)) - 0.5) * 2.0 * LOOSE;   // which way the hand goes here
  vec3 c = dabs(p, p.color, 44.0 * BRUSH, 3.0, 0.0, way);
  c = dabs(p, c, 24.0 * BRUSH, 19.0, 0.10, way);
  c = dabs(p, c, 7.5 * BRUSH, 37.0, 0.17, way);
  // Last a fine brush: where the dabs went over the edge of a boat, a mast or a flag, its own colour comes back
  vec2 shake = (vec2(noise(p.at * p.size / u / 3.0), noise(p.at * p.size / u / 3.0 + 50.0)) - 0.5) * 2.4 * u / p.size;
  vec3 fine = (picture(p.at + shake) + picture(p.at + shake * 0.3)) * 0.5;
  c = mix(c, fine, smoothstep(0.10, 0.26, length(fine - c)) * DETAIL);
  c = mixed(c, n.daylight);
  float canvas = noise(p.at * p.size / u * 0.55);
  return max(c * (0.95 + 0.10 * canvas) + 0.015, vec3(0.0));
}

=== shader.wgsl
// == sky
// Starry night: long strokes that follow a slow swirl, in deep blue and yellow
const BRUSH = 1.0; // slider 0.4 to 2.5: Brush size
const WHIRLS = 1.0; // slider 0.0 to 2.0: Whirls
const MOTION = 1.0; // slider 0.0 to 8.0: Movement
const DETAIL = 0.90; // slider 0.0 to 1.0: Clear boats

// Which way the paint runs here: around a few whirls, and level towards the bottom
fn flow(at: vec2f, time: f32) -> f32 {
  var way = vec2f(1.0, 0.15);
  for (var i = 0; i < 5; i++) {
    let k = f32(i);
    let eye = vec2f(0.22 + 0.36 * k, 0.16 + 0.24 * hash(vec2f(k, 3.0)));
    let off = at - eye;
    let near = exp(-dot(off, off) * 26.0);
    way += vec2f(-off.y, off.x) * near * 30.0 * WHIRLS * select(-1.0, 1.0, k % 2.0 < 0.5);
  }
  return atan2(way.y, way.x) + (noise(at * 5.0 + time * 0.03 * MOTION) - 0.5) * 0.9;
}
fn strokes(p: Screen, under: vec3f, wide: f32, seed: f32, detail: f32, turn: f32) -> vec3f {
  let u = p.size.y / 900.0;
  let cell = vec2f(wide * u);
  let q = p.at * p.size / cell;
  var c = under;
  for (var j = 0; j < 3; j++) {
    for (var i = 0; i < 3; i++) {
      let id = floor(q) + vec2f(f32(i), f32(j)) - 1.0;
      let r = hash(id + seed);
      let s = hash(id + seed + 23.1);
      let center = id + 0.5 + (vec2f(r, s) - 0.5) * 0.6;
      var paint = picture(center * cell / p.size);
      var off = q - center;
      off = vec2f(off.x * cos(turn) + off.y * sin(turn), off.y * cos(turn) - off.x * sin(turn));
      var on = 1.0 - smoothstep(0.7, 1.0, length(off / vec2f(1.25, 0.34)));
      if (detail > 0.0) { on *= smoothstep(detail, detail * 1.6, length(paint - under)); }
      paint = paint * (0.80 + 0.40 * r) + 0.10 * r * s;
      paint += (off.y * 0.5 + 0.05) * 0.30 * (0.25 + dot(paint, vec3f(0.333)));   // the ridge of thick paint
      c = mix(c, paint, on);
    }
  }
  return c;
}
// Oil colours for a shade: deep blue, blue, pale green and yellow. What is warm turns orange
fn oil(paint: vec3f, daylight: f32) -> vec3f {
  let l = dot(paint, vec3f(0.299, 0.587, 0.114)) * mix(1.7, 1.0, daylight);
  var c = mix(vec3f(0.05, 0.10, 0.31), vec3f(0.17, 0.40, 0.75), smoothstep(0.03, 0.42, l));
  c = mix(c, vec3f(0.66, 0.83, 0.80), smoothstep(0.45, 0.80, l));
  c = mix(c, vec3f(1.0, 0.87, 0.40), smoothstep(0.76, 0.96, l));
  let warm = smoothstep(0.08, 0.40, paint.r - paint.b);
  return mix(c, vec3f(1.0, 0.58, 0.13) * (0.60 + 0.65 * l), warm);
}
fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  let way = flow(p.at * vec2f(p.size.x / p.size.y, 1.0), n.time);
  var c = strokes(p, p.color * 0.5, 21.0 * BRUSH, 5.0, 0.0, way);
  c = strokes(p, c, 13.0 * BRUSH, 31.0, 0.0, way);
  c = strokes(p, c, 6.0 * BRUSH, 11.0, 0.22, way);
  // Last a fine brush: where the strokes went over the edge of a boat, a mast or a flag, its own colour comes back
  let shake = (vec2f(noise(p.at * p.size / u / 3.0), noise(p.at * p.size / u / 3.0 + 50.0)) - 0.5) * 2.4 * u / p.size;
  let fine = (picture(p.at + shake) + picture(p.at + shake * 0.3)) * 0.5;
  c = mix(c, fine, smoothstep(0.10, 0.26, length(fine - c)) * DETAIL);
  return max(oil(c, n.daylight), vec3f(0.0));
}

// == sea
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

// == land
// Impressionist: the picture painted again with thousands of dabs, wide ones first and small ones where there is detail
const BRUSH = 1.0; // slider 0.4 to 2.5: Brush size
const LOOSE = 1.0; // slider 0.0 to 3.0: Loose hand
const PLAY = 0.055; // slider 0.0 to 0.25: Play of colours
const DETAIL = 0.88; // slider 0.0 to 1.0: Clear boats
fn bristle(q: vec2f, seed: f32) -> f32 { return noise(vec2f(q.x * 1.5, q.y * 11.0) + seed * 57.0); }

// One layer of dabs over what is there. wide: of a dab, in steps of 1/900 of the height. detail: how far off the colour must be for a dab to go on
fn dabs(p: Screen, under: vec3f, wide: f32, seed: f32, detail: f32, way: f32) -> vec3f {
  let cell = vec2f(wide * p.size.y / 900.0);
  let q = p.at * p.size / cell;
  var c = under;
  for (var j = 0; j < 3; j++) {
    for (var i = 0; i < 3; i++) {
      let id = floor(q) + vec2f(f32(i), f32(j)) - 1.0;
      let r = hash(id + seed);
      let s = hash(id + seed + 41.7);
      let center = id + 0.5 + (vec2f(r, s) - 0.5) * 0.7;
      var paint = picture(center * cell / p.size);
      let turn = way + (s - 0.5) * 0.7 * LOOSE;
      var off = q - center;
      off = vec2f(off.x * cos(turn) + off.y * sin(turn), off.y * cos(turn) - off.x * sin(turn));
      let hair = bristle(off, r);
      var on = 1.0 - smoothstep(0.75, 1.0, length(off / vec2f(1.18, 0.46)) + (hair - 0.5) * 0.5);
      if (detail > 0.0) { on *= smoothstep(detail, detail * 1.6, length(paint - under)); }
      paint += (vec3f(r, s, fract(r * 7.0 + s)) - 0.5) * PLAY + (hair - 0.5) * 0.11;
      c = mix(c, paint, on * 0.94);
    }
  }
  return c;
}
// The colours of the palette: strong ones, and violet instead of black
fn mixed(paint: vec3f, daylight: f32) -> vec3f {
  let c = mix(vec3f(dot(paint, vec3f(0.333))), paint, 1.5) * mix(1.5, 1.0, daylight);
  return mix(c, vec3f(0.26, 0.25, 0.50), 0.42 * (1.0 - smoothstep(0.0, 0.42, dot(c, vec3f(0.333)))));
}
fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  let way = (noise(p.at * vec2f(4.0, 3.0)) - 0.5) * 2.0 * LOOSE;   // which way the hand goes here
  var c = dabs(p, p.color, 44.0 * BRUSH, 3.0, 0.0, way);
  c = dabs(p, c, 24.0 * BRUSH, 19.0, 0.10, way);
  c = dabs(p, c, 7.5 * BRUSH, 37.0, 0.17, way);
  // Last a fine brush: where the dabs went over the edge of a boat, a mast or a flag, its own colour comes back
  let shake = (vec2f(noise(p.at * p.size / u / 3.0), noise(p.at * p.size / u / 3.0 + 50.0)) - 0.5) * 2.4 * u / p.size;
  let fine = (picture(p.at + shake) + picture(p.at + shake * 0.3)) * 0.5;
  c = mix(c, fine, smoothstep(0.10, 0.26, length(fine - c)) * DETAIL);
  c = mixed(c, n.daylight);
  let canvas = noise(p.at * p.size / u * 0.55);
  return max(c * (0.95 + 0.10 * canvas) + 0.015, vec3f(0.0));
}
`;
