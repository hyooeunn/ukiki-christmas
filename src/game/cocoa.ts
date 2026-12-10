/**
 * ☕ 코코아 만들기
 * ① 물 끓이기: 전기 포트를 누르고 있으면 데워지고, 보글보글 구간을 유지 (너무 끓이면 넘침)
 * ② 물 따르기: 머그 다섯 잔에 선까지 (넘치면 흘러요)
 * ③ 가루 타기: 잔마다 코코아 가루 한 스푼 → 빙글빙글 저어 녹이기
 * ④ 마시멜로 동동 (샀을 때만)
 */

export type CocoaResult = {
  /** 우유를 조금 넣었는지 (샀으면 더 부드러운 색) */
  milk: boolean
  /** 끓어 넘친 횟수 */
  spills: number
  /** 머그마다 채운 양 0~1.2 (0.8이 딱 좋아요) */
  mugs: number[]
  /** 머그마다 마시멜로 개수 */
  marshmallows: number[]
  /** 머그마다 가루가 얼마나 잘 풀렸는지 0~1 */
  mix?: number[]
}

export const MUG_COUNT = 5
export const MUG_COLORS = ['#e9a7a0', '#f5d06b', '#a9cfe6', '#9fd3b0', '#f3f1ea']
/** 머그에 딱 좋은 높이 */
export const FILL_GOAL = 0.8
export const MARSH_PER_MUG = 4
/** 물 끓이기: 보글보글 구간 */
export const HEAT_ZONE = { lo: 0.62, hi: 0.88 }
/** 이만큼(초) 보글보글 유지하면 다 끓어요 */
export const HEAT_SECONDS = 2.5
/** 한 잔을 다 녹이려면 이만큼 빙글빙글 */
export const STIR_TURNS = 2
export const COCOA_ITEMS = ['cocoa', 'milk', 'marshmallow'] as const

/** 잔마다 얼마나 잘 따랐는지 0~1 */
export const pourScore = (fill: number) => Math.max(0, 1 - Math.abs(fill - FILL_GOAL) / 0.45)
