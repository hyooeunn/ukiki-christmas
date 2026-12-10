import { useEffect, useRef, useState } from 'react'
import { FRIEND_BY_ID, FRIENDS } from '../game/friendsData'
import { PARTY_TIME, useGame } from '../game/store'
import { ENDING_INFO, judgeFriend } from './script'
import { arrange, partyCam, camera as photoCam, photoSpots, resetPhotoSpots } from './stage'

/**
 * 🎉 파티 화면 (대사 상자 · 사진 찍기 · 엔딩 폴라로이드)
 * Space / Enter / 클릭으로 다음 대사.
 */

const NAME = (id: string | null) => (id === null ? '' : id === 'me' ? '몽숭이' : FRIEND_BY_ID[id as keyof typeof FRIEND_BY_ID].name)
/** 친구들이 다 들어올 때까지는 첫 대사를 못 넘겨요 */
const ARRIVE_MS = 4200

export function PartyUI() {
  const party = useGame((s) => s.party)
  if (!party) return null
  if (party.step >= party.steps.length) return <Ending />
  return <Dialogue />
}

/** 마지막 대사 뒤엔 잠깐 파티를 즐기다가 엔딩 카드 — 카드에서 다시 파티로 돌아갈 수도 있어요 */
const LINGER_MS = 6500
function Ending() {
  const [linger, setLinger] = useState(true)
  const [auto, setAuto] = useState(true)
  useEffect(() => {
    partyCam.orbit = linger
    return () => {
      partyCam.orbit = false
    }
  }, [linger])
  useEffect(() => {
    if (!linger || !auto) return
    const t = setTimeout(() => {
      setLinger(false)
      setAuto(false)
    }, LINGER_MS)
    return () => clearTimeout(t)
  }, [linger, auto])
  useEffect(() => {
    if (!linger) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        setLinger(false)
        setAuto(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [linger])
  if (!linger) return <EndingCard onStay={() => setLinger(true)} />
  return (
    <div className="linger">
      <div className="felt linger-bar">
        <span>🎄 메리 크리스마스! 친구들이랑 조금 더 놀자</span>
        <button
          className="felt cake-btn go mini"
          onClick={() => {
            setLinger(false)
            setAuto(false)
          }}
        >
          📸 엔딩 보기 <kbd>Enter</kbd>
        </button>
      </div>
    </div>
  )
}

function Dialogue() {
  const party = useGame((s) => s.party!)
  const next = useGame((s) => s.nextPartyStep)
  const setPhoto = useGame((s) => s.setPartyPhoto)
  const step = party.steps[party.step]
  const [shown, setShown] = useState(0)
  const [flash, setFlash] = useState(false)
  const opened = useRef(0)
  useEffect(() => {
    opened.current = performance.now()
  }, [])
  const isPhoto = step.focus === 'photo'

  // 한 글자씩 톡톡
  const [stepSeen, setStepSeen] = useState(party.step)
  if (stepSeen !== party.step) {
    setStepSeen(party.step)
    setShown(0)
  }
  useEffect(() => {
    const id = setInterval(() => setShown((n) => (n >= step.text.length ? n : n + 1)), 28)
    return () => clearInterval(id)
  }, [step])

  const advance = () => {
    if (shown < step.text.length && !isPhoto) return setShown(step.text.length)
    if (party.step === 0 && performance.now() - opened.current < ARRIVE_MS) return
    if (isPhoto) {
      // 찰칵! — 발밑 표시를 숨긴 화면이 그려지면 담고, 하얗게 번쩍
      if (arrange.hideRing) return
      arrange.hideRing = true
      arrange.dragging = null
      setTimeout(() => {
        setPhoto(photoCam.capture())
        setFlash(true)
        setTimeout(next, 650)
      }, 180)
      return
    }
    next()
  }
  const advanceRef = useRef(advance)
  useEffect(() => {
    advanceRef.current = advance
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        advanceRef.current()
      }
      // 사진 배치: 고른 캐릭터 돌리기
      if (e.code === 'KeyQ') photoSpots[arrange.selected].yaw += Math.PI / 8
      if (e.code === 'KeyE') photoSpots[arrange.selected].yaw -= Math.PI / 8
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const avatar = step.speaker === null ? null : `/avatars/${step.speaker === 'me' ? 'monsoong' : step.speaker}.png`

  if (isPhoto) {
    // 📸 단체사진: 화면을 가리지 않고, 캐릭터를 끌어서 자리 잡기
    return (
      <div className="party-layer arranging">
        {flash && <div className="photo-flash" />}
        {!flash && <div className="photo-frame-guide" />}
        {!flash && (
          <div className="felt party-dialogue arrange-bar">
            {avatar && (
              <span className="felt who">
                <img src={avatar} alt="" />
              </span>
            )}
            <div className="said">
              {step.speaker !== null && <b>{NAME(step.speaker)}</b>}
              <p>{step.text.slice(0, shown)}</p>
              <small>캐릭터를 끌어서 자리를 잡아 줘 · 고른 친구는 Q/E로 돌리기</small>
            </div>
            <div className="arrange-tools">
              <button className="felt cake-btn soft mini" onClick={() => (photoSpots[arrange.selected].yaw += Math.PI / 8)}>
                ⟲ <kbd>Q</kbd>
              </button>
              <button className="felt cake-btn soft mini" onClick={() => (photoSpots[arrange.selected].yaw -= Math.PI / 8)}>
                ⟳ <kbd>E</kbd>
              </button>
              <button className="felt cake-btn soft mini" onClick={resetPhotoSpots}>
                처음 자리
              </button>
              <button
                className="felt cake-btn go"
                onClick={() => {
                  setShown(step.text.length)
                  advanceRef.current()
                }}
              >
                📸 찰칵 <kbd>Space</kbd>
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="party-layer" onClick={advance}>
      {flash && <div className="photo-flash" />}
      <div className="felt party-dialogue">
        {avatar ? (
          <span className="felt who">
            <img src={avatar} alt="" />
          </span>
        ) : (
          <span className="felt who bell">🔔</span>
        )}
        <div className="said">
          {step.speaker !== null && <b>{NAME(step.speaker)}</b>}
          <p>{step.text.slice(0, shown)}</p>
        </div>
        <span className="next-hint">
          {isPhoto ? '📸 찰칵' : '다음'} <kbd>Space</kbd>
        </span>
      </div>
    </div>
  )
}

function EndingCard({ onStay }: { onStay: () => void }) {
  const party = useGame((s) => s.party!)
  const state = useGame()
  const info = ENDING_INFO[party.ending]
  const [show, setShow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 400)
    return () => clearTimeout(t)
  }, [])
  const save = () => {
    if (!party.photo) return
    const a = document.createElement('a')
    a.href = party.photo
    a.download = '우끼끼-크리스마스.jpg'
    a.click()
  }
  return (
    <div className={`ending${show ? ' show' : ''}`}>
      <div className="polaroid">
        {party.photo ? <img src={party.photo} alt="단체사진" /> : <div className="no-photo">📸</div>}
        <p className="caption">2026.12.25 · 몽숭이네 크리스마스 파티</p>
      </div>
      <div className="felt ending-card">
        <span className="ending-kicker">ENDING · {party.happy}/4명 만족</span>
        <h2>{info.title}</h2>
        <p>{info.sub}</p>
        <ul className="ending-friends">
          {FRIENDS.map((f) => {
            const r = judgeFriend(f.id, state)
            return (
              <li key={f.id} className={r.happy ? 'happy' : 'sad'}>
                <img src={`/avatars/${f.id}.png`} alt="" />
                <span>
                  {f.name} {r.happy ? '💖' : '💧'}
                </span>
                <em>{f.wishLabel}</em>
              </li>
            )
          })}
        </ul>
        <div className="ending-actions">
          <button className="felt cake-btn go" onClick={save} disabled={!party.photo}>
            📥 사진 저장
          </button>
          <button className="felt cake-btn soft" onClick={onStay}>
            🎄 파티 더 즐기기
          </button>
          <button className="felt cake-btn soft" onClick={() => location.reload()}>
            처음부터
          </button>
        </div>
      </div>
    </div>
  )
}

/** 7시가 되면 (다른 화면을 닫은 뒤) 띵동 */
export function PartyTrigger() {
  useEffect(
    () =>
      useGame.subscribe((g) => {
        if (g.party || !g.started || g.minutes < PARTY_TIME) return
        if (g.cakeOpen || g.treeOpen || g.snowmanOpen || g.cocoaOpen || g.shopOpen || g.checkoutOpen) return
        g.startParty()
      }),
    [],
  )
  return null
}
