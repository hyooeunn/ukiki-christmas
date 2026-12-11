import { useEffect, useRef, useState } from 'react'
import { formatClock, useGame, type Phase } from '../game/store'
import { todayTasks } from '../game/guide'
import { GuideChip } from './Guide'
import { SoundToggle } from './SoundToggle'

const OBJECTIVE: Record<Phase, string> = {
  morning: '📱 단톡방을 확인하자 (Tab)',
  shopping: '마트에서 재료와 장식을 사 오자',
  cake: '부엌에서 케이크를 만들자',
  decorate: '트리와 방을 꾸미자',
  party: '친구들을 맞이하자!',
  ending: '메리 크리스마스!',
}

/** 시각이 바뀌면 숫자가 휘리릭 넘어가요 */
function useAnimatedMinutes(target: number) {
  const [shown, setShown] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    const start = performance.now()
    const begin = from.current
    const duration = Math.min(1800, 300 + Math.abs(target - begin) * 4)
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      const value = Math.round(begin + (target - begin) * eased)
      from.current = value
      setShown(value)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return { shown, changing: shown !== target }
}

export function HUD() {
  const minutes = useGame((s) => s.minutes)
  const clock = useAnimatedMinutes(minutes)
  const coins = useGame((s) => s.coins)
  const phase = useGame((s) => s.phase)
  const toast = useGame((s) => s.toast)
  const phoneRead = useGame((s) => s.phoneRead)
  const objective = OBJECTIVE[phase]

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="felt objective">
          <span className="pompom" />
          <span className="label">오늘 할 일</span>
          {phoneRead && phase !== 'party' && phase !== 'ending' ? <TaskList /> : objective}
          <GuideChip />
        </div>
        <div className="hud-right">
          <SoundToggle />
          <div className={`felt dark clock${clock.changing ? ' ticking' : ''}`}>
          <span className="date">12월 25일 🎄</span>
          <strong>{formatClock(clock.shown)}</strong>
          <span className="coins">🪙 {coins}</span>
          </div>
        </div>
      </div>

      <JobTimer />

      {toast && (
        <div key={toast.id} className="felt toast">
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
        <span>
          <kbd>Tab</kbd> 폰
        </span>
        <span>
          <kbd>I</kbd> 가방
        </span>
      </div>
    </div>
  )
}

/** ☃️ 알바 중이면 위쪽 가운데에 남은 시간과 번 코인 */
function JobTimer() {
  const job = useGame((s) => s.job)
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!job) return
    const t = setInterval(() => setNow(performance.now()), 200)
    return () => clearInterval(t)
  }, [job])
  if (!job) return null
  const left = Math.max(0, Math.ceil((job.endsAt - now) / 1000))
  return (
    <div className={`felt job-timer${left <= 5 ? ' hurry' : ''}`}>
      <span>☃️ 눈 치우기</span>
      <b>{left}초</b>
      <span key={job.earned} className="earned">
        🪙 +{job.earned}
      </span>
    </div>
  )
}

/** ✅ 오늘 할 일 체크리스트 — 옆의 [가이드]를 누르면 그쪽으로 화살표 */
function TaskList() {
  const g = useGame()
  const tasks = todayTasks(g)
  const left = tasks.filter((t) => !t.done).length
  return (
    <>
      <ul className="tasks">
        {tasks.map((t) => {
          const on = g.guideTask === t.id
          return (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <span className="check">{t.done ? '✓' : ''}</span>
              <span className="name">{t.label}</span>
              {!t.done && (
                <button className={`guide-btn${on ? ' on' : ''}`} onClick={(e) => {
                  e.currentTarget.blur()
                  if (on) g.stopGuide()
                  else g.setGuideTask(t.id)
                }}>
                  {on ? '안내 중 ✕' : '가이드 보기'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      <p className="tasks-foot">{left === 0 ? '준비 끝! 🕖 7시에 친구들이 와' : '🕖 7시에 친구들이 와요'}</p>
    </>
  )
}
