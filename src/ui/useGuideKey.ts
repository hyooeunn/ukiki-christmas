import { useEffect } from 'react'
import { guideTargets } from '../game/guide'
import { isUiOpen, useGame } from '../game/store'
import { playerPos } from '../player/playerPos'

/** G 키 */
export function useGuideKey() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyG' || e.repeat) return
      const g = useGame.getState()
      if (!g.started || isUiOpen(g)) return
      if (g.guideTask) return g.stopGuide()
      const list = guideTargets(g, playerPos)
      if (list.length === 0) return g.showToast('🧭 지금은 갈 곳이 없어!')
      g.nextGuide(list.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

