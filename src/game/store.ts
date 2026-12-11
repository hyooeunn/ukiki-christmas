import { create } from 'zustand'
import { CAKE_INGREDIENTS, type CakeResult } from './cake'
import { ITEMS, totalPrice, type ItemId, type ShelfKind } from './items'
import { TREE_DECO_ITEMS, type TreeResult } from './tree'
import { buildPartyScript, type Ending, type PartyStep } from '../party/script'
import { COCOA_ITEMS, type CocoaResult } from './cocoa'
import { BALL_START, type SnowDeco, type SnowFind, type SnowmanState } from './snowman'
import { JOB_MINUTES, JOB_SECONDS, type JobState } from '../job/job'

export type Phase = 'morning' | 'shopping' | 'cake' | 'decorate' | 'party' | 'ending'

export type Interactable = {
  id: string
  label: string
  position: [number, number, number]
  radius: number
  onInteract: () => void
}

type Toast = { id: number; text: string }

export type GameState = {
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

  /** 시작 화면에서 [시작하기]를 눌렀는지 */
  started: boolean
  start: () => void

  /** 🎄 트리 꾸미기 화면 */
  treeOpen: boolean
  tree: TreeResult | null
  /** 트리 전구 스위치 */
  treeLit: boolean

  /** ☕ 코코아 */
  cocoaOpen: boolean
  cocoa: CocoaResult | null
  openCocoa: () => void
  closeCocoa: () => void
  finishCocoa: (r: CocoaResult) => void

  /** 🎉 7시 파티 (시작하면 값이 있어요) */
  party: { steps: PartyStep[]; ending: Ending; happy: number; step: number; photo: string | null } | null
  startParty: () => void
  nextPartyStep: () => void
  setPartyPhoto: (url: string | null) => void

  /** 🧭 길 찾기: 몇 번째 목적지를 가리키는지 (-1 = 꺼짐) */
  guide: number
  /** 할 일 목록에서 [가이드]를 누른 일 (그 일이 끝나면 저절로 꺼져요) */
  guideTask: string | null
  nextGuide: (count: number) => void
  stopGuide: () => void
  setGuideTask: (id: string | null) => void

  /** ⛄ 눈사람: 굴려 쌓은 크기와 장식 */
  snowman: SnowmanState
  /** 굴리는 중인 눈덩이 반지름 (안 굴리면 null) */
  rolling: number | null
  /** 집에서 찾은 눈사람 장식 */
  snowFinds: SnowFind[]
  snowmanOpen: boolean

  /** ☃️ 눈 치우기 알바 (하는 중이면 값이 있어요) */
  job: JobState | null
  jobsDone: number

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
  /** 💭 몽숭이 혼잣말 (머리 위 말풍선) */
  monkeyLine: { id: number; text: string } | null
  sayMonkey: (text: string, ms?: number) => void
  /** 🗨️ 다른 친구(점원·친구 집)의 말풍선 — 머리 위 위치와 함께 */
  npcLine: { id: number; text: string; at: [number, number, number] } | null
  sayNpc: (text: string, at: [number, number, number], ms?: number) => void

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

  openTree: () => void
  closeTree: () => void
  finishTree: (result: TreeResult) => void
  toggleTreeLit: () => void

  startRolling: () => void
  growBall: (r: number) => void
  placeBall: () => void
  findSnow: (f: SnowFind) => boolean
  openSnowman: () => void
  closeSnowman: () => void
  finishSnowman: (deco: SnowDeco) => void

  startJob: () => void
  earnJob: (coins: number) => void
  endJob: () => void
}

