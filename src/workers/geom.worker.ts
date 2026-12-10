import { GEOM_JOBS, type GeomKind } from './geomJobs'

/** 🧶 메쉬 빚는 일꾼 — 받은 주문대로 빚어서 배열만 돌려보내요 */
type Job = { id: number; kind: GeomKind; args: unknown[] }

self.onmessage = (e: MessageEvent<Job>) => {
  const { id, kind, args } = e.data
  try {
    const geo = (GEOM_JOBS[kind] as (...a: unknown[]) => import('three').BufferGeometry)(...args)
    const attrs: Record<string, { array: ArrayLike<number> & { buffer: ArrayBufferLike; slice(): unknown }; itemSize: number }> = {}
    const transfer: ArrayBuffer[] = []
    for (const [name, attr] of Object.entries(geo.attributes)) {
      // 일꾼 쪽 캐시가 망가지지 않게 복사해서 보내요
      const array = (attr.array as Float32Array).slice()
      attrs[name] = { array, itemSize: attr.itemSize }
      transfer.push(array.buffer as ArrayBuffer)
    }
    const index = geo.index ? (geo.index.array as Uint32Array).slice() : null
    if (index) transfer.push(index.buffer as ArrayBuffer)
    self.postMessage({ id, attrs, index }, { transfer })
  } catch (err) {
    self.postMessage({ id, error: String(err) })
  }
}
