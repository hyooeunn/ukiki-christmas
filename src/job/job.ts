/**
 * ☃️ 눈 치우기 알바 — 마당 눈더미를 치우면 코인!
 * 한 번에 40초, 게임 속 1시간이 흘러요.
 */
export const JOB_SECONDS = 40
export const JOB_MINUTES = 60
export const PILE_COIN = 3
export const GOLD_COIN = 8
/** 하루에 할 수 있는 횟수 */
export const JOB_MAX = 3

/** 눈더미가 생기는 마당 범위 */
export const YARD = { x0: -8.4, x1: 8.4, z0: -12.6, z1: -7.3 }
/** 알바 게시판 자리 */
export const JOB_BOARD: [number, number, number] = [5.8, 0, -11.4]
/** 눈사람·썰매·선물·현관 앞·게시판은 피해서 */
export const YARD_AVOID: { x: number; z: number; r: number }[] = [
  { x: -5, z: -10, r: 1.4 },
  { x: 0, z: -6.8, r: 1.3 },
  { x: -3.4, z: -10.8, r: 1.1 },
  { x: -6.5, z: -11, r: 0.9 },
  { x: 4.6, z: -9.4, r: 0.9 },
  { x: 2.1, z: -12.6, r: 0.8 },
  { x: JOB_BOARD[0], z: JOB_BOARD[2], r: 1.3 },
  { x: -7.6, z: -8.3, r: 0.9 },
]

export type JobState = { endsAt: number; earned: number; cleared: number }
