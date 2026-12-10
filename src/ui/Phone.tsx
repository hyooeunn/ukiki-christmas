import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  FRIEND_BY_ID,
  FRIENDS,
  MORNING_CHAT,
  MORNING_REPLY,
  type ChatMessage,
  type FriendId,
} from '../game/friendsData'
import { useGame } from '../game/store'

const TYPING_MS = 850
const GAP_MS = 250

/**
 * 📱 단톡방.
 * - 처음 열면 친구들 메시지가 하나씩 "입력 중…" 후 도착해요
 * - 다 읽으면 답장 → 장보기 단계 시작
 * - Tab으로 언제든 다시 열어 힌트를 볼 수 있어요
 */
export function Phone() {
  const open = useGame((s) => s.phoneOpen)
  const replied = useGame((s) => s.phoneRead)
  const togglePhone = useGame((s) => s.togglePhone)
  const closePhone = useGame((s) => s.closePhone)
  const replyMorningChat = useGame((s) => s.replyMorningChat)
  const showToast = useGame((s) => s.showToast)

  const [shown, setShown] = useState(0)
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const allShown = shown >= MORNING_CHAT.length

  // 열려 있는 동안만 다음 메시지가 도착해요 (닫으면 멈췄다가 다시 열면 이어서)
  useEffect(() => {
    if (!open || allShown) return
    const start = setTimeout(() => setTyping(true), GAP_MS)
    const arrive = setTimeout(() => {
      setTyping(false)
      setShown((n) => n + 1)
    }, GAP_MS + TYPING_MS)
    return () => {
      clearTimeout(start)
      clearTimeout(arrive)
    }
  }, [open, shown, allShown])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [shown, typing, replied])

  const reply = () => {
    if (!allShown || replied) return
    replyMorningChat()
    setTimeout(() => {
      closePhone()
      showToast('📝 오늘 할 일: 마트에서 케이크 재료랑 트리 장식 사 오기!')
    }, 1300)
  }

  // Tab: 열고 닫기 / Esc: 닫기 / E·Enter·Space: 답장
  const replyRef = useRef(reply)
  useEffect(() => {
    replyRef.current = reply
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault()
        const g0 = useGame.getState()
        if (g0.cakeOpen || g0.treeOpen || g0.snowmanOpen || g0.cocoaOpen) return
        togglePhone()
        return
      }
      if (!useGame.getState().phoneOpen) return
      // 폰이 맨 위에 떠 있을 땐 폰이 키를 쓰고, 뒤에 있는 패널은 무시하게 표시해요
      if (e.code === 'Escape') {
        e.preventDefault()
        closePhone()
      }
      if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        replyRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePhone, closePhone])

  // 게임 시작하고 잠시 뒤 "띠링!"
  useEffect(() => {
    const t = setTimeout(() => showToast('📱 띠링! 단톡방에 새 메시지가 왔어 (Tab)'), 1500)
    return () => clearTimeout(t)
  }, [showToast])

  const messages: ChatMessage[] = MORNING_CHAT.slice(0, shown)
  if (replied) messages.push(MORNING_REPLY)
  const nextFrom = MORNING_CHAT[shown]?.from

  return (
    <>
      {!open && (
        <button className="felt phone-badge" onClick={togglePhone} aria-label="단톡방 열기">
          <span className="avatar">
            <span className="face">
              <img src="/avatars/monsoong.png" alt="" />
            </span>
          </span>
          <kbd>Tab</kbd>
          {!replied && <span className="dot" />}
        </button>
      )}

      {open && (
        <div className="phone-backdrop" onClick={closePhone}>
          <div className="felt phone" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="단톡방">
            <span className="ear left" />
            <span className="ear right" />
            <div className="felt phone-screen">
              <div className="phone-notch" />
              <header className="phone-header">
                <span className="faces">
                  {FRIENDS.map((f) => (
                    <Avatar key={f.id} id={f.id} />
                  ))}
                  {/* 귀가 큰 몽숭이는 맨 뒤(맨 위에 겹치게) — 귀가 안 가려져요 */}
                  <span className="avatar me" style={{ '--c': '#f3d2b3' } as CSSProperties}>
                    <span className="face">
                      <img src="/avatars/monsoong.png" alt="몽숭이" />
                    </span>
                  </span>
                </span>
                <span className="phone-title">크리스마스 파티방</span>
                <span className="count">5</span>
              </header>

              <div className="chat" ref={listRef}>
                <div className="chat-date">12월 25일 크리스마스 🎄</div>
                {messages.map((m, i) => (
                  <Bubble key={i} message={m} continued={i > 0 && messages[i - 1].from === m.from} />
                ))}
                {typing && nextFrom && nextFrom !== 'me' && (
                  <div className="msg left">
                    <Avatar id={nextFrom} />
                    <div className="body">
                      <span className="name">{FRIEND_BY_ID[nextFrom].name}</span>
                      <div className="felt bubble-text typing" style={tint(nextFrom)}>
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <footer className="phone-footer">
                {allShown && !replied ? (
                  <button className="felt reply" onClick={reply}>
                    <span>{MORNING_REPLY.text}</span>
                    <kbd>E</kbd>
                  </button>
                ) : (
                  <div className="input-fake">{replied ? '언제든 Tab으로 다시 볼 수 있어' : '메시지 도착 중…'}</div>
                )}
              </footer>
            </div>
          </div>
          <p className="phone-hint">
            <kbd>Tab</kbd> 또는 <kbd>Esc</kbd> 닫기
          </p>
        </div>
      )}
    </>
  )
}

/** 친구 색으로 물든 펠트 */
function tint(id: FriendId): CSSProperties {
  return { '--c': FRIEND_BY_ID[id].color } as CSSProperties
}

function Avatar({ id }: { id: FriendId }) {
  return (
    <span className="avatar" style={tint(id)}>
      <span className="face">
        <img src={`/avatars/${id}.png`} alt={FRIEND_BY_ID[id].name} />
      </span>
    </span>
  )
}

function Bubble({ message, continued }: { message: ChatMessage; continued: boolean }) {
  if (message.from === 'me') {
    return (
      <div className="msg right">
        <div className="felt bubble-text">{message.text}</div>
      </div>
    )
  }
  const f = FRIEND_BY_ID[message.from]
  return (
    <div className="msg left">
      {continued ? <span className="avatar ghost" /> : <Avatar id={f.id} />}
      <div className="body">
        {!continued && <span className="name">{f.name}</span>}
        <div className="felt bubble-text" style={tint(f.id)}>
          {message.text}
        </div>
      </div>
    </div>
  )
}
