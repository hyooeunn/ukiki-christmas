import {
  Bone,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  Matrix4,
  SphereGeometry,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { polygonize, sdEllipsoid, sdRoundCone, smin, type Bounds, type SdfFn, type V3 } from '../sdf/sdf'

/**
 * 2등신 봉제 인형 캐릭터 공통 시스템.
 * - 캐릭터마다 SDF(몸 전체 모양)와 GLSL 색칠 함수만 정의하면
 * - 이음새 없는 메쉬, 뼈대·스키닝, 인형 털 재질, 단추 눈을 여기서 만들어요.
 */

// ── 캐릭터 정의 ──
export type BoneDef = { name: string; joint: V3; parent: string | null }

export type CharacterSpec = {
  id: string
  bones: BoneDef[]
  /** 몸 전체 SDF (부위끼리 smin으로 녹여 붙인 결과) */
  sdf: SdfFn
  /** 뼈 이름별 거리 — 가까운 뼈를 더 많이 따라가요 (스키닝) */
  parts: (x: number, y: number, z: number) => Record<string, number>
  bounds: Bounds
  cell?: number
  /** GLSL: `vec3 charPaint(vec3 p)` 본문. 공통 헬퍼(cover, faceHeart, brow, smile…) 사용 가능 */
  paint: string
  eyes: EyeStyle
  sheen: string
}

/** 캐릭터마다 다른 단추 눈 */
export type EyeStyle = {
  /** 얼굴 중심에서 눈까지 가로 거리, 눈 높이 */
  x: number
  y: number
  /** 눈 반지름 (가로, 세로) — 세로가 크면 타원, 가로가 크면 콩알 */
  w: number
  h: number
  color: string
  /** 바깥쪽 끝이 처지는 정도 (라디안) */
  tilt?: number
  /** 하이라이트 크기 (눈 가로 대비) */
  shine?: number
}

// ── 공통 SDF 헬퍼 ──
export function smax(a: number, b: number, k: number) {
  return -smin(-a, -b, k)
}

/** Y축으로 돌린 타원체 (귀처럼 바깥이 뒤로 젖혀진 원판) */
export function sdEllipsoidRotY(x: number, y: number, z: number, c: V3, r: V3, a: number) {
  const dx = x - c[0]
  const dz = z - c[2]
  return sdEllipsoid(Math.cos(a) * dx + Math.sin(a) * dz, y - c[1], -Math.sin(a) * dx + Math.cos(a) * dz, [0, 0, 0], r)
}

/** Z축으로 돌린 타원체 (기울어진 귀·날개·깃털) */
export function sdEllipsoidRotZ(x: number, y: number, z: number, c: V3, r: V3, a: number) {
  const dx = x - c[0]
  const dy = y - c[1]
  return sdEllipsoid(Math.cos(a) * dx + Math.sin(a) * dy, -Math.sin(a) * dx + Math.cos(a) * dy, z - c[2], [0, 0, 0], r)
}

export const mirror = (v: readonly number[], s: number): V3 => [v[0] * s, v[1], v[2]]

// ── 공통 2등신 몸체 ──
export type ChibiBody = {
  head: { c: V3; r: V3 }
  body: { c: V3; r: V3 }
  arm: { a: V3; b: V3; ra: number; rb: number }
  leg: { a: V3; b: V3; ra: number; rb: number }
  foot: { c: V3; r: V3; k: number }
}

export const DEFAULT_BODY: ChibiBody = {
  head: { c: [0, 1.0, 0], r: [0.6, 0.52, 0.5] },
  body: { c: [0, 0.34, 0], r: [0.3, 0.25, 0.25] },
  arm: { a: [0.24, 0.44, 0.02], b: [0.36, 0.31, 0.05], ra: 0.075, rb: 0.085 },
  leg: { a: [0.13, 0.17, 0], b: [0.14, 0.07, 0.02], ra: 0.1, rb: 0.09 },
  foot: { c: [0.14, 0.055, 0.05], r: [0.1, 0.06, 0.12], k: 0.05 },
}

export function chibiParts(x: number, y: number, z: number, B: ChibiBody) {
  const arm = (s: number) => sdRoundCone(x, y, z, mirror(B.arm.a, s), mirror(B.arm.b, s), B.arm.ra, B.arm.rb)
  const leg = (s: number) =>
    smin(
      sdRoundCone(x, y, z, mirror(B.leg.a, s), mirror(B.leg.b, s), B.leg.ra, B.leg.rb),
      sdEllipsoid(x, y, z, mirror(B.foot.c, s), B.foot.r),
      B.foot.k,
    )
  return {
    head: sdEllipsoid(x, y, z, B.head.c, B.head.r),
    body: sdEllipsoid(x, y, z, B.body.c, B.body.r),
    armL: arm(-1),
    armR: arm(1),
    legL: leg(-1),
    legR: leg(1),
  }
}

/** 몸통 + 머리 + 팔다리를 녹여 붙이기 (목 없이 머리가 바로 얹혀요) */
export function joinChibi(p: Record<string, number>, blend = { neck: 0.07, arm: 0.07, leg: 0.07 }) {
  let s = smin(p.body, p.head, blend.neck)
  s = smin(s, p.armL, blend.arm)
  s = smin(s, p.armR, blend.arm)
  s = smin(s, p.legL, blend.leg)
  s = smin(s, p.legR, blend.leg)
  return s
}

/** 공통 뼈대 (+ 캐릭터별 추가 뼈) */
export function chibiBones(B: ChibiBody, extra: BoneDef[] = []): BoneDef[] {
  return [
    { name: 'root', joint: [0, 0, 0], parent: null },
    { name: 'body', joint: [0, 0.28, 0], parent: 'root' },
    { name: 'head', joint: [0, 0.54, 0], parent: 'body' },
    { name: 'armL', joint: mirror(B.arm.a, -1), parent: 'body' },
    { name: 'armR', joint: mirror(B.arm.a, 1), parent: 'body' },
    { name: 'legL', joint: mirror(B.leg.a, -1), parent: 'root' },
    { name: 'legR', joint: mirror(B.leg.a, 1), parent: 'root' },
    ...extra,
  ]
}

// ── 메쉬 + 스키닝 ──
const SKIN_SOFTNESS = 0.03
const geometryCache = new Map<string, BufferGeometry>()

export function getCharacterGeometry(spec: CharacterSpec) {
  const hit = geometryCache.get(spec.id)
  if (hit) return hit
  const t0 = performance.now()
  const { positions, normals, indices } = polygonize(spec.sdf, spec.bounds, spec.cell ?? 0.018)

  const count = positions.length / 3
  const names = spec.bones.map((b) => b.name)
  const skinIndex = new Uint16Array(count * 4)
  const skinWeight = new Float32Array(count * 4)
  const w = new Float64Array(names.length)
  const order = names.map((_, i) => i)

  for (let v = 0; v < count; v++) {
    const parts = spec.parts(positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2])
    let dmin = Infinity
    for (const n of names) if (parts[n] !== undefined && parts[n] < dmin) dmin = parts[n]
    for (let b = 0; b < names.length; b++) {
      const d = parts[names[b]]
      w[b] = d === undefined ? 0 : Math.exp(-(d - dmin) / SKIN_SOFTNESS)
    }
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
    console.info(`[${spec.id}] ${count} verts, ${indices.length / 3} tris, ${(performance.now() - t0).toFixed(0)}ms`)
  }
  geometryCache.set(spec.id, geo)
  return geo
}

