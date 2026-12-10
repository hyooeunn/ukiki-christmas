import { Color, type BufferGeometry } from 'three'
import { sdEllipsoidRotZ } from '../characters/chibi'
import { sdRoundBox, sdRoundCone, sdSphere, smax, smin, smoothstep } from '../sdf/sdf'
import { buildGeometry } from './geometry'

/**
 * 🎁 선물 상자 — 상자·리본 띠·나비 리본을 따로 붙이지 않고 한 덩어리로 녹여 빚어요.
 * 크기 1 기준 (바닥 y=0, 윗면 y≈0.8), 색 조합마다 한 번만 만들어요.
 */

const BOX_C: [number, number, number] = [0, 0.4, 0]
const BOX_H: [number, number, number] = [0.5, 0.4, 0.5]

function parts(x: number, y: number, z: number) {
  const box = sdRoundBox(x, y, z, BOX_C, BOX_H, 0.15)
  // 상자 겉을 살짝 도톰하게 감싼 껍질에서 띠 모양만 남기기
  const shell = sdRoundBox(x, y, z, BOX_C, [BOX_H[0] + 0.028, BOX_H[1] + 0.028, BOX_H[2] + 0.028], 0.17)
  const bands = smin(smax(shell, Math.abs(x) - 0.085, 0.025), smax(shell, Math.abs(z) - 0.085, 0.025), 0.03)
  // 나비 리본: 통통한 고리 두 개 + 매듭 + 늘어진 꼬리 두 가닥
  let bow = sdEllipsoidRotZ(x, y, z, [-0.17, 0.92, 0], [0.19, 0.14, 0.09], 0.5)
  bow = smin(bow, sdEllipsoidRotZ(x, y, z, [0.17, 0.92, 0], [0.19, 0.14, 0.09], -0.5), 0.05)
  bow = smin(bow, sdSphere(x, y, z, [0, 0.85, 0], 0.075), 0.05)
  bow = smin(bow, sdRoundCone(x, y, z, [0.03, 0.83, 0.05], [0.17, 0.8, 0.34], 0.045, 0.035), 0.03)
  bow = smin(bow, sdRoundCone(x, y, z, [-0.03, 0.83, 0.05], [-0.14, 0.8, 0.36], 0.045, 0.035), 0.03)
  return { box, ribbon: smin(bands, bow, 0.05) }
}

const cache = new Map<string, BufferGeometry>()
const tmp = new Color()

export function giftGeometry(color: string, ribbon: string) {
  const key = `${color}|${ribbon}`
  let g = cache.get(key)
  if (g) return g
  g = buildGeometry(
    (x, y, z) => {
      const p = parts(x, y, z)
      return smin(p.box, p.ribbon, 0.025)
    },
    { min: [-0.6, -0.02, -0.6], max: [0.6, 1.06, 0.6] },
    0.018,
    (x, y, z, _nx, ny, _nz, out) => {
      const p = parts(x, y, z)
      // 리본과 상자 경계는 살짝 섞어서 바느질 자국처럼
      const t = smoothstep(-0.012, 0.012, p.box - p.ribbon)
      out.set(color).lerp(tmp.set('#ffffff'), smoothstep(0.6, 1, ny) * 0.12)
      return out.lerp(tmp.set(ribbon), t)
    },
  )
  cache.set(key, g)
  return g
}
