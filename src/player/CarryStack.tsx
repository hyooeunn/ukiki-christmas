import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { Group } from 'three'
import { useGame } from '../game/store'
import { ItemModel } from '../items/ItemModel'
import { ITEM_HEIGHT } from '../items/itemShapes'
import type { MotionState } from './Monsoong'

const BASE_Y = 1.56
const SCALE = 1

const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2)

/**
 * 🧺 몽숭이 머리 위에 쌓인 물건들.
 * 담은 물건(장바구니)과 산 물건이 차곡차곡 쌓이고, 걸을수록 위쪽이 더 흔들흔들해요.
 */
export function CarryStack({ motion }: { motion: RefObject<MotionState> }) {
  const inventory = useGame((s) => s.inventory)
  const basket = useGame((s) => s.basket)
  const items = [...inventory, ...basket]
  const group = useRef<Group>(null)
  const born = useRef(new Map<string, number>())
  const sway = useRef(0)

  useFrame((state, delta) => {
    const g = group.current
    if (!g) return
    const t = state.clock.elapsedTime
    const speed = Math.min(motion.current?.speed ?? 0, 1.6)
    // 흔들림 세기는 부드럽게 따라가요
    sway.current += (speed - sway.current) * (1 - Math.exp(-4 * delta))

    // 빠진 물건은 기록에서 지우기 (다시 담으면 또 뿅 하고 나타나게)
    for (const key of born.current.keys()) if (!items.includes(key as never)) born.current.delete(key)

    let y = BASE_Y
    g.children.forEach((child, i) => {
      const id = items[i]
      if (!id) return
      if (!born.current.has(id)) born.current.set(id, t)
      const age = t - born.current.get(id)!
      const pop = easeOutBack(Math.min(age / 0.35, 1))
      const k = (i + 1) * (0.25 + sway.current)
      child.position.set(Math.sin(t * 6 + i) * 0.012 * k, y + (1 - Math.min(age / 0.35, 1)) * 0.4, -0.04)
      child.rotation.set(Math.sin(t * 5.5 - i * 0.6) * 0.03 * k, i * 0.7, Math.sin(t * 7 - i * 0.5) * 0.045 * k)
      child.scale.setScalar(Math.max(SCALE * pop, 0.0001))
      y += ITEM_HEIGHT[id] * SCALE
    })
  })

  return (
    <group ref={group}>
      {items.map((id) => (
        <group key={id} scale={0.0001}>
          <ItemModel id={id} />
        </group>
      ))}
    </group>
  )
}
