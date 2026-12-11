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
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [ready])
  // 진짜 진행도: 맵이 놓이면 30%, 나머지 70%는 모양 빚기
  const target = ready ? 1 : (worldReady ? 0.3 : 0.08) + 0.7 * (requested ? done / requested : 0)
  // 보여 주는 값은 목표를 향해 조금씩 기어가요 (멈춘 것처럼 안 보이게, 끝나기 전엔 97%까지만)
  const [shown, setShown] = useState(0.03)
  useEffect(() => {
    const id = setInterval(() => {
      setShown((v) => {
        if (ready) return 1
        const cap = ready ? 1 : Math.min(0.97, target + 0.12)
        const goal = Math.max(v, Math.min(cap, target))
        return v + Math.max((goal - v) * 0.25, v < cap ? 0.004 : 0)
      })
    }, 120)
    return () => clearInterval(id)
  }, [target, ready])
  if (gone) return null
  return (
    <div className={`loading${ready && shown >= 1 ? ' leaving' : ''}`}>
      <div className="loading-flake">❄️</div>
      <p className="loading-text">
        로딩 중
        <span className="dots" aria-hidden>
          <i>.</i>
          <i>.</i>
          <i>.</i>
        </span>
      </p>
      <div className="loading-bar">
        <span className="fill" style={{ transform: `scaleX(${Math.min(1, shown)})` }} />
      </div>
      <p className="loading-pct">{Math.round(Math.min(1, shown) * 100)}%</p>
      <p className="loading-sub">친구들이랑 마을을 꼼꼼히 빚고 있어요</p>
    </div>
  )
}
