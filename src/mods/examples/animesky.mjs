// Copied from marineverse-frontend/src/globe3d/mods/examples/animesky.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Anime sky

=== shader.glsl
// == sky
// Anime: a painted film background. Smooth clean paint, blue shadows, glowing light, thin coloured lines
const float SMOOTH = 1.0; // slider 0.3 to 2.5: Smooth paint
const float GLOW = 1.0; // slider 0.0 to 2.5: Glow
const float SHADE = 1.0; // slider 0.0 to 2.0: Blue shadows
const float LINES = 0.72; // slider 0.0 to 1.0: Outlines
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// Clean paint: of four corners around the pixel the most even one, so areas melt together and borders stay sharp
vec3 clean(Screen p, float u) {
  vec3 sum = vec3(0.0);
  float parts = 0.0;
  for (int i = 0; i < 4; i++) {
    float turn = float(i) * 1.5708 + 0.7854;
    vec3 mean = vec3(0.0);
    vec3 square = vec3(0.0);
    for (int k = 0; k < 5; k++) {
      float a = turn + (float(k) - 2.0) * 0.36;
      float far = k == 0 || k == 4 ? 7.0 : (k == 2 ? 1.5 : 4.0);
      vec3 c = picture(p.at + vec2(cos(a), sin(a)) * far * u / p.size);
      mean += c / 5.0;
      square += c * c / 5.0;
    }
    float rough = dot(max(square - mean * mean, vec3(0.0)), vec3(1.0));
    float part = 1.0 / (0.00002 + rough * rough * 60.0);
    sum += mean * part;
    parts += part;
  }
  return sum / parts;
}
vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;
  vec3 c = clean(p, u * SMOOTH);
  float l = max(light(c), 0.001);
  // Light in soft steps, more of it than there is
  float lit = pow(l, mix(0.62, 0.82, n.daylight));
  float steps = lit * 5.0;
  float cel = (floor(steps) + smoothstep(0.25, 0.75, fract(steps))) / 5.0;
  lit = mix(lit, cel, 0.55);
  lit = mix(lit, lit * lit * (3.0 - 2.0 * lit), 0.45);
  c = c / l * lit;
  c = max(mix(vec3(lit), c, 1.45), vec3(0.0));
  c = mix(c, vec3(0.13, 0.26, 0.60), smoothstep(0.35, 0.75, c.b - max(c.r, c.g)) * 0.7);   // no harsh blue
  // Shadows are blue, light is warm
  c = mix(c, c * vec3(0.72, 0.92, 1.35) + vec3(0.0, 0.025, 0.085), (1.0 - smoothstep(0.10, 0.62, lit)) * SHADE);
  c = mix(c, c * vec3(1.05, 1.02, 0.95) + 0.02, smoothstep(0.62, 0.95, lit));
  // What is bright glows
  vec3 glow = vec3(0.0);
  for (int k = 0; k < 6; k++) {
    float a = float(k) * 2.4;
    vec3 far = picture(p.at + vec2(cos(a), sin(a)) * (6.0 + 7.0 * float(k)) * u / p.size);
    glow += far * smoothstep(0.55, 0.95, light(far)) / 6.0;
  }
  c = 1.0 - (1.0 - min(c, vec3(1.0))) * (1.0 - min(glow * GLOW * vec3(0.42, 0.37, 0.32), vec3(1.0)));
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  float edge = 0.0;
  float past = 6.0 + 12.0 * n.rain;
  for (int k = 0; k < 2; k++) {
    vec2 way = vec2(float(1 - k), float(k)) * u / p.size;
    vec3 a = picture(p.at + way * 1.1);
    vec3 b = picture(p.at - way * 1.1);
    bool first = light(a) > light(b);
    vec3 beyond = picture(p.at + way * (first ? past : -past));
    edge += min(length(a - b), length(beyond - (first ? b : a)));
  }
  // In a darker shade of the same colour, not in black
  return mix(c, c * vec3(0.22, 0.20, 0.34), smoothstep(0.22, 0.50, edge) * LINES);
}

