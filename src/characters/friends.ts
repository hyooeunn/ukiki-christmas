import { sdEllipsoid, sdSphere, smin, type V3 } from '../sdf/sdf'
import {
  chibiBones,
  chibiParts,
  DEFAULT_BODY,
  glslColor as col,
  glslNum as n,
  glslVec3 as v3,
  joinChibi,
  mirror,
  sdEllipsoidRotZ,
  smax,
  type CharacterSpec,
  type ChibiBody,
} from './chibi'

/**
 * 친구들 🐰🐻🐥🐧 — 몽숭이와 같은 2등신 몸체에 종마다 다른 부분만 녹여 붙여요.
 */

// ─────────────────────────────── 🐰 모모 (토끼)
const RABBIT: ChibiBody = { ...DEFAULT_BODY, head: { c: [0, 1.0, 0], r: [0.56, 0.5, 0.48] } }
const R_EAR = { c: [0.2, 1.72, -0.04] as V3, r: [0.15, 0.36, 0.08] as V3, tilt: 0.18 }
const R_CUP = { c: [0, -0.02, 0.07] as V3, r: [0.085, 0.26, 0.04] as V3 }
const R_TAIL = { c: [0, 0.24, -0.25] as V3, r: 0.1 }

function rabbitEar(x: number, y: number, z: number, s: number) {
  const a = -R_EAR.tilt * s
  const c = mirror(R_EAR.c, s)
  const dx = x - c[0]
  const dy = y - c[1]
  const lx = Math.cos(a) * dx + Math.sin(a) * dy
  const ly = -Math.sin(a) * dx + Math.cos(a) * dy
  const lz = z - c[2]
  return smax(
    sdEllipsoid(lx, ly, lz, [0, 0, 0], R_EAR.r),
    -sdEllipsoid(lx, ly, lz, R_CUP.c, R_CUP.r),
    0.025,
  )
}

function rabbitParts(x: number, y: number, z: number) {
  const p: Record<string, number> = chibiParts(x, y, z, RABBIT)
  p.head = smin(p.head, sdEllipsoid(x, y, z, [0, 0.88, 0.14], [0.44, 0.3, 0.34]), 0.1)
  p.earL = rabbitEar(x, y, z, -1)
  p.earR = rabbitEar(x, y, z, 1)
  p.tail = sdSphere(x, y, z, R_TAIL.c, R_TAIL.r)
  return p
}

export const momoSpec: CharacterSpec = {
  id: 'momo',
  bones: chibiBones(RABBIT, [
    { name: 'earL', joint: [-0.17, 1.4, -0.03], parent: 'head' },
    { name: 'earR', joint: [0.17, 1.4, -0.03], parent: 'head' },
    { name: 'tail', joint: [0, 0.24, -0.2], parent: 'body' },
  ]),
  parts: rabbitParts,
  sdf: (x, y, z) => {
    const p = rabbitParts(x, y, z)
    const head = smin(smin(p.head, p.earL, 0.08), p.earR, 0.08)
    return smin(joinChibi({ ...p, head }), p.tail, 0.04)
  },
  bounds: { min: [-0.68, -0.05, -0.4], max: [0.68, 2.14, 0.62] },
  eyes: { x: 0.16, y: 0.84, w: 0.054, h: 0.076, color: '#2b1a14', shine: 0.44 },
  sheen: '#fff2e4',
  paint: /* glsl */ `
  vec3 FUR = ${col('#d8bea3')};
  vec3 FACE = ${col('#f7e5d2')};
  vec3 PINK = ${col('#eda6a0')};
  vec3 LINE = ${col('#6b4a3a')};
  vec3 c = FUR;
  c = mix(c, FACE, cover(faceHeart(p, 0.18, 0.95, 0.24, 0.8, vec2(0.4, 0.19), 0.12)));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec3 e = rotZ(p - vec3(${n(R_EAR.c[0])} * s, ${n(R_EAR.c[1])}, ${n(R_EAR.c[2])}), -${n(R_EAR.tilt)} * s);
    float inner = max((length((e.xy - vec2(0.0, -0.02)) / vec2(0.088, 0.27)) - 1.0) * 0.088, -e.z);
    c = mix(c, PINK, cover(inner));
    c = mix(c, LINE, cover(brow(p, 0.17 * s, 0.95)));
  }
  c = mix(c, FACE, cover(ellipse2(p, vec2(0.0, 0.3), vec2(0.17, 0.15), 0.1)));
  c = mix(c, FACE, cover(sdE(p, ${v3(R_TAIL.c)}, vec3(${n(R_TAIL.r + 0.01)}))));
  c = mix(c, LINE, cover(smile(p, 0.775, 0.028)));
  return c;`,
}

