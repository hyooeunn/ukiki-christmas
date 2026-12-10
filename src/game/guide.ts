import { FIND_INFO, type SnowFind } from './snowman'
import type { GameState } from './store'

/**
 * 🧭 길 찾기 — 지금 할 일 / 아직 못 찾은 물건 쪽으로 화살표를 띄워요.
 * [G]를 누를 때마다 다음 목적지, 마지막 다음엔 꺼져요.
 */

export type GuideTarget = { id: string; label: string; x: number; z: number }

const FIND_SPOT: Record<SnowFind, string> = {
  carrot: 'find-carrot',
  scarf: 'find-scarf-hat',
  hat: 'find-scarf-hat',
  buttons: 'find-buttons',
  branches: 'find-branches',
}

type GuideState = Pick<
  GameState,
  'interactables' | 'phase' | 'phoneRead' | 'shoppingDone' | 'cake' | 'tree' | 'rolling' | 'snowman' | 'snowFinds' | 'job' | 'cocoa' | 'inventory'
>

export function guideTargets(g: GuideState, from: { x: number; z: number }): GuideTarget[] {
  const out: GuideTarget[] = []
  const add = (id: string, label: string) => {
    const it = g.interactables[id]
    if (!it || out.some((o) => o.id === id)) return
    out.push({ id, label, x: it.position[0], z: it.position[2] })
  }
  const missingFinds = () => {
    const spots: { id: string; label: string; d: number }[] = []
    for (const f of Object.keys(FIND_SPOT) as SnowFind[]) {
      if (g.snowFinds.includes(f)) continue
      const id = FIND_SPOT[f]
      const it = g.interactables[id]
      if (!it) continue
      const label = `${FIND_INFO[f].emoji} ${FIND_INFO[f].name} · ${FIND_INFO[f].where}`
      const same = spots.find((s) => s.id === id)
      if (same) same.label = '🧣🧶 목도리·털모자 · 옷장'
      else spots.push({ id, label, d: Math.hypot(it.position[0] - from.x, it.position[2] - from.z) })
    }
    spots.sort((a, b) => a.d - b.d).forEach((s) => add(s.id, s.label))
  }

  // 눈덩이를 굴리는 중이면 눈사람 자리부터
  if (g.rolling !== null) add('snowman', '⛄ 눈사람 자리')
  // 눈사람을 다 쌓았는데 장식이 덜 모였으면 가까운 곳부터
  if (g.snowman.head !== null) missingFinds()

  // 오늘 할 일
  if (g.phase === 'shopping' || (!g.shoppingDone && g.phoneRead)) add('shelf-cake', '🛒 마트')
  if (g.phase === 'cake' && !g.cake) add('kitchen', '🍰 부엌')
  if (g.phase === 'decorate' && !g.tree) add('tree', '🎄 거실 트리')
  if (!g.cocoa && g.inventory.includes('cocoa')) add('stove', '☕ 전기 포트 (코코아)')
  if (!g.job && g.phase !== 'morning') add('job', '☃️ 알바 게시판')
  if (g.snowman.base === null || g.snowman.head === null) add('snowman', '⛄ 눈사람 자리')
  missingFinds()
  return out
}
