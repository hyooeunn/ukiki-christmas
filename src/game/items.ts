/**
 * 🛒 마트 상품.
 * 코인 100으로 친구들 소원(딸기 20 + 전구 25 + 별 20 + 코코아 20) + 생크림 10 = 95.
 * 다른 걸 사면 누군가의 소원을 포기해야 해요 → 힌트를 기억하는 게 중요!
 */

export type ShelfKind = 'cake' | 'deco' | 'drink'

export type ItemId =
  | 'strawberry'
  | 'chocolate'
  | 'cream'
  | 'blueberry'
  | 'lights'
  | 'star'
  | 'ornaments'
  | 'cocoa'
  | 'milk'
  | 'marshmallow'

export type ItemInfo = {
  id: ItemId
  name: string
  price: number
  shelf: ShelfKind
  /** 카드에 쓰는 한 줄 설명 */
  blurb: string
}

export const ITEMS: Record<ItemId, ItemInfo> = {
  strawberry: { id: 'strawberry', name: '딸기', price: 20, shelf: 'cake', blurb: '새빨갛고 달콤해' },
  chocolate: { id: 'chocolate', name: '초콜릿', price: 15, shelf: 'cake', blurb: '진하고 쌉싸름' },
  cream: { id: 'cream', name: '생크림', price: 10, shelf: 'cake', blurb: '케이크엔 필수!' },
  blueberry: { id: 'blueberry', name: '블루베리', price: 15, shelf: 'cake', blurb: '톡톡 새콤' },
  lights: { id: 'lights', name: '반짝 전구', price: 25, shelf: 'deco', blurb: '알록달록 반짝반짝' },
  star: { id: 'star', name: '커다란 별', price: 20, shelf: 'deco', blurb: '트리 꼭대기용' },
  ornaments: { id: 'ornaments', name: '오너먼트', price: 15, shelf: 'deco', blurb: '동글동글 장식 공' },
  cocoa: { id: 'cocoa', name: '코코아', price: 20, shelf: 'drink', blurb: '따끈하게 타 먹는' },
  milk: { id: 'milk', name: '우유', price: 10, shelf: 'drink', blurb: '고소한 흰 우유' },
  marshmallow: { id: 'marshmallow', name: '마시멜로', price: 10, shelf: 'drink', blurb: '말랑말랑 폭신' },
}

export const SHELVES: Record<ShelfKind, { title: string; emoji: string; items: ItemId[] }> = {
  cake: { title: '케이크 재료', emoji: '🍰', items: ['strawberry', 'chocolate', 'cream', 'blueberry'] },
  deco: { title: '트리 장식', emoji: '🎄', items: ['lights', 'star', 'ornaments'] },
  drink: { title: '음료', emoji: '☕', items: ['cocoa', 'milk', 'marshmallow'] },
}

export const totalPrice = (ids: ItemId[]) => ids.reduce((sum, id) => sum + ITEMS[id].price, 0)
