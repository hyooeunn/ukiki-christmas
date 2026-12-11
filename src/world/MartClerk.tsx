import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { Character, type MotionState } from '../characters/Character'
import { clerkSpec } from '../characters/friends'
import { useGame } from '../game/store'
import { playerPos } from '../player/playerPos'

/** 🐱 마트 점원 냥이 — 계산대 뒤에 서서, 몽숭이가 가까이 오면 고개를 돌려 바라봐요 */
export function MartClerk({ position, facing = 0 }: { position: [number, number, number]; facing?: number }) {
  const root = useRef<Group>(null)
  const motion = useRef<MotionState>({ speed: 0 })
  const hop = useRef(0)
  const wasNear = useRef(false)
  const lastGreet = useRef(-100)

  useFrame((state, dt) => {
    const g = root.current
    if (!g) return
    const dx = playerPos.x - position[0]
    const dz = playerPos.z - position[2]
    const dist = Math.hypot(dx, dz)
    const near = dist < 5
    // 처음 다가오면 반갑게 콩!
    if (near && !wasNear.current) {
      hop.current = 1
      // 들어오면 인사 (너무 자주는 말고)
      const g = useGame.getState()
      if (g.started && !g.party && state.clock.elapsedTime - lastGreet.current > 40) {
        lastGreet.current = state.clock.elapsedTime
        g.sayNpc('어서 오라냥! 🐾', [position[0], position[1] + 2.1, position[2]], 2600)
      }
    }
    wasNear.current = near
    const rel = Math.atan2(Math.sin(Math.atan2(dx, dz) - facing), Math.cos(Math.atan2(dx, dz) - facing))
    const target = facing + (near ? Math.max(-1.1, Math.min(1.1, rel)) : 0)
    g.rotation.y += (target - g.rotation.y) * Math.min(1, dt * 4)
    hop.current = Math.max(0, hop.current - dt * 1.6)
    const t = state.clock.elapsedTime
    g.position.y = position[1] + Math.abs(Math.sin(hop.current * Math.PI * 2)) * 0.18 * hop.current + Math.sin(t * 2.2) * 0.01
  })

  return (
    <group ref={root} position={position} rotation-y={facing} scale={0.95}>
      <Character spec={clerkSpec} motion={motion} timeOffset={1.3} />
    </group>
  )
}
