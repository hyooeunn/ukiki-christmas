/**
 * ☕ 코코아 만들기
 * ① 데우기: 누르고 있으면 불이 세지고, 따뜻한 구간을 유지해야 해요 (너무 뜨거우면 끓어 넘침)
 * ② 섞기: 코코아 가루 세 스푼 → 빙글빙글 젓기
 * ③ 따르기: 머그 다섯 잔에 선까지 (넘치면 흘러요)
 * ④ 마시멜로 동동 (샀을 때만)
 */

export type CocoaResult = {
  /** 우유로 끓였는지 (없으면 물) */
  milk: boolean
  /** 끓어 넘친 횟수 */
  spills: number
  /** 머그마다 채운 양 0~1.2 (0.8이 딱 좋아요) */
  mugs: number[]
  /** 머그마다 마시멜로 개수 */
  marshmallows: number[]
}

export const MUG_COUNT = 5
export const MUG_COLORS = ['#e9a7a0', '#f5d06b', '#a9cfe6', '#9fd3b0', '#f3f1ea']
/** 머그에 딱 좋은 높이 */
export const FILL_GOAL = 0.8
export const MARSH_PER_MUG = 4
/** 데우기: 따뜻한 구간 */
export const HEAT_ZONE = { lo: 0.55, hi: 0.82 }
/** 이만큼(초) 따뜻하게 유지하면 다 데워져요 */
export const HEAT_SECONDS = 3
export const COCOA_SCOOPS = 3
export const COCOA_ITEMS = ['cocoa', 'milk', 'marshmallow'] as const

/** 잔마다 얼마나 잘 따랐는지 0~1 */
export const pourScore = (fill: number) => Math.max(0, 1 - Math.abs(fill - FILL_GOAL) / 0.45)