// ─────────────────────────────── 🐻 곰이 (곰)
const BEAR: ChibiBody = { ...DEFAULT_BODY, head: { c: [0, 1.0, 0], r: [0.6, 0.52, 0.5] } }
const B_EAR = { c: [0.42, 1.4, -0.05] as V3, r: [0.18, 0.18, 0.11] as V3, yaw: 0.3 }
const B_CUP = { c: [0, 0, 0.09] as V3, r: [0.11, 0.11, 0.05] as V3 }
const B_MUZZLE = { c: [0, 0.82, 0.38] as V3, r: [0.2, 0.15, 0.14] as V3 }
const B_NOSE = { c: [0, 0.88, 0.52] as V3, r: [0.06, 0.042, 0.04] as V3 }
const B_TAIL = { c: [0, 0.26, -0.25] as V3, r: 0.07 }

function bearEar(x: number, y: number, z: number, s: number) {
  const c = mirror(B_EAR.c, s)
  const a = -B_EAR.yaw * s
  const dx = x - c[0]
  const dz = z - c[2]
  const lx = Math.cos(a) * dx + Math.sin(a) * dz
  const lz = -Math.sin(a) * dx + Math.cos(a) * dz
  const ly = y - c[1]
  return smax(sdEllipsoid(lx, ly, lz, [0, 0, 0], B_EAR.r), -sdEllipsoid(lx, ly, lz, B_CUP.c, B_CUP.r), 0.025)
}

function bearParts(x: number, y: number, z: number) {
  const p: Record<string, number> = chibiParts(x, y, z, BEAR)
  let head = smin(p.head, sdEllipsoid(x, y, z, B_MUZZLE.c, B_MUZZLE.r), 0.06)
  head = smin(head, sdEllipsoid(x, y, z, B_NOSE.c, B_NOSE.r), 0.02)
  p.head = head
  p.earL = bearEar(x, y, z, -1)
  p.earR = bearEar(x, y, z, 1)
  p.tail = sdSphere(x, y, z, B_TAIL.c, B_TAIL.r)
  return p
}

