import { Color } from 'three'
import { berryBody, berryLeaves, berryStem, profile, SB, SEEDS } from '../items/sdfItems'
import { sdEllipsoid, sdRoundBox, sdRoundCone, sdRoundCylinder, sdSphere, smax, smin, smoothstep } from '../sdf/sdf'
import { buildGeometry, lazy } from '../world/geometry'

/**
 * 🍓 과일 손질·짜기용 모양들 — 전부 SDF 한 덩어리
 * 딸기는 상품 딸기(sdfItems)와 같은 몸을 써서 손질 전후가 똑같이 이어져요.
 */

const tmp = new Color()
const ink = (out: Color, hex: string, d: number, edge = 0.006) => {
  const t = Math.min(Math.max(0.5 - d / edge, 0), 1)
  if (t > 0) out.lerp(tmp.set(hex), t)
  return out
}

/** 토핑용 블루베리 한 알 */
export const berryGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smax(sdEllipsoid(x, y, z, [0, 0.05, 0], [0.055, 0.05, 0.055]), -sdSphere(x, y, z, [0, 0.105, 0], 0.016), 0.01),
    { min: [-0.07, -0.01, -0.07], max: [0.07, 0.11, 0.07] },
    0.004,
    (x, y, z, _nx, _ny, _nz, out) => out.set('#4a58a0').lerp(new Color('#2d335f'), 1 - smoothstep(0.022, 0.03, Math.hypot(x, y - 0.1, z))),
  ),
)

/** 초콜릿 조각 — 크림에 비스듬히 꽂는 네모 판 (홈 하나) */
export const chocoGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) =>
      smax(sdRoundBox(x, y, z, [0, 0.07, 0], [0.065, 0.075, 0.016], 0.012), -sdRoundBox(x, y, z, [0, 0.07, 0.03], [0.002, 0.08, 0.02], 0.006), 0.006),
    { min: [-0.09, -0.02, -0.04], max: [0.09, 0.17, 0.04] },
    0.004,
    (_x, y, _z, _nx, _ny, nz, out) =>
      out.set('#6b3d24').lerp(new Color('#4a2716'), smoothstep(0.4, 0.9, Math.abs(nz)) * 0.5 + smoothstep(0.1, 0.14, y) * 0.15),
  ),
)

/** 꼭지 딴 자리 높이 */
export const HULL_Y = 0.31

const hulled = (x: number, y: number, z: number) => smax(berryBody(x, y, z), y - HULL_Y, 0.02)

function berrySkin(x: number, y: number, z: number, out: Color) {
  out.set('#d22f45').lerp(tmp.set('#e63a4d'), smoothstep(0.03, 0.22, y))
  let seed = Infinity
  for (const p of SEEDS) seed = Math.min(seed, Math.hypot(x - p[0], y - p[1], z - p[2]) - 0.012)
  return ink(out, '#ffe6a6', seed)
}

/** 딸기 단면 — 바깥은 빨갛고 안으로 갈수록 연분홍, 가운데 하얀 심 */
function berryInside(x: number, y: number, out: Color) {
  const t = (y - SB.y0) / SB.h
  const R = Math.max(SB.r * profile(Math.min(Math.max(t, 0), 1)), 0.001)
  const rr = Math.abs(x) / R
  out.set('#fde6e2')
  out.lerp(tmp.set('#f58d93'), smoothstep(0.18, 0.55, rr))
  out.lerp(tmp.set('#de3c4c'), smoothstep(0.72, 0.92, rr))
  // 하얀 심: 위에서 아래로 가늘어지는 물방울
  const core = Math.hypot(x / 0.028, (y - 0.22) / 0.11) - 1
  return ink(out, '#fff6f0', core * 0.02, 0.012)
}

/** 꼭지 딴 딸기 (윗면이 평평하고 연해요) */
export const hulledBerryGeometry = lazy(() =>
  buildGeometry(hulled, { min: [-0.18, -0.01, -0.18], max: [0.18, 0.34, 0.18] }, 0.006, (x, y, z, _nx, ny, _nz, out) => {
    berrySkin(x, y, z, out)
    if (y > HULL_Y - 0.012 && ny > 0.6) berryInside(Math.hypot(x, z) * 0.9, 0.3, out)
    return out
  }),
)

/** 반으로 자른 딸기 — 자른 면이 +z, 바닥(뾰족한 끝)이 y≈0.02 */
export const berryHalfGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smax(hulled(x, y, z), z, 0.006),
    { min: [-0.18, -0.01, -0.18], max: [0.18, 0.34, 0.02] },
    0.0055,
    (x, y, z, _nx, _ny, nz, out) => {
      if (z > -0.006 && nz > 0.5) return berryInside(x, y, out)
      return berrySkin(x, y, z, out)
    },
  ),
)

/** 톡 떼어 낸 딸기 꼭지 */
export const berryCapGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(smin(berryLeaves(x, y, z), berryStem(x, y, z), 0.015), smax(berryBody(x, y, z), HULL_Y - y, 0.01), 0.02),
    { min: [-0.2, 0.28, -0.2], max: [0.2, 0.45, 0.2] },
    0.0055,
    (_x, y, _z, _nx, ny, _nz, out) =>
      y < HULL_Y + 0.008 && ny < -0.5 ? out.set('#f6c9c4') : out.set('#5fae6e').lerp(tmp.set('#4f8a63'), smoothstep(0.36, 0.42, y)),
  ),
)

