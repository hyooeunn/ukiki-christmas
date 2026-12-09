import { Color, MeshStandardMaterial, Vector3 } from 'three'

/**
 * 시간대별 하늘·햇빛 키프레임.
 * 오전 9시 맑은 아침 → 오후 → 4시 금빛 → 5시 반 노을 → 7시 파티 밤.
 */

type Keyframe = {
  at: number
  sky: string
  sun: string
  sunIntensity: number
  sunPos: [number, number, number]
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  /** 0 = 낮, 1 = 밤 (가로등·실내등 밝기) */
  night: number
}

const KEYS: Keyframe[] = [
  { at: 9 * 60, sky: '#dfeaf3', sun: '#fff0dc', sunIntensity: 2.1, sunPos: [8, 16, 10], hemiSky: '#fff6ec', hemiGround: '#c3d2df', hemiIntensity: 1.5, night: 0 },
  { at: 13 * 60, sky: '#d6e8f6', sun: '#fff7ec', sunIntensity: 2.3, sunPos: [2, 20, 8], hemiSky: '#fffaf2', hemiGround: '#c8d6e2', hemiIntensity: 1.6, night: 0 },
  { at: 16 * 60, sky: '#f1dcc6', sun: '#ffd6a0', sunIntensity: 2.0, sunPos: [-8, 12, 8], hemiSky: '#ffe8d0', hemiGround: '#c6c6d6', hemiIntensity: 1.35, night: 0 },
  { at: 17.5 * 60, sky: '#f0b48e', sun: '#ff9563', sunIntensity: 1.5, sunPos: [-13, 6, 6], hemiSky: '#ffcfae', hemiGround: '#a7aecb', hemiIntensity: 1.05, night: 0.35 },
  { at: 18.4 * 60, sky: '#6d5f92', sun: '#b993c6', sunIntensity: 0.7, sunPos: [-12, 8, 4], hemiSky: '#9c8ac4', hemiGround: '#3f4468', hemiIntensity: 0.7, night: 0.75 },
  { at: 19 * 60, sky: '#232b4a', sun: '#8ea4e0', sunIntensity: 0.45, sunPos: [-6, 14, 6], hemiSky: '#5a6aa6', hemiGround: '#1d2240', hemiIntensity: 0.5, night: 1 },
]

export type Sky = {
  sky: Color
  sun: Color
  sunIntensity: number
  sunPos: Vector3
  hemiSky: Color
  hemiGround: Color
  hemiIntensity: number
  night: number
}

export function createSky(): Sky {
  return {
    sky: new Color(),
    sun: new Color(),
    sunIntensity: 0,
    sunPos: new Vector3(),
    hemiSky: new Color(),
    hemiGround: new Color(),
    hemiIntensity: 0,
    night: 0,
  }
}

const ca = new Color()
const cb = new Color()

/** 시각(분)에 해당하는 하늘 상태를 out에 채워요 */
export function sampleSky(minutes: number, out: Sky) {
  let i = 0
  while (i < KEYS.length - 2 && minutes > KEYS[i + 1].at) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const raw = Math.min(Math.max((minutes - a.at) / (b.at - a.at), 0), 1)
  const t = raw * raw * (3 - 2 * raw)
  const mix = (x: string, y: string, target: Color) => target.copy(ca.set(x)).lerp(cb.set(y), t)
  mix(a.sky, b.sky, out.sky)
  mix(a.sun, b.sun, out.sun)
  mix(a.hemiSky, b.hemiSky, out.hemiSky)
  mix(a.hemiGround, b.hemiGround, out.hemiGround)
  out.sunIntensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * t
  out.hemiIntensity = a.hemiIntensity + (b.hemiIntensity - a.hemiIntensity) * t
  out.night = a.night + (b.night - a.night) * t
  out.sunPos.set(...a.sunPos).lerp(new Vector3(...b.sunPos), t)
  return out
}

/** 가로등 전구 — 밤이 되면 Lights가 밝기를 올려요 */
export const lampBulbMaterial = new MeshStandardMaterial({
  color: '#fff1c9',
  emissive: '#ffd98a',
  emissiveIntensity: 0.3,
  roughness: 0.6,
})

/** 낮엔 은은하고 밤엔 환하게 빛나는 재질 (창문, 가랜드 전구 등) — Lights가 매 프레임 밝기를 맞춰요 */
/** 지금 밤 정도 0~1 (Lights가 매 프레임 적어 둬요) */
export const skyNight = { value: 0 }

type Glow = { material: MeshStandardMaterial; day: number; night: number }
export const glows: Glow[] = []
const glowCache = new Map<string, MeshStandardMaterial>()

export function glowMaterial(color: string, day = 0.25, night = 1.8) {
  const key = `${color}|${day}|${night}`
  let material = glowCache.get(key)
  if (!material) {
    material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: day, roughness: 0.55 })
    glowCache.set(key, material)
    glows.push({ material, day, night })
  }
  return material
}
