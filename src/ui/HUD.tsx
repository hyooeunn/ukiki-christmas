import { formatClock, useGame, type Phase } from '../game/store'

const OBJECTIVE: Record<Phase, string> = {
  morning: '폰을 확인하고 파티 준비를 시작하자',
  shopping: '마트에서 재료와 장식을 사 오자',
  cake: '부엌에서 케이크를 만들자',
  decorate: '트리와 방을 꾸미자',
  party: '친구들을 맞이하자!',
  ending: '메리 크리스마스!',
}

export function HUD() {
  const minutes = useGame((s) => s.minutes)
  const coins = useGame((s) => s.coins)
  const phase = useGame((s) => s.phase)
  const toast = useGame((s) => s.toast)

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="card objective">
          <span className="label">오늘 할 일</span>
          {OBJECTIVE[phase]}
        </div>
        <div className="card clock">
          <span className="date">12월 25일 🎄</span>
          <strong>{formatClock(minutes)}</strong>
          <span className="coins">🪙 {coins}</span>
        </div>
      </div>

      {toast && (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      )}

      <div className="help">
        <span>
          <kbd>W</kbd>
          <kbd>A</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd> 이동
        </span>
        <span>
          <kbd>Shift</kbd> 달리기
        </span>
        <span>
          <kbd>E</kbd> 상호작용
        </span>
      </div>
    </div>
  )
}
