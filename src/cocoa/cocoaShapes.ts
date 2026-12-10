import { Color, type BufferGeometry } from 'three'
import { sdEllipsoid, sdRoundBox, sdRoundCone, sdRoundCylinder, sdSphere, sdTorusXY, smax, smin, smoothstep } from '../sdf/sdf'
import { buildGeometry, lazy } from '../world/geometry'

/** ☕ 코코아 만들기 소품 — 냄비·가스레인지·머그·코코아 통·스푼·마시멜로, 전부 한 덩어리로 빚었어요 */

const tmp = new Color()
const ink = (out: Color, hex: string, d: number, edge = 0.01) => {
  const t = Math.min(Math.max(0.5 - d / edge, 0), 1)
  if (t > 0) out.lerp(tmp.set(hex), t)
  return out
}

/** 냄비 안쪽 반지름 · 깊이 (바닥 y=0.08, 위 y=0.5) */
export const POT = { r: 0.42, bottom: 0.08, top: 0.5 }

/** 손잡이 달린 말랑한 냄비 */
export const potGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const outer = sdRoundCylinder(x, y, z, [0, 0.27, 0], 0.48, 0.24, 0.07)
      const inner = sdRoundCylinder(x, y, z, [0, 0.36, 0], POT.r, 0.3, 0.06)
      let d = smax(outer, -inner, 0.03)
      // 테두리 도톰하게
      d = smin(d, smax(sdTorusXY(x, z, y, [0, 0, 0.5], 0.46, 0.035), -inner, 0.01), 0.03)
      // 양쪽 손잡이
      d = smin(d, sdRoundCone(x, y, z, [0.45, 0.42, 0], [0.72, 0.44, 0], 0.05, 0.045), 0.05)
      d = smin(d, sdRoundCone(x, y, z, [-0.45, 0.42, 0], [-0.72, 0.44, 0], 0.05, 0.045), 0.05)
      return d
    },
    { min: [-0.8, -0.02, -0.56], max: [0.8, 0.56, 0.56] },
    0.016,
    (x, y, z, _nx, _ny, _nz, out) => {
      if (Math.abs(x) > 0.55) return out.set('#a8724c')
      out.set('#e8a3a0')
      // 하얀 하트 땡땡이 한 줄
      const a = Math.atan2(z, x)
      const d = Math.hypot(((a * 0.48 + 10) % 0.2) - 0.1, y - 0.28) - 0.035
      if (Math.hypot(x, z) > 0.46) ink(out, '#fffaf2', d)
      return out.lerp(tmp.set('#d98e8a'), (1 - smoothstep(0.02, 0.12, y)) * 0.6)
    },
  ),
)

/** 가스레인지 (위 y=0.18) + 둥근 화구 */
export const stoveGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const body = sdRoundBox(x, y, z, [0, 0.09, 0], [0.75, 0.09, 0.6], 0.06)
      const ring = smax(sdRoundCylinder(x, y, z, [0, 0.2, 0], 0.36, 0.02, 0.015), -sdRoundCylinder(x, y, z, [0, 0.2, 0], 0.22, 0.05, 0.01), 0.01)
      const knob = sdRoundCylinder(x, z, y, [0.55, 0.62, 0.09], 0.06, 0.03, 0.015)
      return smin(smin(body, ring, 0.02), knob, 0.02)
    },
    { min: [-0.82, -0.02, -0.68], max: [0.82, 0.26, 0.7] },
    0.016,
    (x, y, z, _nx, _ny, _nz, out) => {
      out.set('#f7f2ea')
      if (y > 0.17 && Math.hypot(x, z) < 0.4) out.set('#5c6670')
      if (z > 0.55 && Math.abs(x - 0.55) < 0.08) out.set('#ffb347')
      return out
    },
  ),
)

/** 머그 (안쪽 바닥 y=0.04, 위 y=0.36, 안쪽 반지름 0.13) — 손잡이는 +x */
export const MUG = { r: 0.13, bottom: 0.04, top: 0.36 }
const mugCache = new Map<string, BufferGeometry>()
export function mugGeometry(color: string) {
  let g = mugCache.get(color)
  if (g) return g
  g = buildGeometry(
    (x, y, z) => {
      const outer = sdRoundCylinder(x, y, z, [0, 0.19, 0], 0.16, 0.18, 0.04)
      const inner = sdRoundCylinder(x, y, z, [0, 0.25, 0], MUG.r, 0.2, 0.03)
      const cup = smax(outer, -inner, 0.015)
      const handle = sdTorusXY(x, y, z, [0.18, 0.2, 0], 0.075, 0.024)
      return smin(cup, smax(handle, 0.14 - x, 0.01), 0.025)
    },
    { min: [-0.2, -0.02, -0.2], max: [0.3, 0.4, 0.2] },
    0.009,
    (x, y, z, _nx, _ny, _nz, out) => {
      out.set(color)
      // 하얀 눈송이 땡땡이
      const a = Math.atan2(z, x)
      const d = Math.hypot(((a * 0.165 + 10) % 0.09) - 0.045, ((y + 10) % 0.1) - 0.05) - 0.014
      if (Math.hypot(x, z) > 0.15 && y > 0.06 && y < 0.32) ink(out, '#fffaf2', d, 0.006)
      return out
    },
  )
  mugCache.set(color, g)
  return g
}

