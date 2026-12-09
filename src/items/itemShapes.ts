import { ExtrudeGeometry, Shape } from 'three'
import type { ItemId } from '../game/items'

/** 머리 위에 쌓을 때 쓰는 높이 */
export const ITEM_HEIGHT: Record<ItemId, number> = {
  strawberry: 0.44,
  chocolate: 0.14,
  cream: 0.43,
  blueberry: 0.28,
  lights: 0.15,
  star: 0.15,
  ornaments: 0.27,
  cocoa: 0.37,
  milk: 0.43,
  marshmallow: 0.32,
}

/** 통통한 펠트 별 모양 (트리 꼭대기에도 써요) */
export function starGeometry(outer = 0.24, inner = 0.11) {
  const s = new Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = Math.PI / 2 + (i * Math.PI) / 5
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  const g = new ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4 })
  g.translate(0, 0, -0.02)
  return g
}