export function createBones(spec: CharacterSpec) {
  const bones: Record<string, Bone> = {}
  const joints: Record<string, V3> = {}
  for (const def of spec.bones) {
    const bone = new Bone()
    bone.name = def.name
    bones[def.name] = bone
    joints[def.name] = def.joint
  }
  for (const def of spec.bones) {
    const [x, y, z] = def.joint
    if (def.parent) {
      const [px, py, pz] = joints[def.parent]
      bones[def.name].position.set(x - px, y - py, z - pz)
      bones[def.parent].add(bones[def.name])
    } else {
      bones[def.name].position.set(x, y, z)
    }
  }
  return { bones, list: spec.bones.map((b) => bones[b.name]) }
}

// ── 단추 눈 ──
const UP = new Vector3(0, 1, 0)
const eyeSphere = new SphereGeometry(1, 32, 20)
/**
 * 펠트 눈 재질 — 천을 오려 붙인 것처럼 무광 + 털 결,
 * 가장자리(비스듬히 보이는 곳)는 노이즈로 살짝 뜯어내서 털처럼 보송하게.
 */
const FELT_EYE_GLSL = /* glsl */ `
varying vec3 vEyePos;
float eyeHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float eyeNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(eyeHash(i), eyeHash(i + vec3(1, 0, 0)), f.x), mix(eyeHash(i + vec3(0, 1, 0)), eyeHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(eyeHash(i + vec3(0, 0, 1)), eyeHash(i + vec3(1, 0, 1)), f.x), mix(eyeHash(i + vec3(0, 1, 1)), eyeHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}
`
const eyeMats = new Map<string, MeshPhysicalMaterial>()
function feltEyeMaterial(color: string) {
  let m = eyeMats.get(color)
  if (m) return m
  m = new MeshPhysicalMaterial({
    color,
    roughness: 1,
    sheen: 0.6,
    sheenRoughness: 0.7,
    sheenColor: new Color(color).lerp(new Color('#ffffff'), 0.35),
  })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEyePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyePos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FELT_EYE_GLSL}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb *= 0.93 + (eyeNoise(vEyePos * 22.0) - 0.5) * 0.14;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // 가장자리: 비스듬할수록 털처럼 뜯겨 나가요
          float facing = abs(dot(normal, normalize(vViewPosition)));
          float ragged = eyeNoise(vEyePos * 26.0) * 0.6 + eyeNoise(vEyePos * 60.0) * 0.4;
          if (facing < 0.18 + ragged * 0.32) discard;
          vec3 q = vEyePos * 30.0;
          vec3 jitter = vec3(eyeNoise(q), eyeNoise(q + 11.1), eyeNoise(q + 29.7)) - 0.5;
          normal = normalize(normal + jitter * 0.35);
        }`,
      )
  }
  m.customProgramCacheKey = () => 'felt-eye'
  eyeMats.set(color, m)
  return m
}

function surfaceFront(sdf: SdfFn, x: number, y: number) {
  let z = 1.2
  for (let i = 0; i < 80; i++) {
    const d = sdf(x, y, z)
    if (d < 0.0005) break
    z -= d
  }
  const e = 0.002
  const normal = new Vector3(
    sdf(x + e, y, z) - sdf(x - e, y, z),
    sdf(x, y + e, z) - sdf(x, y - e, z),
    sdf(x, y, z + e) - sdf(x, y, z - e),
  ).normalize()
  return { point: new Vector3(x, y, z), normal }
}

/** 머리 뼈에 붙일 펠트 눈 두 개 (표면 법선 방향으로 딱 붙어요). 하이라이트도 펠트 조각 하나 */
export function makeEyes(spec: CharacterSpec) {
  const group = new Group()
  const head = new Vector3(...spec.bones.find((b) => b.name === 'head')!.joint)
  const { x, y, w, h, color, tilt = 0, shine = 0.34 } = spec.eyes
  const depth = Math.min(w, h) * 0.55
  for (const s of [-1, 1]) {
    const { point, normal } = surfaceFront(spec.sdf, s * x, y)
    const eye = new Group()
    eye.position.copy(point).sub(head).addScaledVector(normal, -depth * 0.3)
    // 눈이 표면을 보되 위쪽은 항상 위로 (두 눈 하이라이트 방향이 같게)
    const ex = new Vector3().crossVectors(UP, normal).normalize()
    const ey = new Vector3().crossVectors(normal, ex)
    eye.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(ex, ey, normal))

    const ball = new Mesh(eyeSphere, feltEyeMaterial(color))
    ball.scale.set(w, h, depth)
    ball.rotation.z = -s * tilt
    // 빛은 한쪽에서 오니까 두 눈 모두 같은 쪽(오른쪽 위)에 하이라이트
    const r = w * shine
    const hl = new Mesh(eyeSphere, feltEyeMaterial('#fffaf2'))
    hl.scale.set(r, r, r * 0.6)
    // 화면에서 봤을 때 두 눈 모두 같은 자리(오른쪽 위)에 오도록, 월드 기준 오프셋을 눈 좌표로 바꿔서 배치
    const local = new Vector3(w * 0.32, h * 0.36, 0).applyQuaternion(eye.quaternion.clone().invert())
    hl.position.set(local.x, local.y, depth * 0.82)
    eye.add(ball, hl)
    group.add(eye)
  }
  return group
}

// ── 인형 털 재질 ──
const f = (n: number) => n.toFixed(4)
export const glslVec3 = (v: readonly number[]) => `vec3(${v.map(f).join(', ')})`
export const glslNum = f
export const glslColor = (hex: string) => {
  const c = new Color(hex) // 선형 색공간으로 변환돼요
  return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`
}