=== shader.wgsl
// == sky
// Anime: a painted film background. Smooth clean paint, blue shadows, glowing light, thin coloured lines
const SMOOTH = 1.0; // slider 0.3 to 2.5: Smooth paint
const GLOW = 1.0; // slider 0.0 to 2.5: Glow
const SHADE = 1.0; // slider 0.0 to 2.0: Blue shadows
const LINES = 0.72; // slider 0.0 to 1.0: Outlines
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }

// Clean paint: of four corners around the pixel the most even one, so areas melt together and borders stay sharp
fn clean(p: Screen, u: f32) -> vec3f {
  var sum = vec3f(0.0);
  var parts = 0.0;
  for (var i = 0; i < 4; i++) {
    let turn = f32(i) * 1.5708 + 0.7854;
    var mean = vec3f(0.0);
    var square = vec3f(0.0);
    for (var k = 0; k < 5; k++) {
      let a = turn + (f32(k) - 2.0) * 0.36;
      let far = select(select(4.0, 1.5, k == 2), 7.0, k == 0 || k == 4);
      let c = picture(p.at + vec2f(cos(a), sin(a)) * far * u / p.size);
      mean += c / 5.0;
      square += c * c / 5.0;
    }
    let rough = dot(max(square - mean * mean, vec3f(0.0)), vec3f(1.0));
    let part = 1.0 / (0.00002 + rough * rough * 60.0);
    sum += mean * part;
    parts += part;
  }
  return sum / parts;
}
fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;
  var c = clean(p, u * SMOOTH);
  let l = max(light(c), 0.001);
  // Light in soft steps, more of it than there is
  var lit = pow(l, mix(0.62, 0.82, n.daylight));
  let steps = lit * 5.0;
  let cel = (floor(steps) + smoothstep(0.25, 0.75, fract(steps))) / 5.0;
  lit = mix(lit, cel, 0.55);
  lit = mix(lit, lit * lit * (3.0 - 2.0 * lit), 0.45);
  c = c / l * lit;
  c = max(mix(vec3f(lit), c, 1.45), vec3f(0.0));
  c = mix(c, vec3f(0.13, 0.26, 0.60), smoothstep(0.35, 0.75, c.b - max(c.r, c.g)) * 0.7);   // no harsh blue
  // Shadows are blue, light is warm
  c = mix(c, c * vec3f(0.72, 0.92, 1.35) + vec3f(0.0, 0.025, 0.085), (1.0 - smoothstep(0.10, 0.62, lit)) * SHADE);
  c = mix(c, c * vec3f(1.05, 1.02, 0.95) + 0.02, smoothstep(0.62, 0.95, lit));
  // What is bright glows
  var glow = vec3f(0.0);
  for (var k = 0; k < 6; k++) {
    let a = f32(k) * 2.4;
    let far = picture(p.at + vec2f(cos(a), sin(a)) * (6.0 + 7.0 * f32(k)) * u / p.size);
    glow += far * smoothstep(0.55, 0.95, light(far)) / 6.0;
  }
  c = 1.0 - (1.0 - min(c, vec3f(1.0))) * (1.0 - min(glow * GLOW * vec3f(0.42, 0.37, 0.32), vec3f(1.0)));
  // A line where two sides differ and the brighter one goes on: a raindrop is bright but thin, so it gets none
  var edge = 0.0;
  let past = 6.0 + 12.0 * n.rain;
  for (var k = 0; k < 2; k++) {
    let way = vec2f(f32(1 - k), f32(k)) * u / p.size;
    let a = picture(p.at + way * 1.1);
    let b = picture(p.at - way * 1.1);
    let first = light(a) > light(b);
    let beyond = picture(p.at + way * select(-past, past, first));
    edge += min(length(a - b), length(beyond - select(a, b, first)));
  }
  // In a darker shade of the same colour, not in black
  return mix(c, c * vec3f(0.22, 0.20, 0.34), smoothstep(0.22, 0.50, edge) * LINES);
}
`;
