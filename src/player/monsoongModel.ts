import {
  Bone,
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import {
  polygonize,
  sdEllipsoid,
  sdRoundCone,
  sdSphere,
  sdTorus,
  smin,
  type V3,
} from '../sdf/sdf'

/**
 * 몽숭이 🐵 — SDF 하나로 정의한 몸.
 * 부위끼리 smin으로 녹여 붙여서 목·어깨·골반·꼬리 뿌리에 이음새가 없어요.
 * 색(얼굴, 배, 귀 안쪽, 볼터치…)은 monsoongMaterial.ts 셰이더가 픽셀 단위로 칠해요.
 * 로컬 +Z가 얼굴(앞), 발바닥이 y = 0.
 */

// ── 모양 수치 (CPU 메쉬와 GPU 색칠이 같은 값을 써요) ──
export const SHAPE = {
  torso: { c: [0, 0.6, 0], r: [0.33, 0.38, 0.29] },
  head: { c: [0, 1.36, 0], r: [0.46, 0.44, 0.44] },
  muzzle: { c: [0, 1.23, 0.28], r: [0.24, 0.15, 0.18], k: 0.1 },
  ear: { c: [0.46, 1.36, 0], r: [0.09, 0.16, 0.15], k: 0.05 },
  arm: { a: [0.27, 0.86, 0], b: [0.4, 0.55, 0.05], ra: 0.09, rb: 0.1 },
  leg: { a: [0.15, 0.36, 0], b: [0.16, 0.1, 0.03], ra: 0.12, rb: 0.1 },
  foot: { c: [0.16, 0.07, 0.08], r: [0.11, 0.07, 0.15], k: 0.05 },
  hat: { a: [0, 1.72, -0.04], b: [0.1, 2.2, -0.24], ra: 0.33, rb: 0.05 },
  hatTrim: { c: [0, 1.7, -0.03], major: 0.34, minor: 0.075 },
  pompom: { c: [0.12, 2.25, -0.26], r: 0.09 },
  scarf: { c: [0, 0.98, 0], major: 0.25, minor: 0.075 },
  scarfFlap: { c: [0.13, 0.8, -0.27], r: [0.08, 0.17, 0.045] },
  blend: { neck: 0.14, arm: 0.09, leg: 0.1, tail: 0.06, cloth: 0.03, trim: 0.02 },
} as const

/** 꼬리: 뒤로 뻗었다가 위로 동그랗게 말린 곡선 */
const TAIL_SEGMENTS = 14
export const TAIL: { p: V3; r: number }[] = (() => {
  const curve = new CatmullRomCurve3(
    [
      [0, 0.42, -0.22],
      [0, 0.3, -0.42],
      [0, 0.36, -0.62],
      [0, 0.58, -0.72],
      [0, 0.8, -0.64],
      [0, 0.86, -0.48],
      [0, 0.77, -0.41],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
  )
  return curve.getPoints(TAIL_SEGMENTS - 1).map((v, i) => ({
    p: [v.x, v.y, v.z] as V3,
    r: 0.06 - (i / (TAIL_SEGMENTS - 1)) * 0.022,
  }))
})()

const mirror = (v: readonly number[], s: number): V3 => [v[0] * s, v[1], v[2]]

// ── 뼈대 ──
export const BONES = ['root', 'body', 'head', 'armL', 'armR', 'legL', 'legR', 'tail'] as const
export type BoneName = (typeof BONES)[number]

/** 바인드 자세에서 각 뼈의 월드 위치 (관절 위치) */
const JOINT: Record<BoneName, V3> = {
  root: [0, 0, 0],
  body: [0, 0.55, 0],
  head: [0, 0.95, 0],
  armL: [-0.27, 0.86, 0],
  armR: [0.27, 0.86, 0],
  legL: [-0.15, 0.38, 0],
  legR: [0.15, 0.38, 0],
  tail: [0, 0.42, -0.22],
}
const PARENT: Record<BoneName, BoneName | null> = {
  root: null,
  body: 'root',
  head: 'body',
  armL: 'body',
  armR: 'body',
  legL: 'root',
  legR: 'root',
  tail: 'body',
}

// ── 부위별 거리 ──
type Parts = {
  body: number
  head: number
  armL: number
  armR: number
  legL: number
  legR: number
  tail: number
  cloth: number
}

function parts(x: number, y: number, z: number): Parts {
  const S = SHAPE
  let head = sdEllipsoid(x, y, z, S.head.c, S.head.r)
  head = smin(head, sdEllipsoid(x, y, z, S.muzzle.c, S.muzzle.r), S.muzzle.k)
  head = smin(head, sdEllipsoid(x, y, z, mirror(S.ear.c, -1), S.ear.r), S.ear.k)
  head = smin(head, sdEllipsoid(x, y, z, S.ear.c, S.ear.r), S.ear.k)

  const arm = (s: number) =>
    sdRoundCone(x, y, z, mirror(S.arm.a, s), mirror(S.arm.b, s), S.arm.ra, S.arm.rb)
  const leg = (s: number) =>
    smin(
      sdRoundCone(x, y, z, mirror(S.leg.a, s), mirror(S.leg.b, s), S.leg.ra, S.leg.rb),
      sdEllipsoid(x, y, z, mirror(S.foot.c, s), S.foot.r),
      S.foot.k,
    )

  let tail = Infinity
  for (let i = 0; i < TAIL.length - 1; i++) {
    tail = Math.min(tail, sdRoundCone(x, y, z, TAIL[i].p, TAIL[i + 1].p, TAIL[i].r, TAIL[i + 1].r))
  }

  const hat = smin(
    sdRoundCone(x, y, z, S.hat.a, S.hat.b, S.hat.ra, S.hat.rb),
    Math.min(
      sdTorus(x, y, z, S.hatTrim.c, S.hatTrim.major, S.hatTrim.minor),
      sdSphere(x, y, z, S.pompom.c, S.pompom.r),
    ),
    S.blend.trim,
  )
  const scarf = Math.min(
    sdTorus(x, y, z, S.scarf.c, S.scarf.major, S.scarf.minor),
    sdEllipsoid(x, y, z, S.scarfFlap.c, S.scarfFlap.r),
  )

  return {
    body: sdEllipsoid(x, y, z, S.torso.c, S.torso.r),
    head: Math.min(head, hat),
    armL: arm(-1),
    armR: arm(1),
    legL: leg(-1),
    legR: leg(1),
    tail,
    cloth: scarf,
  }
}

export function monsoongSdf(x: number, y: number, z: number) {
  const p = parts(x, y, z)
  const B = SHAPE.blend
  let s = smin(p.body, p.head, B.neck)
  s = smin(s, p.armL, B.arm)
  s = smin(s, p.armR, B.arm)
  s = smin(s, p.legL, B.leg)
  s = smin(s, p.legR, B.leg)
  s = smin(s, p.tail, B.tail)
  s = smin(s, p.cloth, B.cloth)
  return s
}

// ── 스키닝 가중치 ──
const SKIN_SOFTNESS = 0.035

function boneAffinity(p: Parts) {
  return [
    Infinity, // root — 직접 붙는 정점 없음
    Math.min(p.body, p.cloth),
    p.head,
    p.armL,
    p.armR,
    p.legL,
    p.legR,
    p.tail,
  ]
}

// ── 메쉬 만들기 (한 번만) ──
let cached: BufferGeometry | null = null

export function getMonsoongGeometry() {
  if (cached) return cached
  const t0 = performance.now()
  const { positions, normals, indices } = polygonize(
    monsoongSdf,
    { min: [-0.62, -0.06, -0.82], max: [0.62, 2.4, 0.58] },
    0.02,
  )

  const count = positions.length / 3
  const skinIndex = new Uint16Array(count * 4)
  const skinWeight = new Float32Array(count * 4)
  const w = new Float64Array(BONES.length)
  const order = BONES.map((_, i) => i)

  for (let v = 0; v < count; v++) {
    // 가까운 부위일수록 크게 → 관절 근처는 여러 뼈를 부드럽게 섞어서 따라가요
    const aff = boneAffinity(parts(positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]))
    const dmin = Math.min(...aff)
    for (let b = 0; b < aff.length; b++)
      w[b] = aff[b] === Infinity ? 0 : Math.exp(-(aff[b] - dmin) / SKIN_SOFTNESS)
    order.sort((a, b) => w[b] - w[a])
    const sum = w[order[0]] + w[order[1]] + w[order[2]] + w[order[3]] || 1
    for (let i = 0; i < 4; i++) {
      skinIndex[v * 4 + i] = order[i]
      skinWeight[v * 4 + i] = w[order[i]] / sum
    }
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setAttribute('skinIndex', new Uint16BufferAttribute(skinIndex, 4))
  geo.setAttribute('skinWeight', new Float32BufferAttribute(skinWeight, 4))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  if (import.meta.env?.DEV) {
    console.info(`[monsoong] ${count} verts, ${indices.length / 3} tris, ${(performance.now() - t0).toFixed(0)}ms`)
  }
  cached = geo
  return geo
}

/** 뼈대 만들기 — 인스턴스마다 새로 (애니메이션이 독립적) */
export function createMonsoongBones() {
  const bones = {} as Record<BoneName, Bone>
  for (const name of BONES) {
    const bone = new Bone()
    bone.name = name
    bones[name] = bone
  }
  for (const name of BONES) {
    const parent = PARENT[name]
    const [x, y, z] = JOINT[name]
    if (parent) {
      const [px, py, pz] = JOINT[parent]
      bones[name].position.set(x - px, y - py, z - pz)
      bones[parent].add(bones[name])
    } else {
      bones[name].position.set(x, y, z)
    }
  }
  return { bones, list: BONES.map((n) => bones[n]) }
}

/** 표면 위 한 점 찾기 (눈 붙일 위치) — 앞쪽(+z)에서 안쪽으로 광선 진행 */
export function surfacePointFront(x: number, y: number) {
  let z = 1
  for (let i = 0; i < 80; i++) {
    const d = monsoongSdf(x, y, z)
    if (d < 0.0005) break
    z -= d
  }
  return new Vector3(x, y, z)
}

export function jointPosition(name: BoneName) {
  return new Vector3(...JOINT[name])
}
