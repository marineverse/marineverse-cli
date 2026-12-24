// Copied from marineverse-frontend/src/globe3d/mods/examples/mangasea.mjs by scripts/copy-mods.mjs. Change it there.
export default `MarineVerse mod 1: Manga sea

=== shader.glsl
// Manga: ink and screentone. Outlines, dots for the shades, black for the deep ones, and speed lines when it blows
const float DOTS = 6.0; // slider 3.0 to 14.0: Dot size
const float INK = 0.17; // slider 0.0 to 0.45: Black ink
const float LINES = 1.0; // slider 0.0 to 2.5: Outlines
const float SPEED = 1.0; // slider 0.0 to 2.0: Speed lines
float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

vec3 screen(Screen p, Now n) {
  float u = p.size.y / 900.0;           // one step on paper, the same on every screen
  vec2 d = 1.4 * u / p.size;
  // The picture around this pixel: how fast it changes is where a line is drawn
  float a = light(picture(p.at + d * vec2(-1.0, -1.0)));
  float b = light(picture(p.at + d * vec2(0.0, -1.0)));
  float c = light(picture(p.at + d * vec2(1.0, -1.0)));
  float e = light(picture(p.at + d * vec2(-1.0, 0.0)));
  float f = light(picture(p.at + d * vec2(1.0, 0.0)));
  float g = light(picture(p.at + d * vec2(-1.0, 1.0)));
  float h = light(picture(p.at + d * vec2(0.0, 1.0)));
  float i = light(picture(p.at + d * vec2(1.0, 1.0)));
  float edge = length(vec2(c + 2.0 * f + i - a - 2.0 * e - g, g + 2.0 * h + i - a - 2.0 * b - c));
  float wide = 0.0;
  for (int k = 0; k < 8; k++) {
    float turn = float(k) * 0.7854;
    wide += light(picture(p.at + vec2(cos(turn), sin(turn)) * 7.0 * u / p.size)) / 8.0;
  }
  float tone = (a + b + c + e + f + g + h + i) / 8.0;
  tone += (tone - wide) * 2.2;          // more contrast than the eye sees
  tone = pow(clamp(tone, 0.0, 1.0), mix(0.42, 0.85, n.daylight));
  vec2 at = p.at * p.size / u;
  vec2 turned = vec2(at.x + at.y, at.x - at.y) * 0.7071;
  float off = length(fract(turned / DOTS) - 0.5);
  float size = sqrt(clamp((0.78 - tone) * 0.62, 0.0, 0.5));
  float paper = tone > 0.76 ? 1.0 : smoothstep(size - 0.10, size + 0.10, off);
  paper *= smoothstep(INK, INK + 0.04, tone);
  paper *= 1.0 - smoothstep(0.30, 0.55, edge * LINES);
  // Speed lines from the rim
  vec2 away = (p.at - 0.5) * vec2(p.size.x / p.size.y, 1.0);
  float ray = noise(vec2(atan(away.y, away.x) * 46.0, floor(n.time * 5.0) * 7.0));
  float reach = 1.02 - smoothstep(16.0, 30.0, n.wind) * 0.35 - (SPEED - 1.0) * 0.45;
  paper *= 1.0 - smoothstep(0.70, 0.76, ray) * smoothstep(reach, reach + 0.25, length(away) + ray * 0.12);
  return mix(vec3(0.05, 0.05, 0.07), vec3(0.985, 0.98, 0.96), paper);
}

// == boats
vec3 screen(Screen p, Now n) { return p.color; }

=== shader.wgsl
// Manga: ink and screentone. Outlines, dots for the shades, black for the deep ones, and speed lines when it blows
const DOTS = 6.0; // slider 3.0 to 14.0: Dot size
const INK = 0.17; // slider 0.0 to 0.45: Black ink
const LINES = 1.0; // slider 0.0 to 2.5: Outlines
const SPEED = 1.0; // slider 0.0 to 2.0: Speed lines
fn light(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }

fn screen(p: Screen, n: Now) -> vec3f {
  let u = p.size.y / 900.0;           // one step on paper, the same on every screen
  let d = 1.4 * u / p.size;
  // The picture around this pixel: how fast it changes is where a line is drawn
  let a = light(picture(p.at + d * vec2f(-1.0, -1.0)));
  let b = light(picture(p.at + d * vec2f(0.0, -1.0)));
  let c = light(picture(p.at + d * vec2f(1.0, -1.0)));
  let e = light(picture(p.at + d * vec2f(-1.0, 0.0)));
  let f = light(picture(p.at + d * vec2f(1.0, 0.0)));
  let g = light(picture(p.at + d * vec2f(-1.0, 1.0)));
  let h = light(picture(p.at + d * vec2f(0.0, 1.0)));
  let i = light(picture(p.at + d * vec2f(1.0, 1.0)));
  let edge = length(vec2f(c + 2.0 * f + i - a - 2.0 * e - g, g + 2.0 * h + i - a - 2.0 * b - c));
  var wide = 0.0;
  for (var k = 0; k < 8; k++) {
    let turn = f32(k) * 0.7854;
    wide += light(picture(p.at + vec2f(cos(turn), sin(turn)) * 7.0 * u / p.size)) / 8.0;
  }
  var tone = (a + b + c + e + f + g + h + i) / 8.0;
  tone += (tone - wide) * 2.2;          // more contrast than the eye sees
  tone = pow(clamp(tone, 0.0, 1.0), mix(0.42, 0.85, n.daylight));
  let at = p.at * p.size / u;
  let turned = vec2f(at.x + at.y, at.x - at.y) * 0.7071;
  let off = length(fract(turned / DOTS) - 0.5);
  let size = sqrt(clamp((0.78 - tone) * 0.62, 0.0, 0.5));
  var paper = select(smoothstep(size - 0.10, size + 0.10, off), 1.0, tone > 0.76);
  paper *= smoothstep(INK, INK + 0.04, tone);
  paper *= 1.0 - smoothstep(0.30, 0.55, edge * LINES);
  // Speed lines from the rim
  let away = (p.at - 0.5) * vec2f(p.size.x / p.size.y, 1.0);
  let ray = noise(vec2f(atan2(away.y, away.x) * 46.0, floor(n.time * 5.0) * 7.0));
  let reach = 1.02 - smoothstep(16.0, 30.0, n.wind) * 0.35 - (SPEED - 1.0) * 0.45;
  paper *= 1.0 - smoothstep(0.70, 0.76, ray) * smoothstep(reach, reach + 0.25, length(away) + ray * 0.12);
  return mix(vec3f(0.05, 0.05, 0.07), vec3f(0.985, 0.98, 0.96), paper);
}

// == boats
fn screen(p: Screen, n: Now) -> vec3f { return p.color; }
`;
