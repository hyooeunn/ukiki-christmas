import { Color } from 'three'
import { sdRoundBox, sdRoundCone, sdRoundCylinder, sdSphere, sdTorusXY, smax, smin, smoothstep } from '../sdf/sdf'
import { buildGeometry, lazy } from '../world/geometry'

/** 🥣 케이크 만들기 장면 소품 — 모두 한 덩어리로 빚었어요 */

const tmp = new Color()
const ink = (out: Color, hex: string, d: number, edge = 0.01) => {
  const t = Math.min(Math.max(0.5 - d / edge, 0), 1)
  if (t > 0) out.lerp(tmp.set(hex), t)
  return out
}

/** 반죽 그릇 (윗지름 1.3) */
export const bowlGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      const shell = smax(sdSphere(x, y, z, [0, 0.62, 0], 0.66), -sdSphere(x, y, z, [0, 0.66, 0], 0.6), 0.02)
      const cut = smax(shell, y - 0.6, 0.03)
      const rim = sdRoundCylinder(x, y, z, [0, 0.58, 0], 0.66, 0.025, 0.025)
      const foot = sdRoundCylinder(x, y, z, [0, 0.02, 0], 0.26, 0.03, 0.02)
      return smin(smin(cut, smax(rim, -sdSphere(x, y, z, [0, 0.66, 0], 0.6), 0.02), 0.03), foot, 0.06)
    },
    { min: [-0.75, -0.02, -0.75], max: [0.75, 0.65, 0.75] },
    0.016,
    (x, y, z, _nx, _ny, _nz, out) => {
      out.set('#a9cfe6')
      // 그릇 바깥 하얀 땡땡이
      const a = Math.atan2(z, x) * 0.62
      const d = Math.hypot(((a + 10) % 0.18) - 0.09, ((y + 10) % 0.18) - 0.09) - 0.03
      if (Math.hypot(x, z) > 0.55 && y > 0.12 && y < 0.5) ink(out, '#fffaf2', d)
      return ink(out, '#fffaf2', 0.55 - y)
    },
  ),
)

/** 거품기 */
export const whiskGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let d = sdRoundCone(x, y, z, [0, 0.34, 0], [0, 0.75, 0], 0.045, 0.05)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI
        const px = x * Math.cos(a) + z * Math.sin(a)
        const pz = -x * Math.sin(a) + z * Math.cos(a)
        d = smin(d, smax(sdTorusXY(px, y, pz, [0, 0.17, 0], 0.13, 0.012), y - 0.36, 0.01), 0.02)
      }
      return d
    },
    { min: [-0.18, -0.01, -0.18], max: [0.18, 0.82, 0.18] },
    0.008,
    (_x, y, _z, _nx, _ny, _nz, out) => (y > 0.36 ? out.set('#d65a4f') : out.set('#dfe4ea')),
  ),
)

/** 오븐 (앞면이 +z, 가운데 창이 뚫려 있어요) */
export const ovenGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let body = sdRoundBox(x, y, z, [0, 0.8, 0], [1.05, 0.8, 0.75], 0.16)
      // 안쪽 공간 + 앞 창
      body = smax(body, -sdRoundBox(x, y, z, [0, 0.72, 0.05], [0.78, 0.48, 0.62], 0.1), 0.03)
      body = smax(body, -sdRoundBox(x, y, z, [0, 0.72, 0.7], [0.62, 0.38, 0.2], 0.12), 0.03)
      // 손잡이 + 다이얼
      body = smin(body, sdRoundBox(x, y, z, [0, 1.3, 0.8], [0.5, 0.04, 0.05], 0.04), 0.03)
      for (const kx of [-0.6, 0.6]) body = smin(body, sdRoundCylinder(x, z, y, [kx, 0.78, 1.42], 0.09, 0.03, 0.02), 0.02)
      return body
    },
    { min: [-1.15, -0.05, -0.85], max: [1.15, 1.65, 0.9] },
    0.025,
    (x, y, z, _nx, _ny, _nz, out) => {
      out.set('#e8a3a0')
      if (z > 0.78 && y > 1.24) ink(out, '#fbf1e3', 0)
      if (z > 0.76 && y > 1.36) ink(out, '#d98e8a', 0)
      for (const kx of [-0.6, 0.6]) ink(out, '#fbf1e3', Math.hypot(x - kx, y - 1.42) - 0.1, 0.02)
      if (z < 0.66) out.set('#6b4a3a').lerp(tmp.set('#a8724c'), smoothstep(0.2, 1.1, y))
      return out
    },
  ),
)