/** 🔪 과도 — 칼날이 x축으로 길고, 날 끝(아래)이 y=0 */
export const knifeGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      // 칼날: 아래쪽은 둥글게 휘고 끝은 뾰족
      let blade = sdRoundBox(x, y, z, [-0.1, 0.05, 0], [0.13, 0.045, 0.004], 0.004)
      blade = smax(blade, -sdSphere(x, y, z, [-0.36, 0.26, 0], 0.27), 0.01)
      const handle = sdRoundBox(x, y, z, [0.13, 0.075, 0], [0.11, 0.03, 0.022], 0.02)
      return smin(blade, handle, 0.012)
    },
    { min: [-0.26, -0.02, -0.04], max: [0.27, 0.13, 0.04] },
    0.004,
    (x, _y, _z, _nx, _ny, _nz, out) => (x > 0.03 ? out.set('#e98f8a') : out.set('#e4e9ee')),
  ),
)

/** 도마 */
export const boardGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) =>
      smin(sdRoundBox(x, y, z, [0, 0.035, 0], [0.62, 0.035, 0.38], 0.03), sdRoundCylinder(x, y, z, [0.7, 0.035, 0], 0.08, 0.035, 0.03), 0.04),
    { min: [-0.68, -0.01, -0.44], max: [0.82, 0.09, 0.44] },
    0.012,
    (x, y, z, _nx, _ny, _nz, out) => {
      out.set('#e2b884').lerp(tmp.set('#d6a46e'), 0.5 + 0.5 * Math.sin(z * 38 + Math.sin(x * 6) * 1.5))
      if (Math.hypot(x - 0.7, z) < 0.035) out.set('#b88a5c')
      return y < 0.04 ? out.lerp(tmp.set('#c9965f'), 0.4) : out
    },
  ),
)

/** 🍦 스패출러 (크림 펴는 칼) — 날이 -x로 길고 넓적해요 */
export const spatulaGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const blade = sdRoundBox(x, y, z, [-0.17, 0, 0], [0.17, 0.004, 0.05], 0.004)
      const neck = sdRoundBox(x, y, z, [0.02, 0.012, 0], [0.03, 0.005, 0.012], 0.004)
      const handle = sdRoundBox(x, y, z, [0.15, 0.03, 0], [0.1, 0.022, 0.022], 0.02)
      return smin(smin(blade, neck, 0.012), handle, 0.015)
    },
    { min: [-0.37, -0.02, -0.05], max: [0.27, 0.07, 0.05] },
    0.004,
    (x, _y, _z, _nx, _ny, _nz, out) => (x > 0.05 ? out.set('#a9cfe6') : out.set('#e4e9ee')),
  ),
)

/** 짤주머니 — 깍지 끝이 y=0, 위로 갈수록 통통 */
export const pipingBagGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const r = Math.hypot(x, z)
      const a = Math.atan2(z, x)
      // 깍지: 별 모양 톱니가 있는 원뿔
      const tipR = 0.012 + y * 0.35
      const nozzle = smax(r - tipR * (1 + 0.12 * Math.cos(a * 8)), smax(-y, y - 0.06, 0.004), 0.004)
      // 깍지에서 위로 넓어지는 원뿔 주머니, 윗부분은 크림이 차서 통통
      const bag = smin(sdRoundCone(x, y, z, [0, 0.05, 0], [0, 0.3, 0], 0.025, 0.095), sdEllipsoid(x, y, z, [0, 0.31, 0], [0.1, 0.07, 0.1]), 0.04)
      const tie = sdRoundCylinder(x, y, z, [0, 0.4, 0], 0.03, 0.03, 0.02)
      return smin(smin(nozzle * 0.8, bag, 0.02), tie, 0.03)
    },
    { min: [-0.13, -0.01, -0.13], max: [0.13, 0.46, 0.13] },
    0.006,
    (x, y, z, _nx, _ny, _nz, out) => {
      if (y < 0.065) return out.set('#dfe4ea')
      if (y > 0.385) return out.set('#d65a4f')
      out.set('#fbeff0')
      // 살짝 비치는 크림 + 분홍 줄무늬
      const a = Math.atan2(z, x)
      return ink(out, '#f4b9c0', Math.abs(Math.sin(a * 3 + y * 6)) * 0.06 - 0.012, 0.01)
    },
  ),
)

/** 짠 크림 한 송이 — 톱니가 꼬이며 올라가는 아이스크림 모양, 바닥 y=0 */
export const ROSETTE_H = 0.11
export const rosetteGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const r = Math.hypot(x, z)
      const a = Math.atan2(z, x)
      const t = Math.min(Math.max(y / ROSETTE_H, 0), 1)
      const R = 0.062 * Math.pow(1 - t, 0.75) * (0.82 + 0.18 * Math.cos(a * 7 + y * 55))
      const body = smax((r - R) * 0.7, smax(-y, y - ROSETTE_H, 0.01), 0.01)
      return smin(body, sdEllipsoid(x, y, z, [0, 0.012, 0], [0.065, 0.02, 0.065]), 0.02)
    },
    { min: [-0.08, -0.01, -0.08], max: [0.08, ROSETTE_H + 0.02, 0.08] },
    0.0035,
    (_x, y, _z, _nx, _ny, _nz, out) => out.set('#fffaf2').lerp(tmp.set('#f6ead8'), 1 - smoothstep(0, 0.03, y)),
  ),
)

/** 씻을 때 묻어 있는 흙 알갱이 자리 (딸기 표면) */
export const STRAWBERRY_DIRT = SEEDS.filter((_, i) => i % 5 === 2).map(([x, y, z]) => [x * 1.08, y, z * 1.08] as const)
