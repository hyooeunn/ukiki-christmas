import type { GameState } from '../game/store'
import { INTERIOR_X } from './indoor'

/**
 * 🏡 친구네 집 — 동네 이웃집 네 채가 사실 친구들 집이에요.
 * 문 앞에서 [E] → 안으로 쏙 (실내는 맵 바깥 동쪽에 따로 지어 뒀어요).
 */

export type FriendId = 'momo' | 'gomi' | 'ppiyak' | 'peng'

export type FriendHome = {
  id: FriendId
  name: string
  /** 바깥 집(이웃집) 위치 — 문은 +z 쪽 */
  cottage: [number, number]
  /** 실내 방 한가운데 */
  room: [number, number]
  floor: string
  wall: string
  rug: string
  /** 처음 말 걸면 하는 말 (소원 힌트) + 이어서 하는 말 */
  lines: (g: Pick<GameState, 'cake' | 'tree' | 'cocoa' | 'snowman' | 'inventory'>) => string[]
}

export const ROOM = { w: 8, d: 6.4 }

export const FRIEND_HOMES: FriendHome[] = [
  {
    id: 'momo',
    name: '모모',
    cottage: [-11.8, -24.8],
    room: [INTERIOR_X, -24],
    floor: '#f6e3dc',
    wall: '#f9dcd8',
    rug: '#f2a7a4',
    lines: (g) => [
      g.cake ? '케이크 벌써 만들었어?! 딸기 올렸지? 🍓 기대된다~' : '몽숭아 왔어? 케이크엔 딸기가 꼭 있어야 해 🍓',
      '생크림 듬뿍 바르는 거 잊지 마! 히히',
      '저녁 7시에 갈게~ 선물도 준비했어 🎁',
    ],
  },
  {
    id: 'gomi',
    name: '곰이',
    cottage: [11.8, -24.8],
    room: [INTERIOR_X, -8],
    floor: '#e9d4b8',
    wall: '#dfeadb',
    rug: '#8fbf9a',
    lines: (g) => [
      (g.tree?.strands.length ?? 0) > 0 ? '트리에 전구 달았구나! 반짝반짝 최고야 ✨' : '트리엔 반짝반짝 전구가 최고야 ✨ 마트 장식 코너에 있대!',
      '나는 꿀 넣은 쿠키 들고 갈게 🍯',
      '전구 켜면 밤에 진짜 예쁘다~',
    ],
  },
  {
    id: 'ppiyak',
    name: '삐약이',
    cottage: [6, -39],
    room: [INTERIOR_X, 8],
    floor: '#fbefc9',
    wall: '#fff3d1',
    rug: '#f5d06b',
    lines: (g) => [
      g.tree?.star ? '꼭대기에 별 달았어? 삐약! 완전 신나 ⭐' : '별 없는 트리는 트리가 아니야 삐약! ⭐ 꼭대기에 달아 줘',
      '삐약삐약~ 파티 노래 연습 중이야 🎶',
      '눈사람도 만들어? 나 당근 코 좋아해!',
    ],
  },
  {
    id: 'peng',
    name: '펭',
    cottage: [-5.5, -38],
    room: [INTERIOR_X, 24],
    floor: '#e3e8f3',
    wall: '#e9ddf2',
    rug: '#a9cfe6',
    lines: (g) => [
      g.cocoa ? '코코아 만들어 뒀다고?! 몸이 벌써 따뜻해지는 기분 ☕' : '밖이 너무 추워… 따끈한 코코아 마시고 싶다 ☕',
      '마시멜로 동동 띄워 주면 더 좋고 🍡',
      '나는 추위 잘 타는 펭귄이야… 이상하지? 🐧',
    ],
  },
]

/** 바깥 문 앞 (나오면 서는 자리) */
export const doorOutside = (h: FriendHome): [number, number] => [h.cottage[0], h.cottage[1] + 2.3 + 1.0]
/** 안쪽 문 앞 (들어가면 서는 자리) */
export const doorInside = (h: FriendHome): [number, number] => [h.room[0], h.room[1] + ROOM.d / 2 - 1.1]
