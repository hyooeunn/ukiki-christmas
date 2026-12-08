import { Color, MeshToonMaterial } from 'three'
import { toonGradient } from '../world/toonStyle'
import { SHAPE, TAIL } from './monsoongModel'

/**
 * 몽숭이 전용 툰 재질.
 * 꼭짓점이 아니라 픽셀마다 "어느 부위인지"를 SDF로 계산해서 칠해요.
 * → 얼굴·배·모자 테두리 경계가 톱니 없이 매끈하고, 메쉬 해상도와 상관없이 선명해요.
 * 칠하는 기준은 뼈가 움직이기 전의 원래 위치(바인드 자세)라서 걸어도 무늬가 밀리지 않아요.
 */

const f = (n: number) => n.toFixed(4)
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(', ')})`
const mx = (v: readonly number[], s: number) => v3([v[0] * s, v[1], v[2]])
const col = (hex: string) => {
  const c = new Color(hex) // 자동으로 선형 색공간으로 변환돼요
  return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`
}

const S = SHAPE

const PAINT_GLSL = /* glsl */ `
varying vec3 vRest;

float sminK(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float sdSphere(vec3 p, vec3 c, float r) { return length(p - c) - r; }
float sdEllipsoid(vec3 p, vec3 c, vec3 r) {
  vec3 q = (p - c) / r;
  float k0 = length(q);
  float k1 = length(q / r);
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
float sdRoundCone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 ba = b - a, pa = p - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float sdTorus(vec3 p, vec3 c, float R, float r) {
  vec3 q = p - c;
  return length(vec2(length(q.xz) - R, q.y)) - r;
}
/** d < 0 이면 1, 경계는 1픽셀 정도로 부드럽게 (안티에일리어싱) */
float cover(float d) {
  float w = fwidth(d) * 0.8 + 1e-5;
  return 1.0 - smoothstep(-w, w, d);
}

const vec4 TAIL[${TAIL.length}] = vec4[${TAIL.length}](
  ${TAIL.map((t) => `vec4(${t.p.map(f).join(', ')}, ${f(t.r)})`).join(',\n  ')}
);

vec3 monsoongPaint(vec3 p) {
  // ── 부위 거리 ──
  float head = sdEllipsoid(p, ${v3(S.head.c)}, ${v3(S.head.r)});
  head = sminK(head, sdEllipsoid(p, ${v3(S.muzzle.c)}, ${v3(S.muzzle.r)}), ${f(S.muzzle.k)});
  head = sminK(head, sdEllipsoid(p, ${mx(S.ear.c, -1)}, ${v3(S.ear.r)}), ${f(S.ear.k)});
  head = sminK(head, sdEllipsoid(p, ${mx(S.ear.c, 1)}, ${v3(S.ear.r)}), ${f(S.ear.k)});
  float fur = min(head, sdEllipsoid(p, ${v3(S.torso.c)}, ${v3(S.torso.r)}));
  fur = min(fur, sdRoundCone(p, ${mx(S.arm.a, -1)}, ${mx(S.arm.b, -1)}, ${f(S.arm.ra)}, ${f(S.arm.rb)}));
  fur = min(fur, sdRoundCone(p, ${mx(S.arm.a, 1)}, ${mx(S.arm.b, 1)}, ${f(S.arm.ra)}, ${f(S.arm.rb)}));
  fur = min(fur, sdRoundCone(p, ${mx(S.leg.a, -1)}, ${mx(S.leg.b, -1)}, ${f(S.leg.ra)}, ${f(S.leg.rb)}));
  fur = min(fur, sdRoundCone(p, ${mx(S.leg.a, 1)}, ${mx(S.leg.b, 1)}, ${f(S.leg.ra)}, ${f(S.leg.rb)}));
  fur = min(fur, sdEllipsoid(p, ${mx(S.foot.c, -1)}, ${v3(S.foot.r)}));
  fur = min(fur, sdEllipsoid(p, ${mx(S.foot.c, 1)}, ${v3(S.foot.r)}));
  for (int i = 0; i < ${TAIL.length - 1}; i++) {
    fur = min(fur, sdRoundCone(p, TAIL[i].xyz, TAIL[i + 1].xyz, TAIL[i].w, TAIL[i + 1].w));
  }
  float red = sdRoundCone(p, ${v3(S.hat.a)}, ${v3(S.hat.b)}, ${f(S.hat.ra)}, ${f(S.hat.rb)});
  float white = min(
    sdTorus(p, ${v3(S.hatTrim.c)}, ${f(S.hatTrim.major)}, ${f(S.hatTrim.minor)}),
    sdSphere(p, ${v3(S.pompom.c)}, ${f(S.pompom.r)})
  );
  float scarf = min(
    sdTorus(p, ${v3(S.scarf.c)}, ${f(S.scarf.major)}, ${f(S.scarf.minor)}),
    sdEllipsoid(p, ${v3(S.scarfFlap.c)}, ${v3(S.scarfFlap.r)})
  );

  // ── 털 무늬 ──
  vec3 c = ${col('#8a5a3b')};
  vec3 FACE = ${col('#f3d3b1')};

  // 하트 모양 얼굴 (눈 쪽 두 덩이 + 주둥이)
  float face = min(
    sminK(
      sdEllipsoid(p, vec3(-0.13, 1.42, 0.30), vec3(0.15, 0.17, 0.20)),
      sdEllipsoid(p, vec3( 0.13, 1.42, 0.30), vec3(0.15, 0.17, 0.20)),
      0.05
    ),
    sdEllipsoid(p, vec3(0.0, 1.23, 0.28), vec3(0.27, 0.18, 0.21))
  );
  c = mix(c, FACE, cover(face));
  // 배
  c = mix(c, FACE, cover(sdEllipsoid(p, vec3(0.0, 0.58, 0.20), vec3(0.23, 0.27, 0.20))));
  // 귀 안쪽
  float earIn = min(
    sdEllipsoid(p, vec3(-0.49, 1.36, 0.08), vec3(0.07, 0.11, 0.10)),
    sdEllipsoid(p, vec3( 0.49, 1.36, 0.08), vec3(0.07, 0.11, 0.10))
  );
  c = mix(c, ${col('#e8b49a')}, cover(earIn));
  // 손바닥, 발바닥
  float paws = min(
    sdSphere(p, vec3(-0.41, 0.53, 0.06), 0.09),
    sdSphere(p, vec3( 0.41, 0.53, 0.06), 0.09)
  );
  paws = min(paws, p.y - 0.045);
  c = mix(c, FACE, cover(paws));
  // 볼터치
  float blush = min(length(p - vec3(-0.25, 1.27, 0.33)), length(p - vec3(0.25, 1.27, 0.33)));
  c = mix(c, ${col('#ff9c9c')}, (1.0 - smoothstep(0.03, 0.085, blush)) * 0.85);
  // 코
  c = mix(c, ${col('#5a3322')}, cover(sdEllipsoid(p, vec3(0.0, 1.30, 0.45), vec3(0.045, 0.028, 0.04))));
  // 입 (살짝 웃는 호)
  float mouthArc = abs(length(p.xy - vec2(0.0, 1.245)) - 0.05) - 0.007;
  mouthArc = max(mouthArc, p.y - 1.225);
  mouthArc = max(mouthArc, 0.3 - p.z);
  c = mix(c, ${col('#5a3322')}, cover(mouthArc));

  // ── 옷: 가장 가까운 부위로 색 결정 ──
  c = mix(c, ${col('#e0393e')}, cover(red - min(fur, min(white, scarf))));
  c = mix(c, ${col('#fbf7f2')}, cover(white - min(fur, min(red, scarf))));
  c = mix(c, ${col('#2f8f5b')}, cover(scarf - min(fur, min(red, white))));
  return c;
}
`

export function createMonsoongMaterial() {
  const material = new MeshToonMaterial({ gradientMap: toonGradient })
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
  }
  material.customProgramCacheKey = () => 'monsoong-paint-v1'
  return material
}
