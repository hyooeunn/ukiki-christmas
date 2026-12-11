import { useGame } from '../game/store'
import { sfx, startMusic } from './sound'

/** 게임 상태가 바뀔 때마다 알맞은 소리를 톡톡 — 한 번만 설치해요 */
let installed = false
export function installSoundHooks() {
  if (installed || typeof window === 'undefined') return
  installed = true

  useGame.subscribe((g, p) => {
    if (g.started && !p.started) startMusic()
    // 이어하기로 불러올 때처럼 시작 전 변화는 조용히
    if (!p.started) return
    if (g.snowFinds.length > p.snowFinds.length) sfx.pickup()
    // 계산하면 짤랑, 알바로 벌어도 짤랑
    if (g.coins !== p.coins) sfx.coin()
    const done = (a: unknown, b: unknown) => a !== null && b === null
    if (done(g.cake, p.cake) || done(g.tree, p.tree) || done(g.cocoa, p.cocoa) || done(g.snowman.deco, p.snowman.deco)) sfx.success()
    if (g.treeLit && !p.treeLit) sfx.sparkle()
    if (g.monkeyLine && g.monkeyLine !== p.monkeyLine) sfx.pop()
    if (g.party && !p.party) sfx.doorbell()
    // 눈덩이를 내려놓으면 쿵
    if ((g.snowman.base !== null && p.snowman.base === null) || (g.snowman.head !== null && p.snowman.head === null)) sfx.thump()
    if (g.shoppingDone && !p.shoppingDone) sfx.success()
  })

  // 단추는 누를 때 톡
  window.addEventListener(
    'click',
    (e) => {
      if ((e.target as HTMLElement | null)?.closest?.('button')) sfx.click()
    },
    { capture: true },
  )
}
