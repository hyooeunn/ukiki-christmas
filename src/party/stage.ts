import { Vector3 } from 'three'
import type { FriendId } from '../game/friendsData'

/**
 * 🎉 파티 무대 — 연출 중 카메라·몽숭이 자리를 Player와 나눠 쓰는 공유 상태
 */

/** 단체사진 자리 (트리 앞, 식탁 뒤) — 왼쪽부터 */
export const SPOTS: Record<FriendId | 'me', { x: number; z: number }> = {
  momo: { x: 3.5, z: -1.35 },
  gomi: { x: 4.4, z: -1.85 },
  me: { x: 5.3, z: -1.45 },
  ppiyak: { x: 6.2, z: -1.85 },
  peng: { x: 7.1, z: -1.35 },
}
/** 현관 밖에서 들어오는 길 */
export const DOOR_OUT = { x: 0, z: -8.2 }
export const DOOR_IN = { x: 0.2, z: -4.6 }

export const partyCam = {
  active: false,
  pos: new Vector3(),
  look: new Vector3(),
}

/** 몽숭이를 사진 자리에 세워요 (version이 바뀌면 Player가 순간이동) */
export const playerSpot = { version: 0, x: 0, z: 0, yaw: 0 }
export function placePlayer(x: number, z: number, yaw = 0) {
  playerSpot.x = x
  playerSpot.z = z
  playerSpot.yaw = yaw
  playerSpot.version++
}

/** 사진 찍기 (캔버스 그대로) — PartyWorld가 등록해 둬요 */
export const camera = { capture: (): string | null => null }
