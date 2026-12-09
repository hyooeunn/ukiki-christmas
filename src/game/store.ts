import { create } from 'zustand'
import { CAKE_INGREDIENTS, type CakeResult } from './cake'
import { ITEMS, totalPrice, type ItemId, type ShelfKind } from './items'

export type Phase = 'morning' | 'shopping' | 'cake' | 'decorate' | 'party' | 'ending'

export type Interactable = {
  id: string
  label: string
  position: [number, number, number]
  radius: number
  onInteract: () => void
}

type Toast = { id: number; text: string }

type GameState = {
  phase: Phase
  /** 게임 속 시각(분). 540 = 오전 9:00 */
  minutes: number
  coins: number

  interactables: Record<string, Interactable>
  focusId: string | null

  toast: Toast | null

  /** 폰(단톡방)이 열려 있으면 이동·상호작용을 막아요 */
  phoneOpen: boolean
  /** 아침 단톡에 답장했는지 */
  phoneRead: boolean

  /** 🛒 장바구니 (아직 계산 전) */
  basket: ItemId[]
  /** 계산해서 갖고 있는 물건 */
  inventory: ItemId[]
  /** 열려 있는 진열대 패널 */
  shopOpen: ShelfKind | null
  checkoutOpen: boolean
  shoppingDone: boolean

  /** 🍰 케이크 만들기 화면 */
  cakeOpen: boolean
  cake: CakeResult | null

  setPhase: (phase: Phase) => void
  advanceTime: (minutes: number) => void
  /** 개발용: 시각을 직접 바꾸기 */
  setMinutes: (minutes: number) => void
  spendCoins: (amount: number) => boolean

  register: (item: Interactable) => void
  unregister: (id: string) => void
  setFocus: (id: string | null) => void
  interact: () => void

  showToast: (text: string) => void

  openPhone: () => void
  closePhone: () => void
  togglePhone: () => void
  replyMorningChat: () => void

  openShop: (kind: ShelfKind) => void
  closeShop: () => void
  /** 담기/빼기. 코인이 모자라면 false */
  toggleBasket: (id: ItemId) => boolean
  openCheckout: () => void
  closeCheckout: () => void
  /** 계산하기. 성공하면 true */
  checkout: () => boolean

  openCake: () => void
  closeCake: () => void
  finishCake: (result: CakeResult) => void
}

/** 패널이 하나라도 열려 있으면 이동·상호작용을 막아요 */
export const isUiOpen = (s: Pick<GameState, 'phoneOpen' | 'shopOpen' | 'checkoutOpen' | 'cakeOpen'>) =>
  s.phoneOpen || s.shopOpen !== null || s.checkoutOpen || s.cakeOpen

export const DAY_START = 9 * 60
export const PARTY_TIME = 19 * 60

export const useGame = create<GameState>((set, get) => ({
  phase: 'morning',
  minutes: 9 * 60,
  coins: 100,

  interactables: {},
  focusId: null,

  toast: null,

  phoneOpen: false,
  phoneRead: false,

  basket: [],
  inventory: [],
  shopOpen: null,
  checkoutOpen: false,
  shoppingDone: false,

  cakeOpen: false,
  cake: null,

  setPhase: (phase) => set({ phase }),
  advanceTime: (m) => set((s) => ({ minutes: Math.min(s.minutes + m, PARTY_TIME) })),
  setMinutes: (m) => set({ minutes: Math.max(DAY_START, Math.min(m, PARTY_TIME)) }),
  spendCoins: (amount) => {
    if (get().coins < amount) return false
    set((s) => ({ coins: s.coins - amount }))
    return true
  },

  register: (item) => set((s) => ({ interactables: { ...s.interactables, [item.id]: item } })),
  unregister: (id) =>
    set((s) => {
      const next = { ...s.interactables }
      delete next[id]
      return { interactables: next, focusId: s.focusId === id ? null : s.focusId }
    }),
  setFocus: (id) => {
    if (get().focusId !== id) set({ focusId: id })
  },
  interact: () => {
    const { focusId, interactables } = get()
    if (isUiOpen(get())) return
    if (focusId) interactables[focusId]?.onInteract()
  },

  showToast: (text) => {
    const id = Date.now()
    set({ toast: { id, text } })
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null })
    }, 2800)
  },

  openPhone: () => set({ phoneOpen: true }),
  closePhone: () => set({ phoneOpen: false }),
  togglePhone: () => set((s) => ({ phoneOpen: !s.phoneOpen })),
  replyMorningChat: () => {
    if (get().phoneRead) return
    set({ phoneRead: true, phase: 'shopping' })
  },

  openShop: (kind) => set({ shopOpen: kind }),
  closeShop: () => set({ shopOpen: null }),
  toggleBasket: (id) => {
    const { basket, coins } = get()
    if (basket.includes(id)) {
      set({ basket: basket.filter((b) => b !== id) })
      return true
    }
    if (totalPrice(basket) + ITEMS[id].price > coins) return false
    set({ basket: [...basket, id] })
    return true
  },
  openCheckout: () => set({ checkoutOpen: true }),
  closeCheckout: () => set({ checkoutOpen: false }),
  checkout: () => {
    const { basket, coins, inventory, minutes } = get()
    const total = totalPrice(basket)
    if (basket.length === 0 || total > coins) return false
    set({
      coins: coins - total,
      inventory: [...inventory, ...basket],
      basket: [],
      checkoutOpen: false,
      shoppingDone: true,
      phase: 'cake',
      // 장보기에 2시간
      minutes: Math.min(minutes + 120, PARTY_TIME),
    })
    return true
  },

  openCake: () => set({ cakeOpen: true }),
  closeCake: () => set({ cakeOpen: false }),
  finishCake: (cake) =>
    set((s) => ({
      cake,
      cakeOpen: false,
      phase: 'decorate',
      // 케이크에 쓴 재료는 머리 위에서 내려놔요
      inventory: s.inventory.filter((id) => !CAKE_INGREDIENTS.includes(id)),
      minutes: Math.min(s.minutes + 120, PARTY_TIME),
    })),
}))

export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const ampm = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ampm} ${h12}:${String(m).padStart(2, '0')}`
}
