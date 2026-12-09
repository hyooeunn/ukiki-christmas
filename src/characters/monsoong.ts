import { CatmullRomCurve3, Vector3 } from 'three'
import { sdEllipsoid, sdRoundCone, smin, type V3 } from '../sdf/sdf'
import {
  chibiBones,
  chibiParts,
  DEFAULT_BODY,
  glslColor,
  glslNum as n,
  joinChibi,
  smax,
  type ChibiBody,
  type CharacterSpec,
} from './chibi'

/** 🐵 몽숭이 — 찐빵 머리, 오목한 원판 귀, 정수리 머리카락, 옆으로 말린 꼬리 */

const BODY: ChibiBody = { ...DEFAULT_BODY, head: { c: [0, 1.0, 0], r: [0.62, 0.52, 0.5] } }

const EAR = { c: [0.74, 0.94, -0.04] as V3, r: [0.27, 0.27, 0.12] as V3, yaw: 0.45 }
const EAR_CUP = { c: [0, 0, 0.12] as V3, r: [0.19, 0.19, 0.065] as V3 }

const TAIL: { p: V3; r: number }[] = (() => {
  const curve = new CatmullRomCurve3(
    [
      [0, 0.24, -0.2],
      [-0.1, 0.2, -0.32],
      [-0.3, 0.2, -0.36],
      [-0.5, 0.3, -0.32],
      [-0.6, 0.46, -0.24],
      [-0.57, 0.58, -0.16],
      [-0.48, 0.57, -0.12],
      [-0.46, 0.5, -0.13],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  )
  return curve.getPoints(15).map((v, i) => ({ p: [v.x, v.y, v.z] as V3, r: 0.052 - (i / 15) * 0.016 }))
})()

function sdEar(x: number, y: number, z: number, s: number) {
  const a = -EAR.yaw * s
  const dx = x - EAR.c[0] * s
  const dz = z - EAR.c[2]
  const lx = Math.cos(a) * dx + Math.sin(a) * dz
  const lz = -Math.sin(a) * dx + Math.cos(a) * dz
  const ly = y - EAR.c[1]
  const disc = sdEllipsoid(lx, ly, lz, [0, 0, 0], EAR.r)
  return smax(disc, -sdEllipsoid(lx, ly, lz, EAR_CUP.c, EAR_CUP.r), 0.03)
}

function parts(x: number, y: number, z: number) {
  const p: Record<string, number> = chibiParts(x, y, z, BODY)
  let head = smin(p.head, sdEllipsoid(x, y, z, [0, 0.86, 0.16], [0.5, 0.34, 0.36]), 0.12) // 볼
  head = smin(head, sdRoundCone(x, y, z, [0, 1.46, 0.03], [0.035, 1.58, 0], 0.075, 0.03), 0.06) // 머리카락
  head = Math.min(head, sdRoundCone(x, y, z, [0.035, 1.58, 0], [0, 1.63, -0.02], 0.03, 0.016))
  p.head = head
  p.earL = sdEar(x, y, z, -1)
  p.earR = sdEar(x, y, z, 1)
  let tail = Infinity
  for (let i = 0; i < TAIL.length - 1; i++)
    tail = Math.min(tail, sdRoundCone(x, y, z, TAIL[i].p, TAIL[i + 1].p, TAIL[i].r, TAIL[i + 1].r))
  p.tail = tail
  return p
}

function sdf(x: number, y: number, z: number) {
  const p = parts(x, y, z)
  const head = smin(smin(p.head, p.earL, 0.06), p.earR, 0.06)
  return smin(joinChibi({ ...p, head }), p.tail, 0.05)
}

export const monsoongSpec: CharacterSpec = {
  id: 'monsoong',
  bones: chibiBones(BODY, [
    { name: 'earL', joint: [-0.56, 0.94, -0.02], parent: 'head' },
    { name: 'earR', joint: [0.56, 0.94, -0.02], parent: 'head' },
    { name: 'tail', joint: [0, 0.24, -0.2], parent: 'body' },
  ]),
  sdf,
  parts,
  bounds: { min: [-1.04, -0.05, -0.52], max: [1.04, 1.7, 0.66] },
  eyes: { x: 0.165, y: 0.85, w: 0.066, h: 0.07, color: '#3a2215', shine: 0.46 },
  sheen: '#ffe9d6',
  paint: /* glsl */ `
  vec3 FUR = ${glslColor('#9a6845')};
  vec3 FACE = ${glslColor('#f4d2b3')};
  vec3 LINE = ${glslColor('#4a2c1d')};
  vec3 c = FUR;
  c = mix(c, FACE, cover(faceHeart(p, 0.2, 0.94, 0.25, 0.8, vec2(0.44, 0.2), 0.12)));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec3 e = rotY(p - vec3(${n(EAR.c[0])} * s, ${n(EAR.c[1])}, ${n(EAR.c[2])}), -${n(EAR.yaw)} * s);
    c = mix(c, FACE, cover(max(length(e.xy) - ${n(EAR_CUP.r[0] * 0.98)}, -e.z)));
    c = mix(c, LINE, cover(brow(p, 0.17 * s, 0.945)));
  }
  c = mix(c, FACE, cover(ellipse2(p, vec2(0.0, 0.3), vec2(0.17, 0.15), 0.1)));
  c = mix(c, LINE, cover(smile(p, 0.795, 0.032)));
  return c;`,
}
