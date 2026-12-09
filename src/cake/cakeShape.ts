import { Color } from 'three'
import { smoothstep } from '../sdf/sdf'

/** 케이크 윗면 높이 (반지름 0.5 기준) */
export const CAKE_TOP = 0.37

const PALE = new Color('#f4dfae')
const GOLD = new Color('#dca05a')
const BURNT = new Color('#6b4128')
/** 굽기 진행도 → 스펀지 색 */
export function spongeColor(t: number, out = new Color()) {
  if (t < 0.65) return out.copy(PALE).lerp(GOLD, smoothstep(0.1, 0.65, t))
  return out.copy(GOLD).lerp(BURNT, smoothstep(0.7, 1, t))
}
