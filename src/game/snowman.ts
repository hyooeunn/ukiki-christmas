/**
 * ⛄ 눈사람 만들기
 * ① 마당 눈사람 자리에서 눈덩이를 굴려 몸통 → 머리
 * ② 집 안에서 장식 찾기 (냉장고 당근, 옷장 목도리·모자, 책상 단추, 마당 나뭇가지)
 * ③ 꾸미기 화면에서 붙이기
 */

export type SnowFind = 'carrot' | 'buttons' | 'scarf' | 'hat' | 'branches'
export type SnowPartKind = 'carrot' | 'coal' | 'branch'

/** 붙인 장식 — 눈사람 바닥 가운데 기준, dir은 몸에서 바깥으로 향하는 방향 */
export type SnowPart = { kind: SnowPartKind; x: number; y: number; z: number; dx: number; dy: number; dz: number; spin: number }

export type SnowDeco = { parts: SnowPart[]; scarf: string | null; hat: boolean }

export type SnowmanState = { base: number | null; head: number | null; deco: SnowDeco | null }

export const SNOWMAN_SPOT: [number, number, number] = [-5, 0, -10]
export const BALL_START = 0.18
export const BALL_MAX = 0.75
/** 몸통이 이만큼은 돼야 쌓을 수 있어요 */
export const BASE_MIN = 0.42
export const HEAD_MIN = 0.26

export const FIND_INFO: Record<SnowFind, { name: string; emoji: string; where: string }> = {
  carrot: { name: '당근', emoji: '🥕', where: '냉장고' },
  buttons: { name: '까만 단추', emoji: '⚫', where: '책상 서랍' },
  scarf: { name: '목도리', emoji: '🧣', where: '옷장' },
  hat: { name: '털모자', emoji: '🧶', where: '옷장' },
  branches: { name: '나뭇가지', emoji: '🌿', where: '마당 나무 밑' },
}

/** 장식마다 붙일 수 있는 개수 */
export const PART_STOCK: Record<SnowPartKind, number> = { carrot: 1, coal: 8, branch: 2 }
export const PART_FROM: Record<SnowPartKind, SnowFind> = { carrot: 'carrot', coal: 'buttons', branch: 'branches' }
export const SCARF_COLORS = ['#d65a4f', '#5d8fb8', '#f2c14e', '#7fb88e'] as const

/** 몸통·머리 중심 높이 */
export function snowmanLayout(base: number, head: number) {
  const baseY = base * 0.9
  const neckY = baseY + base * 0.82
  const headY = neckY + head * 0.82
  return { baseY, neckY, headY, top: headY + head }
}

export const emptyDeco = (): SnowDeco => ({ parts: [], scarf: null, hat: false })
