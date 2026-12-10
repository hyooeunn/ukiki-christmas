import { FRIENDS, type FriendId } from '../game/friendsData'
import type { GameState } from '../game/store'

/**
 * 🎉 파티 대본 — 준비한 걸 보고 친구마다 반응이 달라지고, 몇 명이 만족했는지로 엔딩이 갈려요.
 */

export type Speaker = FriendId | 'me' | null
export type Focus = FriendId | 'door' | 'group' | 'photo'
export type Mood = 'happy' | 'sad' | null

export type PartyStep = { speaker: Speaker; text: string; focus: Focus; mood?: Mood; who?: FriendId }

export type Ending = 'best' | 'warm' | 'chicken'

export const ENDING_INFO: Record<Ending, { title: string; sub: string }> = {
  best: { title: '최고의 크리스마스', sub: '모두가 웃은 밤, 선물까지 주고받았어요 🎁' },
  warm: { title: '따뜻한 크리스마스', sub: '조금 모자라도 함께라서 따뜻했던 밤 🎄' },
  chicken: { title: '치킨 크리스마스', sub: '준비는 엉망이었지만… 치킨은 맛있었다 🍗' },
}

type JudgeState = Pick<GameState, 'cake' | 'tree' | 'treeLit' | 'inventory' | 'snowman' | 'cocoa'>

/** 친구 한 명 반응 */
export function judgeFriend(id: FriendId, g: JudgeState): { happy: boolean; text: string } {
  if (id === 'momo') {
    const cake = g.cake
    if (!cake) return { happy: false, text: '케이크… 없어? 히잉, 딸기 케이크 기대했는데 🥲' }
    const berry = cake.toppings.some((t) => t.id === 'strawberry')
    const burnt = cake.grade === 'burnt'
    if (berry) return { happy: true, text: burnt ? '살짝 탔지만… 딸기가 잔뜩이라 최고야!! 🍓' : '우와!! 딸기 케이크다 🍓 내가 좋아하는 거 기억했구나!' }
    return { happy: false, text: '케이크다! …근데 딸기는 없네 🥲' }
  }
  if (id === 'gomi') {
    const strands = g.tree?.strands.length ?? 0
    if (strands > 0 && g.treeLit) return { happy: true, text: '트리가 반짝반짝해! ✨ 전구 감은 거 진짜 예쁘다' }
    if (strands > 0) return { happy: false, text: '어? 전구가 꺼져 있네… 켜져 있었으면 좋았을 텐데' }
    return { happy: false, text: '트리에 전구가 하나도 없네… 좀 허전하다 💭' }
  }
  if (id === 'ppiyak') {
    if (g.tree?.star) return { happy: true, text: '꼭대기에 별이 있다 삐약! ⭐ 이게 진짜 트리야!' }
    return { happy: false, text: '별… 별이 없잖아 삐약!! 별 없는 트리는 트리가 아니라구 😭' }
  }
  const cocoa = g.cocoa
  if (cocoa) {
    const extra = cocoa.marshmallows.some((n) => n > 0) ? ' 마시멜로까지 동동!' : ''
    const water = cocoa.milk ? '' : ' (물로 탔구나… 그래도 좋아)'
    const spilled = cocoa.spills > 0 ? ' 냄비가 좀 넘쳤다며? ㅋㅋ' : ''
    return { happy: true, text: `따뜻한 코코아다… 꽁꽁 언 몸이 사르르 녹아 ☕${extra}${water}${spilled}` }
  }
  if (g.inventory.includes('cocoa')) return { happy: false, text: '코코아 가루만 있네… 타 주면 안 돼? 🥶' }
  return { happy: false, text: '으으… 추워. 따뜻한 거 마실 건 없어? 🥶' }
}

export function partyResult(g: JudgeState) {
  const reactions = FRIENDS.map((f) => ({ id: f.id, ...judgeFriend(f.id, g) }))
  const happy = reactions.filter((r) => r.happy).length
  const ending: Ending = happy === 4 ? 'best' : happy >= 2 ? 'warm' : 'chicken'
  return { reactions, happy, ending }
}

export function buildPartyScript(g: JudgeState): { steps: PartyStep[]; ending: Ending; happy: number } {
  const { reactions, happy, ending } = partyResult(g)
  const steps: PartyStep[] = [{ speaker: null, text: '띵동~ 🔔 저녁 7시! 친구들이 왔다!', focus: 'door' }]
  for (const r of reactions) steps.push({ speaker: r.id, who: r.id, text: r.text, focus: r.id, mood: r.happy ? 'happy' : 'sad' })

  const snowman = g.snowman
  if (snowman.head !== null) {
    const dressed = snowman.deco && (snowman.deco.scarf || snowman.deco.hat || snowman.deco.parts.length > 0)
    steps.push({
      speaker: 'gomi',
      text: dressed ? '아 맞다, 마당에 눈사람 봤어? 꾸민 거 너무 귀여워 ⛄' : '마당에 눈사람도 있더라! 우리 이따 꾸며 주자 ⛄',
      focus: 'group',
    })
  }

  if (ending === 'best') {
    steps.push({ speaker: 'me', text: '다들 좋아해 줘서 너무 기뻐… 우끼끼! 🐵', focus: 'group' })
    steps.push({ speaker: 'momo', text: '그럼 이제 선물 교환하자!! 🎁', focus: 'group' })
  } else if (ending === 'warm') {
    steps.push({ speaker: 'me', text: `조금 모자랐지만… 와 줘서 고마워! (${happy}/4명 만족)`, focus: 'group' })
    steps.push({ speaker: 'peng', text: '괜찮아~ 다 같이 있으니까 따뜻하다 ☺️', focus: 'group' })
  } else {
    steps.push({ speaker: 'me', text: '으앙… 준비가 엉망이 됐어 😢', focus: 'group' })
    steps.push({ speaker: 'peng', text: '…우리 그냥 치킨 시킬까? 🍗', focus: 'group' })
    steps.push({ speaker: null, text: '모두: 좋아!!! 🍗🍗🍗', focus: 'group' })
  }
  steps.push({ speaker: 'momo', text: '다 같이 사진 찍자! 하나, 둘, 셋 — 메리 크리스마스~!', focus: 'photo' })
  return { steps, ending, happy }
}
