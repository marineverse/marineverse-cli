// Copied from marineverse-frontend/src/globe3d/mods/examples/impressionist.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Impressionist

=== shader.glsl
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
