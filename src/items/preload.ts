import { ITEM_GEOMETRY } from './sdfItems'

/**
 * 상품 메쉬를 한가할 때 하나씩 미리 만들어 둬요.
 * 계산대에서 계산할 때 머리 위에 다섯 개가 한꺼번에 생기면서 멈칫하지 않게.
 */
export function preloadItems() {
  const jobs = Object.values(ITEM_GEOMETRY)
  const idle =
    (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ??
    ((cb: () => void) => setTimeout(cb, 60))
  const next = () => {
    const job = jobs.shift()
    if (!job) return
    job()
    idle(next)
  }
  idle(next)
}
