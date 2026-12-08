import {
  Bone,
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { polygonize, sdEllipsoid, sdRoundCone, smin, type V3 } from '../sdf/sdf'

/**
 * 몽숭이 🐵 — 2등신 인형 원숭이. SDF 하나로 정의한 몸.
 * 머리·몸·팔다리·귀·꼬리를 smin으로 녹여 붙여서 이음새가 없어요.
 * 색(얼굴, 귀 안쪽, 배, 눈썹, 입)과 털 질감은 monsoongMaterial.ts 셰이더가 칠해요.
 * 로컬 +Z가 얼굴(앞), 발바닥이 y = 0.
 */

// ── 모양 수치 (CPU 메쉬와 GPU 색칠이 같은 값을 써요) ──
export const SHAPE = {
  head: { c: [0, 1.0, 0], r: [0.62, 0.52, 0.5] },
  cheeks: { c: [0, 0.86, 0.16], r: [0.5, 0.34, 0.36], k: 0.12 },
  /** 귀: 앞을 보는 두툼한 원판. 바깥쪽이 뒤로 살짝 젖혀져요 */
  ear: { c: [0.74, 0.94, -0.04], r: [0.27, 0.27, 0.12], yaw: 0.45, k: 0.06 },
  earCup: { c: [0, 0, 0.12], r: [0.19, 0.19, 0.065], k: 0.03 },
  tuft: { a: [0, 1.46, 0.03], b: [0.035, 1.58, 0.0], ra: 0.075, rb: 0.03, k: 0.06 },
  tuftTip: { a: [0.035, 1.58, 0.0], b: [0.0, 1.63, -0.02], ra: 0.03, rb: 0.016 },
  body: { c: [0, 0.34, 0], r: [0.3, 0.25, 0.25] },
  arm: { a: [0.24, 0.44, 0.02], b: [0.36, 0.31, 0.05], ra: 0.075, rb: 0.085 },
  leg: { a: [0.13, 0.17, 0], b: [0.14, 0.07, 0.02], ra: 0.1, rb: 0.09 },
  foot: { c: [0.14, 0.055, 0.05], r: [0.1, 0.06, 0.12], k: 0.05 },
  blend: { neck: 0.07, arm: 0.07, leg: 0.07, tail: 0.05 },
} as const

/** 꼬리: 엉덩이에서 옆으로 뻗어 끝이 위로 동그랗게 말려요 */
const TAIL_SEGMENTS = 16
export const TAIL: { p: V3; r: number }[] = (() => {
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
  return curve.getPoints(TAIL_SEGMENTS - 1).map((v, i) => ({
    p: [v.x, v.y, v.z] as V3,
    r: 0.052 - (i / (TAIL_SEGMENTS - 1)) * 0.016,
  }))
})()

const mirror = (v: readonly number[], s: number): V3 => [v[0] * s, v[1], v[2]]

/** 부드러운 차집합 (귀 안쪽 오목하게) */
function smax(a: number, b: number, k: number) {
  return -smin(-a, -b, k)
}

/** 귀 원판 + 오목한 안쪽. s = -1(왼쪽) / 1(오른쪽) */
function sdEar(x: number, y: number, z: number, s: number) {
  const E = SHAPE.ear
  const cx = E.c[0] * s
  // 귀 중심 기준으로 Y축 회전 (바깥쪽이 뒤로 젖혀지게)
  const a = -E.yaw * s
  const dx = x - cx
  const dz = z - E.c[2]
  const lx = Math.cos(a) * dx + Math.sin(a) * dz
  const lz = -Math.sin(a) * dx + Math.cos(a) * dz
  const ly = y - E.c[1]
  const disc = sdEllipsoid(lx, ly, lz, [0, 0, 0], E.r)
  const cup = sdEllipsoid(lx, ly, lz, SHAPE.earCup.c, SHAPE.earCup.r)
  return smax(disc, -cup, SHAPE.earCup.k)
}

// ── 뼈대 ──
export const BONES = [
  'root',
  'body',
  'head',
  'earL',
  'earR',
  'armL',
  'armR',
  'legL',
  'legR',
  'tail',
] as const
export type BoneName = (typeof BONES)[number]

/** 바인드 자세에서 각 뼈의 월드 위치 (관절 위치) */
const JOINT: Record<BoneName, V3> = {
  root: [0, 0, 0],
  body: [0, 0.28, 0],
  head: [0, 0.54, 0],
  earL: [-0.56, 0.94, -0.02],
  earR: [0.56, 0.94, -0.02],
  armL: [-0.24, 0.44, 0.02],
  armR: [0.24, 0.44, 0.02],
  legL: [-0.13, 0.17, 0],
  legR: [0.13, 0.17, 0],
  tail: [0, 0.24, -0.2],
}
const PARENT: Record<BoneName, BoneName | null> = {
  root: null,
  body: 'root',
  head: 'body',
  earL: 'head',
  earR: 'head',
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
  earL: number
  earR: number
  armL: number
  armR: number
  legL: number
  legR: number
  tail: number
}

function parts(x: number, y: number, z: number): Parts {
  const S = SHAPE
  let head = sdEllipsoid(x, y, z, S.head.c, S.head.r)
  head = smin(head, sdEllipsoid(x, y, z, S.cheeks.c, S.cheeks.r), S.cheeks.k)
  head = smin(head, sdRoundCone(x, y, z, S.tuft.a, S.tuft.b, S.tuft.ra, S.tuft.rb), S.tuft.k)
  head = Math.min(head, sdRoundCone(x, y, z, S.tuftTip.a, S.tuftTip.b, S.tuftTip.ra, S.tuftTip.rb))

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

  return {
    body: sdEllipsoid(x, y, z, S.body.c, S.body.r),
    head,
    earL: sdEar(x, y, z, -1),
    earR: sdEar(x, y, z, 1),
    armL: arm(-1),
    armR: arm(1),
    legL: leg(-1),
    legR: leg(1),
    tail,
  }
}

export function monsoongSdf(x: number, y: number, z: number) {
  const p = parts(x, y, z)
  const B = SHAPE.blend
  let head = smin(p.head, p.earL, SHAPE.ear.k)
  head = smin(head, p.earR, SHAPE.ear.k)
  let s = smin(p.body, head, B.neck)
  s = smin(s, p.armL, B.arm)
  s = smin(s, p.armR, B.arm)
  s = smin(s, p.legL, B.leg)
  s = smin(s, p.legR, B.leg)
  s = smin(s, p.tail, B.tail)
  return s
}

// ── 스키닝 가중치 ──
const SKIN_SOFTNESS = 0.03

function boneAffinity(p: Parts) {
  return [
    Infinity, // root — 직접 붙는 정점 없음
    p.body,
    p.head,
    p.earL,
    p.earR,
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
    { min: [-1.04, -0.05, -0.52], max: [1.04, 1.7, 0.66] },
    0.018,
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

/** 표면 위 한 점과 그 점의 법선 (눈 붙일 위치) — 앞쪽(+z)에서 안쪽으로 광선 진행 */
export function surfacePointFront(x: number, y: number) {
  let z = 1
  for (let i = 0; i < 80; i++) {
    const d = monsoongSdf(x, y, z)
    if (d < 0.0005) break
    z -= d
  }
  const e = 0.002
  const n = new Vector3(
    monsoongSdf(x + e, y, z) - monsoongSdf(x - e, y, z),
    monsoongSdf(x, y + e, z) - monsoongSdf(x, y - e, z),
    monsoongSdf(x, y, z + e) - monsoongSdf(x, y, z - e),
  ).normalize()
  return { point: new Vector3(x, y, z), normal: n }
}

export function jointPosition(name: BoneName) {
  return new Vector3(...JOINT[name])
}
