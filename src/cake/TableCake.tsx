import { useMemo } from 'react'
import { useGame } from '../game/store'
import { CakeModel } from './CakeModel'

/** 🍰 완성한 케이크 — 거실 식탁 위에 그대로 올라가요 */
export function TableCake() {
  const cake = useGame((s) => s.cake)
  const side = useMemo(() => (cake ? Float32Array.from(cake.coverSide) : undefined), [cake])
  const top = useMemo(() => (cake ? Float32Array.from(cake.coverTop) : undefined), [cake])
  if (!cake) return null
  return (
    <group position={[4.6, 0.79, 1.0]} rotation-y={0.4}>
      {/* 케이크 접시 */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <cylinderGeometry args={[0.42, 0.38, 0.03, 40]} />
        <meshStandardMaterial color="#fbf8f2" roughness={0.8} />
      </mesh>
      <CakeModel
        bake={cake.bake}
        showCream={cake.cream !== null}
        coverSide={side}
        coverTop={top}
        dollops={cake.dollops}
        strokes={cake.strokes}
        toppings={cake.toppings}
        position={[0, 0.03, 0]}
        scale={0.62}
      />
    </group>
  )
}
