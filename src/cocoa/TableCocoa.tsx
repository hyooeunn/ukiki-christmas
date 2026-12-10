import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, MeshBasicMaterial, type Group } from 'three'
import { MUG_COLORS } from '../game/cocoa'
import { useGame } from '../game/store'
import { getFelt } from '../world/felt'
import { cocoaColor, marshmallowGeometry, MUG, mugGeometry, steamGeometry } from './cocoaShapes'

/** ☕ 식탁 위 코코아 다섯 잔 — 케이크 둘레에 빙 둘러, 김이 모락모락 */
const TABLE = { x: 4.6, y: 0.79, z: 1.0 }
const mat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.5 })
const steamMat = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false })

export function TableCocoa() {
  const cocoa = useGame((s) => s.cocoa)
  const steam = useRef<Group>(null)
  const color = useMemo(() => cocoaColor(1, cocoa?.milk ?? true, new Color()), [cocoa?.milk])
  useFrame((state) => {
    steam.current?.children.forEach((c, k) => {
      const ph = (state.clock.elapsedTime * 0.3 + k * 0.23) % 1
      c.position.y = 0.32 + ph * 0.4
      c.scale.setScalar(0.025 * Math.sin(ph * Math.PI) + 0.0001)
    })
  })
  if (!cocoa) return null
  return (
    <group position={[TABLE.x, TABLE.y, TABLE.z]}>
      <group ref={steam}>
        {cocoa.mugs.map((_, k) => {
          const a = -Math.PI / 2 + (k - 2) * 0.62
          return <mesh key={k} geometry={steamGeometry()} material={steamMat} position={[Math.cos(a) * 0.56, 0.4, Math.sin(a) * 0.56 + 0.05]} />
        })}
      </group>
      {cocoa.mugs.map((fill, k) => {
        // 식탁 앞쪽 반원에 다섯 잔
        const a = Math.PI / 2 + (k - 2) * 0.62
        const x = Math.cos(a) * 0.56
        const z = Math.sin(a) * 0.56
        const f = Math.min(fill, 1)
        const surfaceY = MUG.bottom + (MUG.top - MUG.bottom) * f
        return (
          <group key={k} position={[x, 0, z]} rotation-y={-a} scale={0.75}>
            <mesh geometry={mugGeometry(MUG_COLORS[k])} material={mat} castShadow receiveShadow />
            {f > 0.05 && (
              <mesh position-y={surfaceY} rotation-x={-Math.PI / 2}>
                <circleGeometry args={[MUG.r - 0.004, 24]} />
                <meshStandardMaterial color={color} roughness={0.3} />
              </mesh>
            )}
            {Array.from({ length: cocoa.marshmallows[k] ?? 0 }, (_, m) => (
              <mesh key={m} geometry={marshmallowGeometry()} material={mat} position={[Math.cos(m * 2.2 + k) * 0.06, surfaceY - 0.01, Math.sin(m * 2.2 + k) * 0.06]} rotation={[0.3, m, 0.2]} />
            ))}
          </group>
        )
      })}
    </group>
  )
}
