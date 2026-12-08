import { Color, MeshPhysicalMaterial } from 'three'
import { SHAPE } from './monsoongModel'

/**
 * 몽숭이 전용 "봉제 인형" 재질.
 * - 픽셀마다 부위를 계산해서 얼굴·귀 안쪽·배·눈썹·입을 칠해요 (경계가 매끈해요)
 * - sheen(천 광택) + 촘촘한 노이즈로 보송보송한 털 느낌을 내요
 * 칠하는 기준은 뼈가 움직이기 전의 원래 위치라서 걸어도 무늬가 밀리지 않아요.
 */

const f = (n: number) => n.toFixed(4)
const col = (hex: string) => {
  const c = new Color(hex) // 선형 색공간으로 변환돼요
  return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`
}

export const MONSOONG_COLORS = {
  fur: '#9a6845',
  furDeep: '#7d5233',
  face: '#f4d2b3',
  line: '#4a2c1d',
}

const E = SHAPE.ear

const PAINT_GLSL = /* glsl */ `
varying vec3 vRest;

float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}
float smin2(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
/** d < 0 이면 1, 경계는 1픽셀 정도로 부드럽게 (안티에일리어싱) */
float cover(float d) {
  float w = fwidth(d) * 0.8 + 1e-5;
  return 1.0 - smoothstep(-w, w, d);
}
/** 귀 로컬 좌표 (귀 원판 기준, z가 귀 앞면 방향) */
vec3 earLocal(vec3 p, float s) {
  vec3 d = p - vec3(${f(E.c[0])} * s, ${f(E.c[1])}, ${f(E.c[2])});
  float a = -${f(E.yaw)} * s;
  return vec3(cos(a) * d.x + sin(a) * d.z, d.y, -sin(a) * d.x + cos(a) * d.z);
}

vec3 monsoongPaint(vec3 p) {
  vec3 FUR = ${col(MONSOONG_COLORS.fur)};
  vec3 FACE = ${col(MONSOONG_COLORS.face)};
  vec3 LINE = ${col(MONSOONG_COLORS.line)};
  vec3 c = FUR;

  // 얼굴: 위가 두 갈래(눈 쪽 두 덩이) + 넓은 아래턱
  float lobes = smin2(
    length(p.xy - vec2(-0.2, 1.06)) - 0.25,
    length(p.xy - vec2( 0.2, 1.06)) - 0.25,
    0.05
  );
  vec2 jq = (p.xy - vec2(0.0, 0.92)) / vec2(0.44, 0.2);
  float jaw = (length(jq) - 1.0) * 0.2;
  float face = max(smin2(lobes, jaw, 0.08), 0.12 - p.z);
  c = mix(c, FACE, cover(face));

  // 귀 안쪽 (오목한 원판)
  vec3 eL = earLocal(p, -1.0);
  vec3 eR = earLocal(p, 1.0);
  float earIn = min(
    max(length(eL.xy) - ${f(SHAPE.earCup.r[0] * 0.98)}, -eL.z),
    max(length(eR.xy) - ${f(SHAPE.earCup.r[0] * 0.98)}, -eR.z)
  );
  c = mix(c, FACE, cover(earIn));

  // 배
  vec2 bq = (p.xy - vec2(0.0, 0.36)) / vec2(0.16, 0.18);
  c = mix(c, FACE, cover(max((length(bq) - 1.0) * 0.16, 0.1 - p.z)));

  // 눈썹 (짧은 호)
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec2 cc = vec2(0.17 * s, 0.985);
    float arc = abs(length(p.xy - cc) - 0.09) - 0.011;
    arc = max(arc, abs(p.x - cc.x) - 0.045);
    arc = max(arc, cc.y + 0.06 - p.y);
    arc = max(arc, 0.2 - p.z);
    c = mix(c, LINE, cover(arc));
  }

  // 입 (작게 웃는 호)
  float mouth = abs(length(p.xy - vec2(0.0, 0.915)) - 0.032) - 0.0075;
  mouth = max(mouth, p.y - 0.905);
  mouth = max(mouth, 0.2 - p.z);
  c = mix(c, LINE, cover(mouth));

  // 털 결: 큰 얼룩 + 촘촘한 보송함
  float big = noise3(p * 7.0);
  float fine = noise3(p * 90.0);
  c *= 0.95 + big * 0.07 + (fine - 0.5) * 0.05;
  return c;
}
`

export function createMonsoongMaterial() {
  const material = new MeshPhysicalMaterial({
    roughness: 0.95,
    sheen: 1,
    sheenRoughness: 0.6,
    sheenColor: new Color('#ffe9d6'),
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PAINT_GLSL}`)
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        'vec4 diffuseColor = vec4( monsoongPaint( vRest ), opacity );',
      )
      // 털끝이 제각각 빛을 받는 느낌: 법선을 아주 촘촘하게 흔들기
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 q = vRest * 70.0;
          vec3 jitter = vec3(noise3(q), noise3(q + 17.3), noise3(q + 41.7)) - 0.5;
          normal = normalize(normal + jitter * 0.16);
        }`,
      )
  }
  material.customProgramCacheKey = () => 'monsoong-plush-v1'
  return material
}
