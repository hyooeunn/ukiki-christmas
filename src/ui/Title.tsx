import { useEffect, useState } from 'react'
import { todayTasks } from '../game/guide'
import { continueGame, newGame, readSave } from '../game/save'
import { formatClock, useGame } from '../game/store'

/**
 * 🎄 시작 화면
 * 뒤에선 해 질 녘 집 앞마당이 천천히 흔들리며 보이고,
 * [시작하기]를 누르면 화면이 스르르 걷히면서 몽숭이가 퐁 등장해요.
 */

const FRIENDS = [
  { id: 'momo', name: '모모' },
  { id: 'gomi', name: '곰이' },
  { id: 'monsoong', name: '몽숭이' },
  { id: 'ppiyak', name: '삐약이' },
  { id: 'peng', name: '펭' },
]

const CONTROLS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], '움직이기'],
  [['Shift'], '달리기'],
  [['E'], '말 걸기 · 줍기'],
  [['Tab'], '단톡방 폰'],
  [['I'], '가방'],
]

export function Title() {
  const started = useGame((s) => s.started)
  const [gone, setGone] = useState(started)
  const [help, setHelp] = useState(false)
  // 💾 저장해 둔 판이 있으면 [이어하기]
  const [save] = useState(() => readSave())
  const saveInfo = save && {
    clock: formatClock(save.minutes),
    done: todayTasks(save as unknown as Parameters<typeof todayTasks>[0]).filter((t) => t.done).length,
  }
  const start = save ? continueGame : newGame

  useEffect(() => {
    if (started) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        // 아직 로딩 중이면 기다려요
        if (document.querySelector('.loading:not(.leaving)')) return
        start()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, start])

  // 걷히는 애니메이션이 끝나면 아예 치워요
  useEffect(() => {
    if (!started) return
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [started])

  if (gone) return null

  return (
    <div className={`title${started ? ' leaving' : ''}`}>
      <div className="title-top">
        <span className="felt title-date">12월 25일 · 두근두근 파티 준비</span>
        <h1 className="title-logo" aria-label="우끼끼 크리스마스">
          <span className="line1">우끼끼</span>
          <span className="line2">크리스마스</span>
        </h1>
        <p className="title-en">Ukiki Christmas</p>
      </div>

      <div className="title-bottom">
        <ul className="title-friends">
          {FRIENDS.map((f, i) => (
            <li key={f.id} className={f.id === 'monsoong' ? 'me' : ''} style={{ animationDelay: `${i * 0.18}s` }}>
              <span className="felt face">
                <img src={`/avatars/${f.id}.png`} alt="" />
              </span>
              <span className="name">{f.name}</span>
            </li>
          ))}
        </ul>

        <div className="title-actions">
          {saveInfo ? (
            <>
              <button className="felt cake-btn go title-start" onClick={continueGame}>
                이어하기 <kbd>Enter</kbd>
                <small>
                  {saveInfo.clock} · 할 일 {saveInfo.done}/5
                </small>
              </button>
              <button className="felt cake-btn soft" onClick={newGame}>
                새로 시작
              </button>
            </>
          ) : (
            <button className="felt cake-btn go title-start" onClick={newGame}>
              시작하기 <kbd>Enter</kbd>
            </button>
          )}
          <button className="felt cake-btn soft" onClick={() => setHelp((h) => !h)}>
            조작법
          </button>
        </div>

        {help && (
          <div className="felt title-help">
            {CONTROLS.map(([keys, label]) => (
              <div key={label}>
                <span>
                  {keys.map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </span>
                {label}
              </div>
            ))}
            <p>친구들이 오는 저녁 7시까지 케이크를 굽고 트리를 꾸며 줘!</p>
          </div>
        )}
      </div>
    </div>
  )
}
