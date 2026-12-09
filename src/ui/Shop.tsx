import { useEffect, useRef, useState } from 'react'
import { ITEMS, SHELVES, totalPrice, type ItemId } from '../game/items'
import { useGame } from '../game/store'

/**
 * 🛒 마트 UI
 * - 진열대 패널: 상품 카드를 눌러(또는 숫자 키) 장바구니에 담기/빼기
 * - 계산대 영수증: 담은 물건 확인하고 계산
 */
export function Shop() {
  return (
    <>
      <ShelfPanel />
      <Receipt />
    </>
  )
}

function useKeys(active: boolean, handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler)
  useEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      // 단톡방이 위에 떠 있으면 단톡방이 키를 먼저 써요
      if (e.defaultPrevented || useGame.getState().phoneOpen) return
      ref.current(e)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])
}

function ShelfPanel() {
  const kind = useGame((s) => s.shopOpen)
  const basket = useGame((s) => s.basket)
  const coins = useGame((s) => s.coins)
  const closeShop = useGame((s) => s.closeShop)
  const toggleBasket = useGame((s) => s.toggleBasket)
  const [shake, setShake] = useState<ItemId | null>(null)

  const inventory = useGame((s) => s.inventory)
  const toggle = (id: ItemId) => {
    if (inventory.includes(id)) return useGame.getState().showToast('🧺 이미 가지고 있어!')
    if (!toggleBasket(id)) {
      useGame.getState().showToast('🪙 코인이 모자라! 마당 알바 게시판에서 눈을 치우면 벌 수 있어')
      setShake(id)
      setTimeout(() => setShake(null), 450)
    }
  }

  useKeys(kind !== null, (e) => {
    if (!kind) return
    if (e.code === 'Escape' || e.code === 'KeyE') closeShop()
    const n = Number(e.key)
    const id = SHELVES[kind].items[n - 1]
    if (id) toggle(id)
  })

  if (!kind) return null
  const shelf = SHELVES[kind]
  const spent = totalPrice(basket)
  const left = coins - spent

  return (
    <div className="panel-backdrop" onClick={closeShop}>
      <div className="felt shop-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={shelf.title}>
        <header className="shop-head">
          <span className="shop-title">
            {shelf.emoji} {shelf.title}
          </span>
          <span className={`coin-pill${left < 10 ? ' low' : ''}`}>
            🪙 남은 코인 <b>{left}</b>
          </span>
        </header>

        <div className="shop-grid">
          {shelf.items.map((id, i) => {
            const item = ITEMS[id]
            const picked = basket.includes(id)
            const owned = inventory.includes(id)
            const tooPricey = !picked && !owned && item.price > left
            return (
              <button
                key={id}
                className={`felt item-card${picked ? ' picked' : ''}${tooPricey ? ' pricey' : ''}${owned ? ' owned' : ''}${shake === id ? ' shake' : ''}`}
                onClick={() => toggle(id)}
              >
                <kbd className="num">{i + 1}</kbd>
                {picked && <span className="check">✓</span>}
                {owned && <span className="owned-tag">가지고 있어</span>}
                <img src={`/items/${id}.png`} alt="" />
                <span className="item-name">{item.name}</span>
                <span className="item-blurb">{item.blurb}</span>
                <span className="item-price">🪙 {item.price}</span>
              </button>
            )
          })}
        </div>

        <footer className="shop-foot">
          <span className="basket-line">
            🧺 장바구니 {basket.length > 0 ? `${basket.length}개 · ${spent}코인` : '비어 있어'}
          </span>
          <span className="shop-keys">
            <kbd>1</kbd>~<kbd>{shelf.items.length}</kbd> 담기·빼기 <kbd>Tab</kbd> 힌트 보기 <kbd>Esc</kbd> 닫기
          </span>
        </footer>
      </div>
    </div>
  )
}

function Receipt() {
  const open = useGame((s) => s.checkoutOpen)
  const basket = useGame((s) => s.basket)
  const coins = useGame((s) => s.coins)
  const close = useGame((s) => s.closeCheckout)
  const checkout = useGame((s) => s.checkout)
  const showToast = useGame((s) => s.showToast)

  const pay = () => {
    if (checkout()) {
      setTimeout(() => showToast('🛍️ 장보기 끝! 집에 가서 케이크를 만들자'), 200)
    }
  }

  useKeys(open, (e) => {
    if (e.code === 'Escape') close()
    if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') pay()
  })

  if (!open) return null
  const total = totalPrice(basket)

  return (
    <div className="panel-backdrop" onClick={close}>
      <div className="felt receipt" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="계산대">
        <div className="receipt-title">🧾 동네 마트</div>
        <div className="receipt-sub">12월 25일 · 메리 크리스마스!</div>
        <ul className="receipt-list">
          {basket.map((id) => (
            <li key={id}>
              <img src={`/items/${id}.png`} alt="" />
              <span>{ITEMS[id].name}</span>
              <b>{ITEMS[id].price}</b>
            </li>
          ))}
        </ul>
        <div className="receipt-total">
          <span>합계</span>
          <b>🪙 {total}</b>
        </div>
        <div className="receipt-after">
          계산 후 남는 코인 <b>{coins - total}</b>
        </div>
        <button className="felt pay" onClick={pay}>
          계산하기 <kbd>E</kbd>
        </button>
        <p className="receipt-note">계산하면 시간이 2시간 흘러요 · Esc 더 둘러보기</p>
      </div>
    </div>
  )
}
