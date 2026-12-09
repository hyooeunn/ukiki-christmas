import { useGame } from '../game/store'
import { intro } from '../player/introState'

/**
 * 개발용 단축키 (npm run dev 에서만)
 *  [ / ] : 시간 1시간 뒤로 / 앞으로
 *  P     : 몽숭이 등장 연출 다시 보기
 * 콘솔에서 window.__game.getState() 로 상태도 볼 수 있어요.
 */
export function installDevKeys() {
  ;(window as unknown as { __game: typeof useGame; __intro: typeof intro }).__game = useGame
  ;(window as unknown as { __intro: typeof intro }).__intro = intro
  window.addEventListener('keydown', (e) => {
    const { minutes, setMinutes } = useGame.getState()
    if (e.code === 'BracketRight') setMinutes(minutes + 60)
    if (e.code === 'BracketLeft') setMinutes(minutes - 60)
    if (e.code === 'KeyP') intro.replay()
  })
}
