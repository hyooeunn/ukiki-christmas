import { create } from 'zustand'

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
}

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
    const { focusId, interactables, phoneOpen } = get()
    if (phoneOpen) return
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
}))

export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const ampm = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ampm} ${h12}:${String(m).padStart(2, '0')}`
}
