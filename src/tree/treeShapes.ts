import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Quaternion,
  SpriteMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import { sdEllipsoid, sdRoundCone, sdRoundCylinder, sdSphere, sdTorusXY, smin, smoothstep } from '../sdf/sdf'
import { getFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'

/** 🎄 트리 장식 모양·재질 — 꾸미기 화면과 거실 트리가 같이 써요 */

const tmp = new Color()

/** 별 뒤 빛무리 — 가운데만 환하고 바깥으로 스르르 사라지는 그라데이션 */
let halo: CanvasTexture | null = null
function haloTexture() {
  if (halo) return halo
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,240,190,1)')
  grad.addColorStop(0.35, 'rgba(255,225,150,0.45)')
  grad.addColorStop(1, 'rgba(255,215,140,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  halo = t
  return t
}

/** 오너먼트 공 (지름 0.18, 꼭지 금색 + 고리) — 공 중심이 원점 */
export const ORNAMENT_R = 0.09
export const ornamentBallGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdSphere(x, y, z, [0, 0, 0], ORNAMENT_R),
    { min: [-0.1, -0.1, -0.1], max: [0.1, 0.1, 0.1] },
    0.006,
    (_x, y, _z, _nx, _ny, _nz, out) => {
      // 가운데 하얀 띠 살짝
      out.set('#ffffff')
      const band = Math.abs(y) - 0.012
      if (band < 0) out.lerp(tmp.set('#fff6e0'), 0.6)
      return out.lerp(tmp.set('#d9d9d9'), smoothstep(0.02, 0.09, -y) * 0.25)
    },
  ),
)
export const ornamentCapGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdRoundCylinder(x, y, z, [0, ORNAMENT_R + 0.005, 0], 0.03, 0.018, 0.008), sdTorusXY(x, y, z, [0, ORNAMENT_R + 0.045, 0], 0.018, 0.006), 0.008),
    { min: [-0.05, 0.06, -0.05], max: [0.05, 0.16, 0.05] },
    0.004,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.set('#e2b94e'),
  ),
)

/** 전구 알 (옛날 C9 전구) — 소켓에서 -y 방향으로 뻗은 통통한 유리알, 끝이 살짝 뾰족 */
export const BULB_LEN = 0.12
export const bulbGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdEllipsoid(x, y, z, [0, -0.062, 0], [0.03, 0.046, 0.03]), sdRoundCone(x, y, z, [0, -0.07, 0], [0, -0.112, 0], 0.022, 0.006), 0.02),
    { min: [-0.04, -0.125, -0.04], max: [0.04, -0.01, 0.04] },
    0.0035,
    (_x, y, _z, _nx, _ny, _nz, out) => out.set('#ffffff').lerp(tmp.set('#f2f2f2'), smoothstep(-0.03, -0.1, y) * 0.3),
  ),
)
/** 전구 소켓 (짙은 초록 플라스틱) */
export const socketGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdRoundCylinder(x, y, z, [0, -0.012, 0], 0.017, 0.016, 0.006),
    { min: [-0.025, -0.035, -0.025], max: [0.025, 0.01, 0.025] },
    0.003,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.set('#ffffff'),
  ),
)

export const BULB_COLORS = ['#ff3b3b', '#ffc21a', '#2f8cff', '#2fcf5a', '#ff5fb0']
export const bulbMats = BULB_COLORS.map(
  (c) => new MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15 }),
)
/** 전구마다 은은한 빛번짐 (색별 하나씩) */
export const bulbGlowMats = BULB_COLORS.map(
  (c) => new SpriteMaterial({ map: haloTexture(), color: c, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }),
)
export const wireMat = getFelt('#1f4a33', { fuzz: 0.3 })
export const starHaloMat = new MeshBasicMaterial({ map: haloTexture(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
/** 오너먼트 색 재질 (색마다 한 번만 만들어 둬요) */
export const ornamentMat = (color: string) => getFelt(color, { fuzz: 0.35 })
export const capMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.3 })

/** 전구를 켜요 (0 = 꺼짐, 1 = 환하게). 색마다 박자를 달리해서 반짝반짝 */
export function setTreeGlow(level: number, time: number) {
  bulbMats.forEach((m, k) => {
    const twinkle = 0.6 + 0.4 * Math.sin(time * 2.6 + k * 1.7)
    m.emissiveIntensity = level * twinkle * 3
    bulbGlowMats[k].opacity = Math.max(0, level - 0.3) * twinkle * 0.9
  })
  // 불을 켰을 때만 빛무리
  starHaloMat.opacity = Math.max(0, level - 0.4) * (0.75 + 0.15 * Math.sin(time * 2))
}

/** 전구 줄 간격 */
export const BULB_GAP = 0.2
/** 걸이 간격 — 걸이 사이에서 전선이 살짝 처져요 */
const HOOK_GAP = 0.3
const SAG = 0.06

export type Bulb = { p: Vector3; q: Quaternion; color: number }

const DOWN = new Vector3(0, -1, 0)

/** 전구 줄: 그은 길을 따라 걸이를 박고, 걸이 사이는 축 처진 전선 + 전구는 바깥·아래를 보며 대롱 */
export function buildStrand(pts: number[]) {
  const n = pts.length / 3
  if (n < 2) return null
  const raw: Vector3[] = []
  for (let i = 0; i < n; i++) raw.push(new Vector3(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]))
  const path = new CatmullRomCurve3(raw, false, 'centripetal')
  const pathLen = path.getLength()
  // 걸이 → 처진 중간점 → 걸이 …
  const hooks = Math.max(1, Math.round(pathLen / HOOK_GAP))
  const swag: Vector3[] = []
  for (let i = 0; i <= hooks; i++) {
    const p = path.getPointAt(i / hooks)
    swag.push(p)
    if (i < hooks) {
      const m = path.getPointAt((i + 0.5) / hooks)
      // 아래로 처지고 바깥으로 살짝 부푼
      const r = Math.hypot(m.x, m.z) || 1
      swag.push(new Vector3(m.x + (m.x / r) * 0.025, m.y - SAG, m.z + (m.z / r) * 0.025))
    }
  }
  const curve = new CatmullRomCurve3(swag, false, 'centripetal', 0.5)
  const length = curve.getLength()
  const wire = new TubeGeometry(curve, Math.max(8, Math.ceil(length / 0.025)), 0.009, 6, false)
  const bulbs: Bulb[] = []
  const count = Math.floor(length / BULB_GAP)
  const dir = new Vector3()
  for (let i = 0; i <= count; i++) {
    const t = Math.min(1, (i * BULB_GAP + BULB_GAP * 0.5) / Math.max(length, 0.001))
    const p = curve.getPointAt(t)
    const r = Math.hypot(p.x, p.z) || 1
    // 바깥쪽 + 아래쪽 사이를 보게 (전구 축은 -y)
    dir.set(p.x / r, -0.9, p.z / r).normalize()
    const q = new Quaternion().setFromUnitVectors(DOWN, dir)
    bulbs.push({ p, q, color: i % BULB_COLORS.length })
  }
  return { wire, bulbs }
}
