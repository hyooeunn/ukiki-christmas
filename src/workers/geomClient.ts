import { useEffect, useState, useSyncExternalStore } from 'react'
import { BufferAttribute, BufferGeometry } from 'three'
import { GEOM_JOBS, type GeomArgs, type GeomKind } from './geomJobs'

/**
 * 무거운 메쉬는 일꾼 여럿에게 나눠 맡기고, 다 되면 받아서 써요.
 * 같은 주문은 한 번만 — 결과는 여기 모아 두고 다 같이 나눠 써요.
 */

type Reply = { id: number; attrs?: Record<string, { array: Float32Array; itemSize: number }>; index?: Uint32Array | null; error?: string }

const done = new Map<string, BufferGeometry>()
const pending = new Map<string, Promise<BufferGeometry>>()
const waiting = new Map<number, (r: Reply) => void>()
let nextId = 1

type Slot = { worker: Worker; busy: number }
let pool: Slot[] | null = null
function workers(): Slot[] {
  if (pool) return pool
  pool = []
  try {
    const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1))
    for (let i = 0; i < n; i++) {
      const worker = new Worker(new URL('./geom.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e: MessageEvent<Reply>) => {
        const cb = waiting.get(e.data.id)
        waiting.delete(e.data.id)
        cb?.(e.data)
      }
      pool.push({ worker, busy: 0 })
    }
  } catch {
    pool = []
  }
  return pool
}

// ── 로딩 진행도 (몇 개 주문했고 몇 개 받았는지) ──
let progress = { requested: 0, done: 0 }
const listeners = new Set<() => void>()
const bump = (d: Partial<typeof progress>) => {
  progress = { requested: progress.requested + (d.requested ?? 0), done: progress.done + (d.done ?? 0) }
  listeners.forEach((l) => l())
}
export function useGeometryProgress() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => progress,
  )
}

const keyOf = (kind: GeomKind, args: unknown[]) => kind + JSON.stringify(args)

function buildHere<K extends GeomKind>(kind: K, args: GeomArgs<K>) {
  return (GEOM_JOBS[kind] as (...a: unknown[]) => BufferGeometry)(...args)
}

/** 메쉬 주문 — 이미 있으면 바로, 없으면 한가한 일꾼에게 */
export function requestGeometry<K extends GeomKind>(kind: K, ...args: GeomArgs<K>): Promise<BufferGeometry> {
  const key = keyOf(kind, args)
  const ready = done.get(key)
  if (ready) return Promise.resolve(ready)
  const p0 = pending.get(key)
  if (p0) return p0
  const slots = workers()
  bump({ requested: 1 })
  const p = new Promise<BufferGeometry>((resolve) => {
    const finish = (geo: BufferGeometry) => {
      bump({ done: 1 })
      geo.userData.geomArgs = args
      done.set(key, geo)
      pending.delete(key)
      resolve(geo)
    }
    if (slots.length === 0) return finish(buildHere(kind, args))
    const slot = slots.reduce((a, b) => (b.busy < a.busy ? b : a))
    slot.busy++
    const id = nextId++
    waiting.set(id, (r) => {
      slot.busy--
      if (!r.attrs) return finish(buildHere(kind, args))
      const geo = new BufferGeometry()
      for (const [name, a] of Object.entries(r.attrs)) geo.setAttribute(name, new BufferAttribute(a.array, a.itemSize))
      if (r.index) geo.setIndex(new BufferAttribute(r.index, 1))
      geo.computeBoundingSphere()
      finish(geo)
    })
    slot.worker.postMessage({ id, kind, args })
  })
  pending.set(key, p)
  return p
}

/** 다 빚어진 메쉬가 있으면 바로 */
export function peekGeometry<K extends GeomKind>(kind: K, ...args: GeomArgs<K>) {
  return done.get(keyOf(kind, args))
}

/**
 * 컴포넌트에서 쓰는 메쉬 — 아직 빚는 중이면 null (keep이면 직전 메쉬를 계속 보여 줘요).
 */
export function useGeometry<K extends GeomKind>(kind: K, args: GeomArgs<K>, keep = false): BufferGeometry | null {
  const key = keyOf(kind, args)
  const ready = done.get(key) ?? null
  const [last, setLast] = useState<{ key: string; geo: BufferGeometry } | null>(ready && { key, geo: ready })
  if (ready && last?.key !== key) setLast({ key, geo: ready })
  useEffect(() => {
    if (done.has(key)) return
    let alive = true
    requestGeometry(kind, ...args).then((geo) => alive && setLast({ key, geo }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  if (ready) return ready
  if (last && (keep || last.key === key)) return last.geo
  return null
}
