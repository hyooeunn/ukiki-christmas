import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, Color, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace, TubeGeometry, Vector3 } from 'three'
import { sdEllipsoid, sdRoundCylinder, sdSphere, sdTorusXY, smin, smoothstep } from '../sdf/sdf'
import { getFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'

/** 🎄 트리 장식 모양·재질 — 꾸미기 화면과 거실 트리가 같이 써요 */

const tmp = new Color()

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

/** 전구 알 — 아래로 매달린 동글한 물방울 */
export const bulbGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdEllipsoid(x, y, z, [0, -0.035, 0], [0.028, 0.042, 0.028]), sdSphere(x, y, z, [0, -0.05, 0], 0.03), 0.02),
    { min: [-0.04, -0.09, -0.04], max: [0.04, 0.02, 0.04] },
    0.004,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.set('#ffffff'),
  ),
)

export const BULB_COLORS = ['#ff5d5d', '#ffd25a', '#6fb4ff', '#7ddc8a', '#ff9ad0']
export const bulbMats = BULB_COLORS.map(
  (c) => new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.35 }),
)
export const wireMat = getFelt('#2f6b4a', { fuzz: 0.4 })
/** 별 뒤 빛무리 — 가운데만 환하고 바깥으로 스르르 사라지는 그라데이션 */
function haloTexture() {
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
  return t
}
export const starHaloMat = new MeshBasicMaterial({ map: haloTexture(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
/** 오너먼트 색 재질 (색마다 한 번만 만들어 둬요) */
export const ornamentMat = (color: string) => getFelt(color, { fuzz: 0.35 })
export const capMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.3 })

/** 전구를 켜요 (0 = 꺼짐, 1 = 환하게). 색마다 박자를 달리해서 반짝반짝 */
export function setTreeGlow(level: number, time: number) {
  bulbMats.forEach((m, k) => {
    const twinkle = 0.65 + 0.35 * Math.sin(time * 2.6 + k * 1.7)
    m.emissiveIntensity = level * twinkle * 2.4
  })
  // 불을 켰을 때만 빛무리
  starHaloMat.opacity = Math.max(0, level - 0.4) * (0.75 + 0.15 * Math.sin(time * 2))
}

/** 전구 줄 간격 */
export const BULB_GAP = 0.17

/** 전구 줄: 지나간 점을 부드럽게 이은 전선 + 일정 간격 전구 자리 */
export function buildStrand(pts: number[]) {
  const n = pts.length / 3
  if (n < 2) return null
  const points: Vector3[] = []
  for (let i = 0; i < n; i++) points.push(new Vector3(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]))
  const curve = new CatmullRomCurve3(points, false, 'centripetal')
  const length = curve.getLength()
  const wire = new TubeGeometry(curve, Math.max(4, Math.ceil(length / 0.04)), 0.011, 6, false)
  const bulbs: { p: Vector3; color: number }[] = []
  const count = Math.floor(length / BULB_GAP)
  for (let i = 0; i <= count; i++) bulbs.push({ p: curve.getPointAt(Math.min(1, (i * BULB_GAP) / Math.max(length, 0.001))), color: i % BULB_COLORS.length })
  return { wire, bulbs }
}
