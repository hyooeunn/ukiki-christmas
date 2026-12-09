import { Color } from 'three'
import { sdRoundCone, smin, smoothstep, type Bounds } from '../sdf/sdf'
import { buildGeometry, lazy } from './geometry'

// ── 소나무 (층층이 녹아 붙은 몽글몽글한 원뿔) ──
const TIERS = [
  { a: 0.95, b: 1.9, ra: 0.78, rb: 0.14 },
  { a: 1.55, b: 2.5, ra: 0.6, rb: 0.1 },
  { a: 2.1, b: 3.0, ra: 0.42, rb: 0.07 },
]
function pineSdf(x: number, y: number, z: number) {
  let s = sdRoundCone(x, y, z, [0, 0, 0], [0, 0.9, 0], 0.18, 0.14)
  for (const t of TIERS) s = smin(s, sdRoundCone(x, y, z, [0, t.a, 0], [0, t.b, 0], t.ra, t.rb), 0.14)
  return s
}
const PINE_BOUNDS: Bounds = { min: [-0.95, -0.05, -0.95], max: [0.95, 3.15, 0.95] }

const GREEN = new Color('#4f9a6e')
export const SNOW = new Color('#fbfbf8')
const BARK = new Color('#8a5a3b')

export const snowPineGeometry = lazy(() =>
  buildGeometry(pineSdf, PINE_BOUNDS, 0.045, (x, y, z, _nx, ny, _nz, out) => {
    if (y < 0.55 && Math.hypot(x, z) < 0.3) return out.copy(BARK)
    out.copy(GREEN).lerp(SNOW, smoothstep(0.45, 0.7, ny))
  }),
)
export const plainPineGeometry = lazy(() =>
  buildGeometry(pineSdf, PINE_BOUNDS, 0.04, (x, y, z, _nx, _ny, _nz, out) => {
    if (y < 0.55 && Math.hypot(x, z) < 0.3) return out.copy(BARK)
    out.copy(GREEN)
  }),
)