const SHARED_GLSL = /* glsl */ `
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
float sdE(vec3 p, vec3 c, vec3 r) {
  vec3 q = (p - c) / r;
  float k0 = length(q);
  float k1 = length(q / r);
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}
vec3 rotY(vec3 d, float a) { return vec3(cos(a) * d.x + sin(a) * d.z, d.y, -sin(a) * d.x + cos(a) * d.z); }
vec3 rotZ(vec3 d, float a) { return vec3(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y, d.z); }

/** 앞면에 칠하는 2D 타원 */
float ellipse2(vec3 p, vec2 c, vec2 r, float zMin) {
  return max((length((p.xy - c) / r) - 1.0) * min(r.x, r.y), zMin - p.z);
}
/** 위가 두 갈래인 하트 얼굴 무늬 */
float faceHeart(vec3 p, float lx, float ly, float lr, float jy, vec2 jr, float zMin) {
  float lobes = smin2(length(p.xy - vec2(-lx, ly)) - lr, length(p.xy - vec2(lx, ly)) - lr, 0.05);
  float jaw = (length((p.xy - vec2(0.0, jy)) / jr) - 1.0) * min(jr.x, jr.y);
  return max(smin2(lobes, jaw, 0.08), zMin - p.z);
}
/** 짧은 눈썹 (y = 눈썹이 보이는 높이) */
float brow(vec3 p, float x, float y) {
  vec2 cc = vec2(x, y - 0.08);
  float arc = abs(length(p.xy - cc) - 0.09) - 0.011;
  arc = max(arc, abs(p.x - cc.x) - 0.045);
  arc = max(arc, cc.y + 0.06 - p.y);
  return max(arc, 0.2 - p.z);
}
/** 작게 웃는 입 (cy = 호의 중심 높이) */
float smile(vec3 p, float cy, float r) {
  float m = abs(length(p.xy - vec2(0.0, cy)) - r) - 0.0075;
  m = max(m, p.y - (cy - 0.01));
  return max(m, 0.2 - p.z);
}
`

const materialCache = new Map<string, MeshPhysicalMaterial>()

export function getCharacterMaterial(spec: CharacterSpec) {
  const hit = materialCache.get(spec.id)
  if (hit) return hit
  const material = new MeshPhysicalMaterial({
    roughness: 0.95,
    sheen: 1,
    sheenRoughness: 0.6,
    sheenColor: new Color(spec.sheen),
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${SHARED_GLSL}
vec3 charPaint(vec3 p) {
${spec.paint}
}
vec3 plushPaint(vec3 p) {
  vec3 c = charPaint(p);
  // 털 결: 큰 얼룩 + 촘촘한 보송함
  float big = noise3(p * 7.0);
  float fine = noise3(p * 90.0);
  return c * (0.95 + big * 0.07 + (fine - 0.5) * 0.05);
}`,
      )
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( plushPaint( vRest ), opacity );')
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
  material.customProgramCacheKey = () => `plush-${spec.id}`
  materialCache.set(spec.id, material)
  return material
}
