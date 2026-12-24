// Copied from marineverse-frontend/src/globe3d/mods/examples/starry.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Starry night

=== shader.glsl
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

=== shader.wgsl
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
`;
