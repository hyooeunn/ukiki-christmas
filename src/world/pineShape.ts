import { Color } from 'three'
import { sdRoundCone, smax, smin, smoothstep, type Bounds } from '../sdf/sdf'
import { buildGeometry, lazy } from './geometry'

// ── 소나무: 우산처럼 처진 가지 층 6겹이 녹아 붙은 풍성한 트리 ──
// 층마다 가장자리가 몽글몽글 물결치고(가지 끝), 아랫면은 안쪽으로 오목하게 들어가서
// 층과 층 사이에 그림자가 생겨요.

type Tier = { y0: number; y1: number; R: number; lobes: number; phase: number }
const TIERS: Tier[] = [
  { y0: 0.42, y1: 1.75, R: 0.96, lobes: 11, phase: 0 },
  { y0: 0.98, y1: 2.1, R: 0.84, lobes: 10, phase: 0.9 },
  { y0: 1.4, y1: 2.45, R: 0.7, lobes: 9, phase: 0.3 },
  { y0: 1.8, y1: 2.75, R: 0.55, lobes: 8, phase: 1.2 },
  { y0: 2.2, y1: 3.0, R: 0.4, lobes: 7, phase: 0.6 },
  { y0: 2.58, y1: 3.15, R: 0.24, lobes: 6, phase: 0.2 },
]

/** 가지 끝 물결 (0 = 움푹, 1 = 볼록) */
function lobe(t: Tier, a: number) {
  return 0.5 + 0.5 * Math.cos(a * t.lobes + t.phase)
}

function tierSdf(t: Tier, y: number, r: number, a: number) {
  const h = (y - t.y0) / (t.y1 - t.y0)
  const k = Math.min(Math.max(h, 0), 1)
  // 위로 갈수록 좁아지는 치마, 가지 끝은 볼록볼록 + 잔털 같은 잔물결
  const wave = 1 + 0.11 * (lobe(t, a) - 0.5) * (1.2 - k) + 0.025 * Math.sin(a * 29 + y * 21)
  const R = t.R * Math.pow(1 - k, 1.05) * wave
  const side = (r - R) * 0.62
  // 아랫면: 가운데는 올라가고 가장자리는 처져요 (우산 모양)
  const under = t.y0 + 0.13 * (1 - Math.min(r / t.R, 1)) - 0.05 * lobe(t, a)
  // 모서리를 크게 둥글려서 얇은 판이 아니라 통통한 털뭉치 치마처럼
  return smax(side, under - y, 0.11)
}

function pineSdf(x: number, y: number, z: number) {
  const r = Math.hypot(x, z)
  const a = Math.atan2(z, x)
  let s = sdRoundCone(x, y, z, [0, 0, 0], [0, 1.2, 0], 0.17, 0.12)
  for (const t of TIERS) s = smin(s, tierSdf(t, y, r, a), 0.07)
  return s
}
const PINE_BOUNDS: Bounds = { min: [-1.08, -0.05, -1.08], max: [1.08, 3.22, 1.08] }

const DEEP = new Color('#25593b')
const GREEN = new Color('#3b8358')
const TIP = new Color('#62a877')
export const SNOW = new Color('#fbfbf8')
const BARK = new Color('#8a5a3b')

/** 가지 끝은 연두, 층 아래 오목한 곳은 짙은 초록 */
function paintPine(x: number, y: number, z: number, ny: number, out: Color) {
  const r = Math.hypot(x, z)
  if (y < 0.6 && r < 0.26) return out.copy(BARK)
  const a = Math.atan2(z, x)
  // 이 높이에서 제일 바깥 층 기준으로 얼마나 끝에 가까운지
  let edge = 0
  let tipLobe = 0
  for (const t of TIERS) {
    if (y < t.y0 - 0.1 || y > t.y1) continue
    const k = Math.min(Math.max((y - t.y0) / (t.y1 - t.y0), 0), 1)
    const R = t.R * Math.pow(1 - k, 1.05)
    const e = R > 0.01 ? r / R : 0
    if (e > edge) {
      edge = e
      tipLobe = lobe(t, a)
    }
  }
  out.copy(GREEN)
  out.lerp(TIP, smoothstep(0.75, 1.02, edge) * (0.45 + 0.55 * tipLobe))
  out.lerp(DEEP, smoothstep(0.1, -0.6, ny) * 0.75 + (1 - tipLobe) * smoothstep(0.85, 1, edge) * 0.2)
  return out
}

// ── 바깥 눈 덮인 소나무 (멀리서 보이니 몽글한 원뿔 3겹) ──
const OUT_TIERS = [
  { a: 0.95, b: 1.9, ra: 0.78, rb: 0.14 },
  { a: 1.55, b: 2.5, ra: 0.6, rb: 0.1 },
  { a: 2.1, b: 3.0, ra: 0.42, rb: 0.07 },
]
function outdoorPineSdf(x: number, y: number, z: number) {
  let s = sdRoundCone(x, y, z, [0, 0, 0], [0, 0.9, 0], 0.18, 0.14)
  for (const t of OUT_TIERS) s = smin(s, sdRoundCone(x, y, z, [0, t.a, 0], [0, t.b, 0], t.ra, t.rb), 0.14)
  return s
}
const OUT_GREEN = new Color('#4f9a6e')

export const snowPineGeometry = lazy(() =>
  buildGeometry(outdoorPineSdf, { min: [-0.95, -0.05, -0.95], max: [0.95, 3.15, 0.95] }, 0.045, (x, y, z, _nx, ny, _nz, out) => {
    if (y < 0.55 && Math.hypot(x, z) < 0.3) return out.copy(BARK)
    out.copy(OUT_GREEN).lerp(SNOW, smoothstep(0.45, 0.7, ny))
  }),
)
export const plainPineGeometry = lazy(() =>
  buildGeometry(pineSdf, PINE_BOUNDS, 0.032, (x, y, z, _nx, ny, _nz, out) => {
    paintPine(x, y, z, ny, out)
  }),
)
