import { useSyncExternalStore } from 'react'
import { isMuted, setMuted, subscribeMute, unlockAudio } from '../audio/sound'

/** 🔔 소리 켜기/끄기 단추 */
export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMute, isMuted)
  return (
    <button
      className={`felt sound-toggle${muted ? ' off' : ''}`}
      onClick={(e) => {
        e.currentTarget.blur()
        unlockAudio()
        setMuted(!muted)
      }}
      aria-label={muted ? '소리 켜기' : '소리 끄기'}
      title={muted ? '소리 켜기' : '소리 끄기'}
    >
      {muted ? '🔕' : '🔔'}
    </button>
  )
}