/** 패널이 하나라도 열려 있으면 이동·상호작용을 막아요 */
export const isUiOpen = (
  s: Pick<GameState, 'phoneOpen' | 'shopOpen' | 'checkoutOpen' | 'cakeOpen' | 'treeOpen' | 'snowmanOpen' | 'cocoaOpen' | 'party'>,
) => s.phoneOpen || s.shopOpen !== null || s.checkoutOpen || s.cakeOpen || s.treeOpen || s.snowmanOpen || s.cocoaOpen || s.party !== null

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

  // 개발할 때 ?play 를 붙이면 시작 화면을 건너뛰어요
  started: typeof location !== 'undefined' && new URLSearchParams(location.search).has('play'),
  start: () => set({ started: true }),

  treeOpen: false,
  tree: null,
  treeLit: false,

  cocoaOpen: false,
  cocoa: null,
  openCocoa: () => set({ cocoaOpen: true }),
  closeCocoa: () => set({ cocoaOpen: false }),
  finishCocoa: (cocoa) =>
    set((s) => ({
      cocoa,
      cocoaOpen: false,
      inventory: s.inventory.filter((id) => !(COCOA_ITEMS as readonly string[]).includes(id)),
      minutes: Math.min(s.minutes + 30, PARTY_TIME),
    })),

  party: null,
  startParty: () => {
    const g = get()
    if (g.party) return
    if (g.job) g.endJob()
    const { steps, ending, happy } = buildPartyScript(get())
    set({
      party: { steps, ending, happy, step: 0, photo: null },
      phase: 'party',
      minutes: PARTY_TIME,
      rolling: null,
      guide: -1,
      guideTask: null,
      phoneOpen: false,
      shopOpen: null,
      checkoutOpen: false,
    })
  },
  nextPartyStep: () =>
    set((s) => {
      if (!s.party) return {}
      const step = Math.min(s.party.step + 1, s.party.steps.length)
      return { party: { ...s.party, step }, phase: step >= s.party.steps.length ? 'ending' : s.phase }
    }),
  setPartyPhoto: (photo) => set((s) => (s.party ? { party: { ...s.party, photo } } : {})),

  guide: -1,
  guideTask: null,
  nextGuide: (count) => set((s) => ({ guide: s.guide + 1 >= count ? -1 : s.guide + 1, guideTask: null })),
  stopGuide: () => set({ guide: -1, guideTask: null }),
  setGuideTask: (guideTask) => set({ guideTask, guide: -1 }),

  snowman: { base: null, head: null, deco: null },
  rolling: null,
  snowFinds: [],
  snowmanOpen: false,

  job: null,
  jobsDone: 0,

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

  monkeyLine: null,
  sayMonkey: (text, ms = 4200) => {
    const id = Date.now()
    set({ monkeyLine: { id, text } })
    setTimeout(() => {
      if (get().monkeyLine?.id === id) set({ monkeyLine: null })
    }, ms)
  },
  npcLine: null,
  sayNpc: (text, at, ms = 4200) => {
    const id = Date.now()
    set({ npcLine: { id, text, at } })
    setTimeout(() => {
      if (get().npcLine?.id === id) set({ npcLine: null })
    }, ms)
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
    const { basket, coins, inventory, minutes, shoppingDone, phase } = get()
    const total = totalPrice(basket)
    if (basket.length === 0 || total > coins) return false
    set({
      coins: coins - total,
      inventory: [...inventory, ...basket],
      basket: [],
      checkoutOpen: false,
      shoppingDone: true,
      // 처음 장을 보면 케이크 차례, 알바로 번 돈으로 또 사러 오면 단계는 그대로
      phase: phase === 'shopping' || phase === 'morning' ? 'cake' : phase,
      // 첫 장보기 2시간, 다시 오면 30분
      minutes: Math.min(minutes + (shoppingDone ? 30 : 120), PARTY_TIME),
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

  openTree: () => set({ treeOpen: true }),
  closeTree: () => set({ treeOpen: false }),
  finishTree: (tree) =>
    set((s) => ({
      tree,
      treeOpen: false,
      treeLit: tree.strands.length > 0 || tree.star,
      // 트리에 단 장식은 머리 위에서 내려놔요
      inventory: s.inventory.filter((id) => !TREE_DECO_ITEMS.includes(id)),
      minutes: Math.min(s.minutes + 90, PARTY_TIME),
    })),
  toggleTreeLit: () => set((s) => ({ treeLit: !s.treeLit })),

  startRolling: () => set({ rolling: BALL_START }),
  growBall: (r) => set({ rolling: r }),
  placeBall: () => {
    const { rolling, snowman } = get()
    if (rolling === null) return
    // 몸통 먼저, 그다음 머리 (머리는 몸통보다 작게)
    if (snowman.base === null) set({ snowman: { ...snowman, base: rolling }, rolling: null })
    else set({ snowman: { ...snowman, head: Math.min(rolling, snowman.base * 0.78) }, rolling: null })
  },
  findSnow: (f) => {
    if (get().snowFinds.includes(f)) return false
    set((s) => ({ snowFinds: [...s.snowFinds, f] }))
    return true
  },
  openSnowman: () => set({ snowmanOpen: true }),
  closeSnowman: () => set({ snowmanOpen: false }),
  finishSnowman: (deco) => set((s) => ({ snowman: { ...s.snowman, deco }, snowmanOpen: false })),

  startJob: () => {
    if (get().job) return
    set({ job: { endsAt: performance.now() + JOB_SECONDS * 1000, earned: 0, cleared: 0 } })
  },
  earnJob: (coins) =>
    set((s) => (s.job ? { job: { ...s.job, earned: s.job.earned + coins, cleared: s.job.cleared + 1 } } : {})),
  endJob: () => {
    const job = get().job
    if (!job) return
    set((s) => ({
      job: null,
      jobsDone: s.jobsDone + 1,
      coins: s.coins + job.earned,
      minutes: Math.min(s.minutes + JOB_MINUTES, PARTY_TIME),
    }))
    get().showToast(job.earned > 0 ? `☃️ 수고했어! 눈더미 ${job.cleared}개 → 🪙 +${job.earned}` : '☃️ 하나도 못 치웠어… 다음엔 눈더미 옆에 가 보자')
  },
}))

export function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const ampm = h < 12 ? '오전' : '오후'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${ampm} ${h12}:${String(m).padStart(2, '0')}`
}
