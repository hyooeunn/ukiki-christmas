import { todayTasks } from './guide'
import { useGame } from './store'

/**
 * 🕰️ 작은 사건들 — 시간이 흐르거나 일이 끝날 때 몽숭이·점원이 한마디씩.
 */

/** 점원 냥이 머리 위 (말풍선 자리) */
export const CLERK_HEAD: [number, number, number] = [5.2, 2.5, -22.5]

const CLERK_LINES = [
  '어서 오라냥! 오늘은 크리스마스라 다 반짝반짝하다냥 ✨',
  '딸기는 오늘 아침에 막 들어왔다냥 🍓',
  '트리엔 전구가 제일 잘 팔린다냥. 반짝반짝 💡',
  '코코아엔 마시멜로를 동동 띄워야 맛있다냥 ☕',
  '별은 하나밖에 안 남았다냥! 서두르라냥 ⭐',
  '돈이 모자라면 마당 눈 치우기 알바도 있다냥 ❄️',
]
let clerkI = 0
export function clerkTalk() {
  const g = useGame.getState()
  const line = g.shoppingDone && clerkI > 1 ? '또 왔냐냥? 파티 준비 잘 되고 있냥? 🎄' : CLERK_LINES[clerkI % CLERK_LINES.length]
  clerkI++
  g.sayNpc(line, CLERK_HEAD)
}

let installed = false
export function installGameEvents() {
  if (installed) return
  installed = true
  useGame.subscribe((g, p) => {
    if (!g.started || !p.started || g.party) return
    // 🛒 장보기 끝
    if (g.shoppingDone && !p.shoppingDone) {
      g.sayNpc('고맙다냥! 메리 크리스마스다냥 🎄', CLERK_HEAD)
      setTimeout(() => useGame.getState().sayMonkey('장보기 끝! 이제 집에 가서 하나씩 해 볼까? 🏠'), 1600)
    }
    // 🕔 오후 5시
    if (p.minutes < 17 * 60 && g.minutes >= 17 * 60) {
      const left = todayTasks(g).filter((t) => !t.done).length
      g.sayMonkey(left > 0 ? `벌써 5시?! 얼른 서둘러야겠다! 💦 (할 일 ${left}개 남음)` : '벌써 5시네~ 준비는 다 했으니 느긋하게 기다려야지 ☺️')
    }
    // 🕡 6시 반: 곧 친구들이 와요
    if (p.minutes < 18 * 60 + 30 && g.minutes >= 18 * 60 + 30) {
      g.showToast('🕡 곧 친구들이 와요! 30분 남았어')
      setTimeout(() => useGame.getState().sayMonkey('곧 친구들 온다! 두근두근 💓'), 900)
    }
  })
}
