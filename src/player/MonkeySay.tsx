import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { useGame } from '../game/store'
import { playerPos } from './playerPos'

/** 💭 몽숭이 머리 위에 뜨는 혼잣말 말풍선 */
export function MonkeySay() {
  const line = useGame((s) => s.monkeyLine)
  const group = useRef<Group>(null)
  useFrame(() => group.current?.position.set(playerPos.x, 2.15, playerPos.z))
  return (
    <group ref={group}>
      {line && (
        <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div key={line.id} className="felt monkey-say">
            {line.text}
          </div>
        </Html>
      )}
    </group>
  )
}
