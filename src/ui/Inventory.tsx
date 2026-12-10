import { useEffect, useState } from 'react'
import { ITEMS, type ItemId } from '../game/items'
import { FIND_INFO } from '../game/snowman'
import { isUiOpen, useGame } from '../game/store'

/**
 * 🎒 가방 — 산 물건과 찾은 눈사람 장식을 한눈에.
 * [I] 또는 오른쪽 아래 가방 단추로 열고 닫아요. 물건마다 어디에 쓰는지도 알려 줘요.
 */

const USE: Record<ItemId, string> = {
  strawberry: '🍰 부엌 케이크',
  chocolate: '🍰 부엌 케이크',
  cream: '🍰 부엌 케이크',
  blueberry: '🍰 부엌 케이크',
  lights: '🎄 거실 트리',
  star: '🎄 거실 트리',
  ornaments: '🎄 거실 트리',
  cocoa: '☕ 전기 포트',
  milk: '☕ 전기 포트',
  marshmallow: '☕ 전기 포트',
}
const SLOTS = 10

export function Inventory() {
  const inventory = useGame((s) => s.inventory)
  const finds = useGame((s) => s.snowFinds)
  const snowmanDone = useGame((s) => s.snowman.deco !== null)
  const coins = useGame((s) => s.coins)
  const [open, setOpen] = useState(false)
  const uiOpen = useGame((s) => isUiOpen(s))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'Escape') return setOpen(false)
      if (e.code !== 'KeyI') return
      const g = useGame.getState()
      if (!g.started || isUiOpen(g)) return
      setOpen((o) => !o)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // 다른 화면이 열리면 가방은 닫아요
  useEffect(
    () =>
      useGame.subscribe((g) => {
        if (isUiOpen(g)) setOpen(false)
      }),
    [],
  )

  // 같은 물건은 한 칸에 모아서
  const stacks: { id: ItemId; n: number }[] = []
  for (const id of inventory) {
    const s = stacks.find((x) => x.id === id)
    if (s) s.n++
    else stacks.push({ id, n: 1 })
  }
  const shownFinds = snowmanDone ? [] : finds
  const total = stacks.length + shownFinds.length
  if (uiOpen) return null

  return (
    <>
      <button className={`felt bag-badge${open ? ' on' : ''}`} onClick={(e) => {
        e.currentTarget.blur()
        setOpen((o) => !o)
      }} aria-label="가방 열기">
        <span className="bag-icon">🎒</span>
        {total > 0 && <span className="bag-count">{total}</span>}
        <kbd>I</kbd>
      </button>

      {open && (
        <div className="felt bag-panel" role="dialog" aria-label="가방">
          <header className="bag-head">
            <span className="bag-title">🎒 몽숭이 가방</span>
            <span className="bag-coins">🪙 {coins}</span>
            <button className="bag-close" onClick={() => setOpen(false)} aria-label="닫기">
              ✕
            </button>
          </header>

          <p className="bag-section">장 본 물건</p>
          <div className="bag-grid">
            {Array.from({ length: Math.max(SLOTS, stacks.length) }, (_, i) => {
              const s = stacks[i]
              if (!s) return <div key={i} className="bag-slot empty" />
              const it = ITEMS[s.id]
              return (
                <div key={i} className="bag-slot" title={`${it.name} — ${USE[s.id]}`}>
                  <img src={`/items/${s.id}.png`} alt="" />
                  {s.n > 1 && <b className="n">×{s.n}</b>}
                  <span className="name">{it.name}</span>
                  <span className="use">{USE[s.id]}</span>
                </div>
              )
            })}
          </div>
          {stacks.length === 0 && <p className="bag-empty">아직 텅 비었어… 마트에 가 보자 🛒</p>}

          {shownFinds.length > 0 && (
            <>
              <p className="bag-section">찾은 눈사람 장식 · ⛄ 마당 눈사람에서 꾸미기</p>
              <div className="bag-finds">
                {shownFinds.map((f) => (
                  <span key={f} className="felt find-chip">
                    {FIND_INFO[f].emoji} {FIND_INFO[f].name}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