/** 코코아 가루 통 (뚜껑 열린) */
export const jarGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const outer = sdRoundCylinder(x, y, z, [0, 0.2, 0], 0.17, 0.2, 0.05)
      const inner = sdRoundCylinder(x, y, z, [0, 0.3, 0], 0.13, 0.2, 0.03)
      const jar = smax(outer, -inner, 0.015)
      const powder = sdEllipsoid(x, y, z, [0, 0.3, 0], [0.13, 0.05, 0.13])
      return smin(jar, powder, 0.02)
    },
    { min: [-0.2, -0.02, -0.2], max: [0.2, 0.42, 0.2] },
    0.01,
    (x, y, z, _nx, _ny, _nz, out) => {
      if (Math.hypot(x, z) < 0.135 && y > 0.25) return out.set('#6b3d24')
      out.set('#c98a52')
      // 하얀 띠 라벨
      if (y > 0.12 && y < 0.26) out.set('#fffaf2').lerp(tmp.set('#f4b9c0'), Math.abs(Math.sin(Math.atan2(z, x) * 3)) < 0.25 ? 0.6 : 0)
      return out
    },
  ),
)

/** 나무 스푼 (자루가 +y, 머리가 아래) */
export const spoonGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const head = smax(sdEllipsoid(x, y, z, [0, 0.05, 0], [0.07, 0.05, 0.09]), -sdEllipsoid(x, y, z, [0, 0.09, 0], [0.058, 0.05, 0.078]), 0.01)
      const stick = sdRoundCone(x, y, z, [0, 0.06, -0.06], [0, 0.5, -0.12], 0.018, 0.022)
      return smin(head, stick, 0.03)
    },
    { min: [-0.09, -0.01, -0.16], max: [0.09, 0.54, 0.11] },
    0.007,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.set('#d9a877'),
  ),
)

/** 마시멜로 — 말랑한 원통, 가운데 분홍 소용돌이 */
export const marshmallowGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdRoundCylinder(x, y, z, [0, 0.025, 0], 0.035, 0.025, 0.018),
    { min: [-0.05, -0.01, -0.05], max: [0.05, 0.06, 0.05] },
    0.004,
    (x, _y, z, _nx, ny, _nz, out) => {
      out.set('#fffaf3')
      if (ny > 0.6) {
        const r = Math.hypot(x, z)
        const a = Math.atan2(z, x)
        if (Math.abs(Math.sin(a * 1 + r * 160)) < 0.3 && r < 0.03) out.lerp(tmp.set('#f4b9c0'), 0.7)
      }
      return out
    },
  ),
)

/** 불꽃 한 송이 — 아래는 파란 불, 위로 갈수록 노랑·주황 (높이 1) */
export const flameGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdSphere(x, y, z, [0, 0.25, 0], 0.25), sdRoundCone(x, y, z, [0, 0.3, 0], [0, 0.95, 0], 0.2, 0.025), 0.12),
    { min: [-0.3, -0.02, -0.3], max: [0.3, 1, 0.3] },
    0.03,
    (_x, y, _z, _nx, _ny, _nz, out) => out.set('#7fb6ff').lerp(tmp.set('#ffd25a'), smoothstep(0.08, 0.35, y)).lerp(tmp.set('#ff8a3c'), smoothstep(0.45, 0.9, y)),
  ),
)

/** 김 한 줄기 (반지름 1 구름 방울) */
export const steamGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdSphere(x, y, z, [0, 0, 0], 0.7), sdSphere(x, y, z, [0.4, 0.3, 0], 0.5), 0.3),
    { min: [-0.8, -0.8, -0.8], max: [1, 1, 0.8] },
    0.08,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.set('#ffffff'),
  ),
)

/** 코코아 색 (0 = 하얀 우유, 1 = 진한 코코아) */
export function cocoaColor(t: number, milk: boolean, out: Color) {
  out.set(milk ? '#fbf6ec' : '#cfe3ee')
  return out.lerp(tmp.set('#6e3d22'), Math.min(1, t))
}
