/** 큰 맵이 다 놓였는지 (Suspense 안쪽에서 켜요) */
export const world = { ready: false, listeners: new Set<() => void>() }
export function markWorldReady() {
  world.ready = true
  world.listeners.forEach((l) => l())
}
