import { Color } from 'three'
import { snowmanLayout } from '../game/snowman'
import { sdEllipsoid, sdRoundCone, sdSphere, sdTorus, smax, smin, smoothstep } from '../sdf/sdf'
import { getFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'

/** ⛄ 눈사람 몸·장식 모양 — 마당과 꾸미기 화면이 같이 써요 */

const tmp = new Color()
const bodyCache = new Map<string, ReturnType<typeof buildGeometry>>()

/** 굴린 크기 그대로 두 덩이를 말랑하게 녹여 붙인 몸 (바닥은 살짝 눌려 평평) */
export function snowmanBodyGeometry(base: number, head: number | null) {
  const key = `${base.toFixed(3)}|${head?.toFixed(3) ?? '-'}`
  let g = bodyCache.get(key)
  if (g) return g
  const L = snowmanLayout(base, head ?? 0)
  const top = head ? L.top : base * 1.9
  g = buildGeometry(
    (x, y, z) => {
      let d = sdEllipsoid(x, y, z, [0, L.baseY, 0], [base, base * 0.95, base])
      if (head) d = smin(d, sdSphere(x, y, z, [0, L.headY, 0], head), 0.08)
      return smax(d, -y, 0.04)
    },
    { min: [-base - 0.05, -0.02, -base - 0.05], max: [base + 0.05, top + 0.05, base + 0.05] },
    0.022,
    (_x, y, _z, _nx, ny, _nz, out) => out.set('#fbfbf8').lerp(tmp.set('#d7e3ee'), (1 - smoothstep(-0.6, 0.3, ny)) * 0.55 + (1 - smoothstep(0, 0.12, y)) * 0.3),
  )
  bodyCache.set(key, g)
  return g
}

/** 굴리는 눈덩이 (반지름 1, 크기는 scale로) */
export const snowballGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdSphere(x, y, z, [0, 0, 0], 1), sdSphere(x, y, z, [0.35, 0.3, 0.2], 0.72), 0.3),
    { min: [-1.1, -1.1, -1.1], max: [1.2, 1.2, 1.2] },
    0.06,
    (_x, y, _z, _nx, _ny, _nz, out) => out.set('#fbfbf8').lerp(tmp.set('#d7e3ee'), (1 - smoothstep(-1, 0.2, y)) * 0.5),
  ),
)

/** 🥕 당근 코 — +z로 뾰족 (바닥이 z=0) */
export const carrotGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdRoundCone(x, y, z, [0, 0, 0.0], [0, 0, 0.3], 0.05, 0.01),
    { min: [-0.07, -0.07, -0.06], max: [0.07, 0.07, 0.32] },
    0.004,
    (_x, _y, z, _nx, _ny, _nz, out) => {
      out.set('#f26b1d')
      // 가로 주름
      if (Math.abs(Math.sin(z * 70)) < 0.15 && z > 0.04) out.lerp(tmp.set('#c4501a'), 0.6)
      return out
    },
  ),
)
/** ⚫ 단추 (눈·입·배 단추) — 납작한 알, 앞이 +z */
export const coalGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdEllipsoid(x, y, z, [0, 0, 0.01], [0.04, 0.04, 0.025]),
    { min: [-0.05, -0.05, -0.03], max: [0.05, 0.05, 0.05] },
    0.004,
    (x, y, _z, _nx, _ny, nz, out) => {
      out.set('#2a2228')
      // 단추 구멍 두 개
      if (nz > 0.6 && Math.min(Math.hypot(x - 0.011, y), Math.hypot(x + 0.011, y)) < 0.006) out.set('#4a3d44')
      return out
    },
  ),
)
/** 🌿 나뭇가지 팔 — +z로 뻗고 끝에 손가락 두 갈래 */
export const branchGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let d = sdRoundCone(x, y, z, [0, 0, 0], [0, 0.04, 0.5], 0.022, 0.012)
      d = smin(d, sdRoundCone(x, y, z, [0, 0.03, 0.36], [0.06, 0.12, 0.46], 0.012, 0.008), 0.015)
      d = smin(d, sdRoundCone(x, y, z, [0, 0.04, 0.48], [-0.05, 0.1, 0.58], 0.011, 0.007), 0.012)
      d = smin(d, sdRoundCone(x, y, z, [0, 0.04, 0.48], [0.04, -0.02, 0.6], 0.011, 0.007), 0.012)
      return d
    },
    { min: [-0.08, -0.05, -0.03], max: [0.1, 0.15, 0.63] },
    0.006,
    (_x, _y, z, _nx, _ny, _nz, out) => out.set('#8a5a3b').lerp(tmp.set('#6e4429'), smoothstep(0.2, 0.6, z) * 0.5),
  ),
)

/** 🧣 목도리 — 목에 두르는 고리 + 앞으로 늘어진 꼬리 (반지름 1 기준, scale로 맞춰요) */
export const scarfGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const ring = sdTorus(x, y, z, [0, 0, 0], 1, 0.2)
      const tail = sdRoundCone(x, y, z, [0.45, -0.05, 0.92], [0.62, -0.85, 1.02], 0.2, 0.17)
      return smin(ring, tail, 0.12)
    },
    { min: [-1.3, -1.15, -1.3], max: [1.3, 0.35, 1.35] },
    0.045,
    (x, y, z, _nx, _ny, _nz, out) => {
      // 줄무늬 (흰 줄)
      out.set('#ffffff')
      const stripe = Math.sin((y < -0.2 ? y * 9 : Math.atan2(z, x) * 6) * 1) > 0.55
      return stripe ? out.lerp(tmp.set('#ebe4dc'), 1) : out
    },
  ),
)
/** 🧶 털모자 — 반지름 1 머리에 씌우는 비니 + 방울 (바닥 y=0) */
export const beanieGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const cap = smax(sdSphere(x, y, z, [0, -0.15, 0], 0.95), -y + 0.02, 0.05)
      const brim = sdTorus(x, y, z, [0, 0.06, 0], 0.88, 0.14)
      const pom = sdSphere(x, y, z, [0, 0.9, 0], 0.26)
      return smin(smin(cap, brim, 0.06), pom, 0.08)
    },
    { min: [-1.05, -0.12, -1.05], max: [1.05, 1.2, 1.05] },
    0.035,
    (x, y, z, _nx, _ny, _nz, out) => {
      if (y > 0.68) return out.set('#fffaf3')
      if (y < 0.2) return out.set('#f6e9dc')
      // 뜨개 골
      out.set('#d65a4f')
      if (Math.abs(Math.sin(Math.atan2(z, x) * 14)) < 0.2) out.lerp(tmp.set('#b9463d'), 0.6)
      return out
    },
  ),
)

export const snowMat = getFelt('#ffffff', { vertexColors: true, fuzz: 1 })
export const partMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.5 })
export const scarfMat = (color: string) => getFelt(color, { fuzz: 0.9 })