export const gomiSpec: CharacterSpec = {
  id: 'gomi',
  bones: chibiBones(BEAR, [
    { name: 'earL', joint: [-0.36, 1.32, -0.04], parent: 'head' },
    { name: 'earR', joint: [0.36, 1.32, -0.04], parent: 'head' },
    { name: 'tail', joint: [0, 0.26, -0.2], parent: 'body' },
  ]),
  parts: bearParts,
  sdf: (x, y, z) => {
    const p = bearParts(x, y, z)
    const head = smin(smin(p.head, p.earL, 0.06), p.earR, 0.06)
    return smin(joinChibi({ ...p, head }), p.tail, 0.04)
  },
  bounds: { min: [-0.68, -0.05, -0.38], max: [0.68, 1.66, 0.64] },
  eyes: { x: 0.21, y: 0.91, w: 0.046, h: 0.048, color: '#1f1410', shine: 0.42 },
  sheen: '#ffe6d0',
  paint: /* glsl */ `
  vec3 FUR = ${col('#9c6a46')};
  vec3 CREAM = ${col('#f0cfac')};
  vec3 NOSE = ${col('#3a2419')};
  vec3 LINE = ${col('#4a2c1d')};
  vec3 c = FUR;
  c = mix(c, CREAM, cover(max(sdE(p, ${v3(B_MUZZLE.c)}, ${v3(B_MUZZLE.r.map((r) => r * 1.06))}), 0.3 - p.z)));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec3 e = rotY(p - vec3(${n(B_EAR.c[0])} * s, ${n(B_EAR.c[1])}, ${n(B_EAR.c[2])}), -${n(B_EAR.yaw)} * s);
    c = mix(c, CREAM, cover(max(length(e.xy) - 0.105, -e.z)));
    c = mix(c, LINE, cover(brow(p, 0.21 * s, 1.03)));
  }
  c = mix(c, CREAM, cover(ellipse2(p, vec2(0.0, 0.3), vec2(0.17, 0.15), 0.1)));
  c = mix(c, NOSE, cover(sdE(p, ${v3(B_NOSE.c)}, ${v3(B_NOSE.r.map((r) => r * 1.12))})));
  c = mix(c, LINE, cover(smile(p, 0.815, 0.028)));
  return c;`,
}

// ─────────────────────────────── 🐥 삐약이 (병아리)
const CHICK: ChibiBody = {
  ...DEFAULT_BODY,
  head: { c: [0, 1.0, 0], r: [0.6, 0.55, 0.52] },
  leg: { a: [0.12, 0.15, 0], b: [0.13, 0.08, 0.02], ra: 0.08, rb: 0.07 },
  foot: { c: [0.13, 0.045, 0.07], r: [0.095, 0.045, 0.12], k: 0.04 },
}
const C_BEAK = { c: [0, 0.85, 0.5] as V3, r: [0.085, 0.055, 0.09] as V3 }

function chickParts(x: number, y: number, z: number) {
  const p: Record<string, number> = chibiParts(x, y, z, CHICK)
  let head = smin(p.head, sdEllipsoidRotZ(x, y, z, [-0.05, 1.6, 0.02], [0.07, 0.12, 0.06], 0.35), 0.05)
  head = smin(head, sdEllipsoidRotZ(x, y, z, [0.08, 1.57, 0.01], [0.05, 0.085, 0.05], -0.45), 0.05)
  head = smin(head, sdEllipsoid(x, y, z, C_BEAK.c, C_BEAK.r), 0.015)
  p.head = head
  // 팔 대신 날개
  p.armL = sdEllipsoidRotZ(x, y, z, [-0.37, 0.4, 0], [0.17, 0.08, 0.12], -0.45)
  p.armR = sdEllipsoidRotZ(x, y, z, [0.37, 0.4, 0], [0.17, 0.08, 0.12], 0.45)
  return p
}

export const ppiyakSpec: CharacterSpec = {
  id: 'ppiyak',
  bones: chibiBones(CHICK).map((b) =>
    b.name === 'armL' ? { ...b, joint: [-0.26, 0.42, 0] } : b.name === 'armR' ? { ...b, joint: [0.26, 0.42, 0] } : b,
  ),
  parts: chickParts,
  sdf: (x, y, z) => joinChibi(chickParts(x, y, z), { neck: 0.07, arm: 0.05, leg: 0.05 }),
  bounds: { min: [-0.68, -0.05, -0.38], max: [0.68, 1.74, 0.64] },
  eyes: { x: 0.2, y: 0.9, w: 0.074, h: 0.074, color: '#141010', shine: 0.46 },
  sheen: '#fff6d8',
  paint: /* glsl */ `
  vec3 FUR = ${col('#f5d07a')};
  vec3 BELLY = ${col('#fbe8b8')};
  vec3 BEAK = ${col('#f39a4d')};
  vec3 BEAK_LO = ${col('#e2714a')};
  vec3 LINE = ${col('#a86f34')};
  vec3 c = FUR;
  c = mix(c, BELLY, cover(ellipse2(p, vec2(0.0, 0.3), vec2(0.18, 0.15), 0.1)));
  c = mix(c, BEAK, cover(p.y - 0.11));
  float beak = max(sdE(p, ${v3(C_BEAK.c)}, ${v3(C_BEAK.r.map((r) => r * 1.12))}), 0.4 - p.z);
  c = mix(c, mix(BEAK_LO, BEAK, smoothstep(0.835, 0.85, p.y)), cover(beak));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    c = mix(c, LINE, cover(brow(p, 0.19 * s, 0.99)));
  }
  return c;`,
}

