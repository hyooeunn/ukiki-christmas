import { placePlayer } from '../party/stage'
import { playerPos } from '../player/playerPos'
import { useGame, type GameState } from './store'

/**
 * 💾 이어하기 — 진행 상황을 브라우저에 몰래 적어 두었다가, 시작 화면에서 [이어하기]로 불러와요.
 * 파티가 시작되면(=마지막 장면) 저장은 지워서 다음엔 새로 시작해요.
 */

const KEY = 'ukiki-christmas-save-v1'

const KEEP = [
  'phase',
  'minutes',
  'coins',
  'phoneRead',
  'inventory',
  'shoppingDone',
  'cake',
  'tree',
  'treeLit',
  'cocoa',
  'snowman',
  'snowFinds',
  'jobsDone',
] as const satisfies readonly (keyof GameState)[]

type Saved = Pick<GameState, (typeof KEEP)[number]> & { pos: { x: number; z: number; yaw: number }; savedAt: number }

export function readSave(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Saved
    return typeof s.minutes === 'number' ? s : null
  } catch {
    return null
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* 저장 못 해도 게임은 계속 */
  }
}

function writeSave() {
  const g = useGame.getState()
  if (!g.started || g.party !== null) return
  const data: Record<string, unknown> = { pos: { x: playerPos.x, z: playerPos.z, yaw: playerPos.yaw }, savedAt: Date.now() }
  for (const k of KEEP) data[k] = g[k]
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    /* 꽉 찼거나 막혀 있으면 조용히 넘어가요 */
  }
}

/** 저장해 둔 판을 불러와서 바로 시작 */
export function continueGame() {
  const s = readSave()
  if (!s) return useGame.getState().start()
  const patch: Partial<GameState> = {}
  for (const k of KEEP) (patch as Record<string, unknown>)[k] = s[k]
  useGame.setState(patch)
  useGame.getState().start()
  placePlayer(s.pos.x, s.pos.z, s.pos.yaw)
}

/** 새로 시작: 옛 저장은 지우고 */
export function newGame() {
  clearSave()
  useGame.getState().start()
}

let installed = false
/** 자동 저장: 몇 초마다, 그리고 창을 닫을 때 */
export function installAutosave() {
  if (installed || typeof window === 'undefined') return
  installed = true
  setInterval(writeSave, 3000)
  window.addEventListener('pagehide', writeSave)
  // 파티가 열리면 이번 판은 끝 — 저장 지우기
  useGame.subscribe((g, prev) => {
    if (g.party && !prev.party) clearSave()
  })
}
