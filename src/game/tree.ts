import type { ItemId } from './items'

/** 🎄 트리 꾸미기 결과 — 좌표는 트리 바닥 가운데 기준 */

export type Ornament = { x: number; y: number; z: number; color: string }

export type TreeResult = {
  /** 전구 줄 — 점들 [x,y,z, …] */
  strands: number[][]
  ornaments: Ornament[]
  star: boolean
}

export const ORNAMENT_COLORS = ['#e0393e', '#f2c14e', '#5d8fb8', '#f4a6b8', '#f3f1ea'] as const
/** 오너먼트 상자 하나에 든 공 */
export const ORNAMENT_STOCK = 14
/** 전구 한 묶음 길이 */
export const LIGHT_LENGTH = 16
/** 꼭대기 (별 꽂는 자리) */
export const TREE_TOP = 3.38
export const TREE_DECO_ITEMS: ItemId[] = ['lights', 'ornaments', 'star']

export const emptyTree = (): TreeResult => ({ strands: [], ornaments: [], star: false })
