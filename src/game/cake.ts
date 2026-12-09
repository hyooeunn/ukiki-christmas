import type { ItemId } from './items'

/** 🍰 케이크 만들기 결과 — 파티 때 친구들이 보고 반응해요 */

export type ToppingId = 'strawberry' | 'chocolate' | 'blueberry'

/** y: 놓인 높이(크림 송이 위에 올리면 더 높아요), lay: 눕혀 놓기 */
export type Topping = { id: ToppingId; x: number; y?: number; z: number; rot: number; lay?: boolean }

/** 짤주머니로 짠 크림 한 송이 */
export type Dollop = { x: number; y: number; z: number; s: number; rot: number }

export type BakeGrade = 'raw' | 'good' | 'perfect' | 'burnt'

export type CakeResult = {
  /** 0~1 굽기 진행도 (색·부풂) */
  bake: number
  grade: BakeGrade
  /** 크림 덮인 정도 0~1, 생크림이 없으면 null */
  cream: number | null
  /** 크림 칠한 자리 (식탁 위 케이크를 똑같이 그리기 위해) */
  coverSide: number[]
  coverTop: number[]
  /** 짤주머니로 짠 크림 */
  dollops?: Dollop[]
  /** 쭉 짠 크림 줄 — 점들 [x,y,z, x,y,z, …] */
  strokes?: number[][]
  toppings: Topping[]
}

export const CREAM_SLOTS = 24

/** 굽기 진행도 → 등급. 0.55~0.75가 노릇노릇 딱 좋아요 */
export function bakeGrade(t: number): BakeGrade {
  if (t < 0.35) return 'raw'
  if (t < 0.55) return 'good'
  if (t < 0.76) return 'perfect'
  if (t < 0.88) return 'good'
  return 'burnt'
}

export const BAKE_ZONES: { from: number; to: number; grade: BakeGrade }[] = [
  { from: 0, to: 0.35, grade: 'raw' },
  { from: 0.35, to: 0.55, grade: 'good' },
  { from: 0.55, to: 0.76, grade: 'perfect' },
  { from: 0.76, to: 0.88, grade: 'good' },
  { from: 0.88, to: 1, grade: 'burnt' },
]

/** 짤주머니 하나에 든 크림 양 — 송이 하나 = 1, 줄은 0.2 길이마다 1 */
export const PIPE_CREAM = 32
const STROKE_UNIT = 0.2

export function ropeLength(pts: number[]) {
  let len = 0
  for (let i = 3; i < pts.length; i += 3) len += Math.hypot(pts[i] - pts[i - 3], pts[i + 1] - pts[i - 2], pts[i + 2] - pts[i - 1])
  return len
}

export function creamUsed(dollops: Dollop[], strokes: number[][]) {
  return dollops.length + strokes.reduce((a, s) => a + ropeLength(s), 0) / STROKE_UNIT
}

/** 산 물건 하나로 올릴 수 있는 토핑 개수 */
export const TOPPING_STOCK: Record<ToppingId, number> = { strawberry: 8, chocolate: 6, blueberry: 14 }

export const TOPPING_IDS: ToppingId[] = ['strawberry', 'chocolate', 'blueberry']

/** 케이크에 쓰여서 머리 위에서 사라지는 재료 */
export const CAKE_INGREDIENTS: ItemId[] = ['cream', 'strawberry', 'chocolate', 'blueberry']
