import { placePlayer } from '../party/stage'

/** 🚪 문을 지나 다른 곳으로 — 화면이 살짝 어두워졌다 밝아지는 사이에 순간이동 */
const listeners = new Set<() => void>()
export function onTravel(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
export function travel(x: number, z: number, yaw = 0) {
  listeners.forEach((l) => l())
  setTimeout(() => placePlayer(x, z, yaw), 260)
}
