import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { MeshStandardMaterial, type Group } from 'three'
import { guideTargets, taskTarget, todayTasks, type GuideTarget } from '../game/guide'
import { useGame } from '../game/store'
import { playerPos } from '../player/playerPos'
import { sdRoundCone, sdSphere, smin } from '../sdf/sdf'
import { buildGeometry, lazy } from '../world/geometry'

/**
 * 🧭 길 찾기
 * [G] → 몽숭이 발밑에 목적지 쪽을 가리키는 화살표, 목적지 위엔 벽 너머로도 보이는 동동 핀.
 * 다시 [G] → 다음 목적지. 도착하면 저절로 꺼져요.
 */

const ARRIVE = 1.7

function current(): GuideTarget | null {
  const g = useGame.getState()
  if (g.guideTask) return taskTarget(g.guideTask, g, playerPos)
  if (g.guide < 0) return null
  return guideTargets(g, playerPos)[g.guide] ?? null
}

// ── 3D: 발밑 화살표 + 목적지 핀 ──
const arrowGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      // 납작한 물방울 화살촉 (+z 방향)
      const d = smin(sdRoundCone(x, y * 3, z, [0, 0, -0.05], [0, 0, 0.26], 0.15, 0.03), sdSphere(x, y * 3, z, [0, 0, -0.08], 0.12), 0.06)
      return d / 3
    },
    { min: [-0.2, -0.08, -0.25], max: [0.2, 0.08, 0.32] },
    0.012,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.set('#ffffff'),
  ),
)
const pinGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdSphere(x, y, z, [0, 0.32, 0], 0.2), sdRoundCone(x, y, z, [0, 0.25, 0], [0, 0, 0], 0.13, 0.02), 0.08),
    { min: [-0.25, -0.05, -0.25], max: [0.25, 0.56, 0.25] },
    0.015,
    (x, y, z, _nx, _ny, _nz, out) => (Math.hypot(x, y - 0.33, z) < 0.09 ? out.set('#fffaf3') : out.set('#ffffff')),
  ),
)
const arrowMat = new MeshStandardMaterial({ color: '#ff4f45', emissive: '#e8322a', emissiveIntensity: 0.45, roughness: 0.55, vertexColors: true })
// 벽·지붕 너머로도 보이게
const pinMat = new MeshStandardMaterial({ color: '#ff4f45', emissive: '#e8322a', emissiveIntensity: 0.6, roughness: 0.5, vertexColors: true, depthTest: false, transparent: true })

export function GuideWorld() {
  const arrow = useRef<Group>(null)
  const pin = useRef<Group>(null)
  useFrame((state) => {
    // 가이드 보던 일이 끝나면 저절로 꺼져요
    const g0 = useGame.getState()
    if (g0.guideTask && todayTasks(g0).find((k) => k.id === g0.guideTask)?.done) g0.stopGuide()
    const t = current()
    const a = arrow.current
    const p = pin.current
    if (!a || !p) return
    a.visible = p.visible = !!t
    if (!t) return
    const dx = t.x - playerPos.x
    const dz = t.z - playerPos.z
    const d = Math.hypot(dx, dz)
    if (d < ARRIVE) {
      const g = useGame.getState()
      g.stopGuide()
      g.showToast(`🧭 도착! ${t.label}`)
      return
    }
    const time = state.clock.elapsedTime
    const ux = dx / d
    const uz = dz / d
    const r = 1.05 + Math.sin(time * 5) * 0.08
    a.position.set(playerPos.x + ux * r, 0.08, playerPos.z + uz * r)
    a.rotation.y = Math.atan2(ux, uz)
    p.position.set(t.x, 2.3 + Math.sin(time * 3) * 0.12, t.z)
    p.rotation.y = time * 1.5
  })
  return (
    <>
      <group ref={arrow} visible={false}>
        <mesh geometry={arrowGeometry()} material={arrowMat} />
      </group>
      <group ref={pin} visible={false}>
        <mesh geometry={pinGeometry()} material={pinMat} renderOrder={20} />
      </group>
    </>
  )
}

// ── HUD: 어디로 가는지 + 남은 거리 ──
export function GuideChip() {
  const on = useGame((s) => s.guide >= 0 || s.guideTask !== null)
  const [info, setInfo] = useState<{ label: string; dist: number; n: number; i: number } | null>(null)
  useEffect(() => {
    if (!on) return
    const tick = () => {
      const g = useGame.getState()
      if (g.guideTask) {
        const t = taskTarget(g.guideTask, g, playerPos)
        return setInfo(t ? { label: t.label, dist: Math.hypot(t.x - playerPos.x, t.z - playerPos.z), n: 0, i: 0 } : null)
      }
      const list = guideTargets(g, playerPos)
      const t = list[g.guide]
      setInfo(t ? { label: t.label, dist: Math.hypot(t.x - playerPos.x, t.z - playerPos.z), n: list.length, i: g.guide } : null)
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [on])
  if (!on || !info) {
    return (
      <div className="felt guide-chip off">
        🧭 길 찾기 <kbd>G</kbd>
      </div>
    )
  }
  return (
    <div className="felt guide-chip">
      <span className="to">🧭 {info.label}</span>
      <b>{Math.round(info.dist)}m</b>
      <span className="next">
        {info.n > 0 ? (
          <>
            {info.i + 1}/{info.n} · <kbd>G</kbd> {info.i + 1 < info.n ? '다음' : '끄기'}
          </>
        ) : (
          <>
            <kbd>G</kbd> 끄기
          </>
        )}
      </span>
    </div>
  )
}