// ─────────────────────────────── 🐧 펭 (펭귄)
const PENGUIN: ChibiBody = {
  ...DEFAULT_BODY,
  head: { c: [0, 1.0, 0], r: [0.6, 0.56, 0.52] },
  leg: { a: [0.12, 0.15, 0], b: [0.13, 0.08, 0.02], ra: 0.08, rb: 0.07 },
  foot: { c: [0.14, 0.045, 0.07], r: [0.11, 0.045, 0.13], k: 0.04 },
}
const P_BEAK = { c: [0, 0.86, 0.5] as V3, r: [0.08, 0.05, 0.09] as V3 }

function penguinParts(x: number, y: number, z: number) {
  const p: Record<string, number> = chibiParts(x, y, z, PENGUIN)
  p.head = smin(p.head, sdEllipsoid(x, y, z, P_BEAK.c, P_BEAK.r), 0.015)
  // 팔 대신 지느러미
  p.armL = sdEllipsoidRotZ(x, y, z, [-0.35, 0.36, 0], [0.18, 0.075, 0.1], 0.5)
  p.armR = sdEllipsoidRotZ(x, y, z, [0.35, 0.36, 0], [0.18, 0.075, 0.1], -0.5)
  return p
}

export const pengSpec: CharacterSpec = {
  id: 'peng',
  bones: chibiBones(PENGUIN).map((b) =>
    b.name === 'armL' ? { ...b, joint: [-0.25, 0.44, 0] } : b.name === 'armR' ? { ...b, joint: [0.25, 0.44, 0] } : b,
  ),
  parts: penguinParts,
  sdf: (x, y, z) => joinChibi(penguinParts(x, y, z), { neck: 0.07, arm: 0.05, leg: 0.05 }),
  bounds: { min: [-0.68, -0.05, -0.38], max: [0.68, 1.64, 0.64] },
  eyes: { x: 0.2, y: 0.87, w: 0.074, h: 0.05, color: '#1d1a22', tilt: 0.18, shine: 0.42 },
  sheen: '#c9c9d4',
  paint: /* glsl */ `
  vec3 DARK = ${col('#4d4d55')};
  vec3 WHITE = ${col('#f6f0e6')};
  vec3 ORANGE = ${col('#f0903c')};
  vec3 c = DARK;
  c = mix(c, WHITE, cover(faceHeart(p, 0.2, 0.96, 0.27, 0.8, vec2(0.46, 0.22), 0.1)));
  c = mix(c, WHITE, cover(ellipse2(p, vec2(0.0, 0.32), vec2(0.2, 0.2), 0.08)));
  c = mix(c, ORANGE, cover(p.y - 0.11));
  c = mix(c, ORANGE, cover(max(sdE(p, ${v3(P_BEAK.c)}, ${v3(P_BEAK.r.map((r) => r * 1.12))}), 0.4 - p.z)));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    c = mix(c, DARK, cover(brow(p, 0.2 * s, 1.0)));
  }
  return c;`,
}

export const FRIENDS = { momo: momoSpec, gomi: gomiSpec, ppiyak: ppiyakSpec, peng: pengSpec }

