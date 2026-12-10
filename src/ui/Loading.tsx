import { useEffect, useState } from 'react'
import { useGeometryProgress } from '../workers/geomClient'
import { world } from './loadingState'

/**
 * ⏳ 로딩 중 — 맵과 친구들 모양이 다 빚어질 때까지 눈송이가 빙글빙글.
 * 다 되면 스르르 사라져요.
 */
export function Loading() {
  const { requested, done } = useGeometryProgress()
  const [worldReady, setWorldReady] = useState(world.ready)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    const l = () => setWorldReady(true)
    world.listeners.add(l)
    return () => {
      world.listeners.delete(l)
    }
  }, [])
  const ready = worldReady && requested > 0 && done >= requested
  useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => setGone(true), 700)
    return () => clearTimeout(t)
  }, [ready])
  if (gone) return null
  const pct = requested ? Math.round((done / requested) * 100) : 0
  return (
    <div className={`loading${ready ? ' leaving' : ''}`}>
      <div className="loading-flake">❄️</div>
      <p className="loading-text">
        로딩 중<span className="dots" />
      </p>
      <div className="loading-bar">
        <span style={{ width: `${worldReady ? Math.max(8, pct) : 4}%` }} />
      </div>
      <p className="loading-sub">친구들이랑 마을을 꼼꼼히 빚고 있어요</p>
    </div>
  )
}
