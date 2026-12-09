/**
 * 친구들 정보와 아침 단톡방 대사.
 * 힌트는 대놓고 말하지 않고 슬쩍 흘리는 게 재미 포인트예요.
 */

export type FriendId = 'momo' | 'gomi' | 'ppiyak' | 'peng'

/** 친구가 좋아하는 것 — 파티 때 이 조건을 만족하면 기뻐해요 */
export type Wish = 'strawberryCake' | 'lights' | 'star' | 'cocoa'

export type FriendInfo = {
  id: FriendId
  name: string
  emoji: string
  /** 톡 프로필 배경색 */
  color: string
  wish: Wish
  /** 플레이어가 기억해야 할 힌트 요약 (나중에 메모에 표시) */
  wishLabel: string
}

export const FRIENDS: FriendInfo[] = [
  { id: 'momo', name: '모모', emoji: '🐰', color: '#f6d9d3', wish: 'strawberryCake', wishLabel: '딸기 케이크' },
  { id: 'gomi', name: '곰이', emoji: '🐻', color: '#ecd3bb', wish: 'lights', wishLabel: '전구 가득한 트리' },
  { id: 'ppiyak', name: '삐약이', emoji: '🐥', color: '#fbecb8', wish: 'star', wishLabel: '트리 꼭대기 별' },
  { id: 'peng', name: '펭', emoji: '🐧', color: '#dcdde6', wish: 'cocoa', wishLabel: '따뜻한 코코아' },
]

export const FRIEND_BY_ID = Object.fromEntries(FRIENDS.map((f) => [f.id, f])) as Record<FriendId, FriendInfo>

export type ChatMessage = { from: FriendId | 'me'; text: string }

export const MORNING_CHAT: ChatMessage[] = [
  { from: 'momo', text: '메리크리스마스!! 🎄' },
  { from: 'momo', text: '오늘 저녁 7시에 몽숭이네 집 가는 거 맞지?' },
  { from: 'gomi', text: '당연하지~ 트리 있지? 반짝반짝한 게 최고야 ✨' },
  { from: 'peng', text: '근데 밖에 너무 추워… 가면 따뜻한 거 마시고 싶다 ☃️' },
  { from: 'ppiyak', text: '별 없는 트리는 트리가 아니야 삐약! ⭐' },
  { from: 'momo', text: '나 요즘 딸기에 완전 빠졌어 🍓 케이크 기대할게!!' },
]

export const MORNING_REPLY: ChatMessage = { from: 'me', text: '우끼끼! 다 준비해 둘게 🐵' }
