/** 🍓 과일 손질 — 씻기 → (딸기) 꼭지 따고 반 자르기 */

export type WashFruit = {
  kind: 'strawberry' | 'blueberry'
  x: number
  z: number
  tilt: number
}

/** 딸기 4알 → 반쪽 8개 = 토핑 딸기 8 */
export const STRAWBERRY_COUNT = 4

export function makeWashFruits(strawberry: boolean, blueberry: boolean): WashFruit[] {
  const out: WashFruit[] = []
  if (strawberry)
    for (let i = 0; i < STRAWBERRY_COUNT; i++) {
      const a = (i / STRAWBERRY_COUNT) * Math.PI * 2 + 0.4
      out.push({
        kind: 'strawberry',
        x: Math.cos(a) * 0.27,
        z: Math.sin(a) * 0.27,
        tilt: a,
      })
    }
  if (blueberry)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.1
      const r = strawberry ? (i % 2 ? 0.43 : 0.08) : 0.12 + (i % 2) * 0.22
      out.push({
        kind: 'blueberry',
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        tilt: a * 2,
      })
    }
  return out
}

/** 딸기 손질 단계: 0 통딸기 → 1 꼭지 딴 딸기 → 2 반 자름 */
export type CutState = 0 | 1 | 2

/** 도마 위 딸기 자리 */
export const CUT_X = [-0.39, -0.13, 0.13, 0.39]
