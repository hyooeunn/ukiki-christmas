import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Vector3, type Group } from 'three'
import { CREAM_SLOTS, type Dollop, type Topping, type ToppingId } from '../game/cake'
import { getFelt } from '../world/felt'
import { Felt } from '../world/soft'
import { CakeModel, ToppingModel } from './CakeModel'
import { CAKE_TOP } from './cakeShape'
import { pipingBagGeometry, spatulaGeometry } from './fruitShapes'
import { usePointerDown } from './usePointerDown'

/** 🍦 크림 바르기 · 🧁 크림 짜기 · 🍓 토핑 올리기 */

const toolMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.4 })
/** 계산용 임시 벡터 */
const local = new Vector3()
/** 돌림판 위 케이크 바닥 높이 */
const BASE = 0.08

function Turntable() {
  return (
    <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.66, 0.7, 0.08, 48]} />
      <Felt color="#a9cfe6" />
    </mesh>
  )
}

/** 케이크 윗면(크림 송이·토핑 위 포함)을 찍었는지 */
const onTop = (local: Vector3) => local.y > CAKE_TOP - 0.1 && Math.hypot(local.x, local.z) < 0.5

// ───────────────────────────────── ③ 크림 바르기 (스패출러)
function paintSlot(arr: Float32Array, base: number, idx: number, amount: number) {
  for (const [o, k] of [
    [0, 1],
    [-1, 0.55],
    [1, 0.55],
  ] as const) {
    const i = (idx + o + CREAM_SLOTS) % CREAM_SLOTS
    arr[base + i] = Math.min(1, arr[base + i] + amount * k)
  }
}

export function FrostScene({ bake, side, top, onPaint }: { bake: number; side: Float32Array; top: Float32Array; onPaint: () => void }) {
  const table = useRef<Group>(null)
  const tool = useRef<Group>(null)
  const downRef = usePointerDown()
  const onSide = useRef(false)

  useFrame((state, dt) => {
    if (table.current) table.current.rotation.y += Math.min(dt, 0.05) * 0.7
    const t = tool.current
    if (!t) return
    // 윗면은 날을 눕혀서, 옆면은 날을 세워서 슥슥
    const wantX = onSide.current ? -1.25 : 0.5
    t.rotation.x += (wantX - t.rotation.x) * 0.2
    t.rotation.z = downRef.current ? Math.sin(state.clock.elapsedTime * 12) * 0.08 : 0
  })

  const move = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (!table.current) return
    local.copy(e.point)
    table.current.worldToLocal(local)
    const r = Math.hypot(local.x, local.z)
    const top01 = local.y > 0.3 && r < 0.46
    onSide.current = !top01
    // 날 끝이 닿은 자리에 오도록 (손잡이는 오른쪽 앞)
    tool.current?.position.set(e.point.x + 0.16, e.point.y + 0.01, e.point.z + (top01 ? 0 : 0.05))
    if (!downRef.current) return
    const a01 = (Math.atan2(local.z, local.x) + Math.PI) / (Math.PI * 2)
    const idx = Math.floor(a01 * CREAM_SLOTS) % CREAM_SLOTS
    if (top01) paintSlot(top, r < 0.27 ? 0 : CREAM_SLOTS, idx, 0.45)
    else paintSlot(side, 0, idx, 0.45)
    onPaint()
  }

  return (
    <group>
      <Turntable />
      <group ref={table} position={[0, BASE, 0]} onPointerMove={move} onPointerDown={(e) => ((downRef.current = true), move(e))}>
        <CakeModel bake={bake} showCream coverSide={side} coverTop={top} />
      </group>
      <group ref={tool} position={[0.55, 0.5, 0.3]}>
        <mesh geometry={spatulaGeometry()} material={toolMat} position-x={0.17} castShadow />
      </group>
    </group>
  )
}

// ───────────────────────────────── ④ 크림 짜기 (짤주머니)
export type PipeMode = 'dot' | 'line'

export function PipeScene({
  bake,
  side,
  top,
  dollops,
  strokes,
  mode,
  creamLeft,
  onAdd,
  onGrow,
  onStroke,
}: {
  bake: number
  side: Float32Array
  top: Float32Array
  dollops: Dollop[]
  strokes: number[][]
  mode: PipeMode
  /** 남은 크림 (송이 하나 = 1) */
  creamLeft: number
  onAdd: (d: Dollop) => void
  onGrow: (s: number) => void
  /** 줄 긋기: 새 줄이면 start=true, 이어서 점을 붙이면 false */
  onStroke: (pt: [number, number, number], start: boolean) => void
}) {
  const bag = useRef<Group>(null)
  const squeeze = useRef<Group>(null)
  const downRef = usePointerDown()
  const growing = useRef<number | null>(null)
  const drawing = useRef<[number, number, number] | null>(null)
  const empty = creamLeft < 1

  useFrame((state, dt) => {
    const s = growing.current
    if (s !== null) {
      if (!downRef.current) growing.current = null
      else {
        // 누르고 있는 동안 송이가 점점 커져요
        const next = Math.min(1.6, s + Math.min(dt, 0.1) * 1.4)
        growing.current = next
        onGrow(next)
      }
    }
    if (drawing.current && !downRef.current) drawing.current = null
    if (squeeze.current) {
      const pressing = growing.current !== null || drawing.current !== null
      const k = pressing ? 0.82 + Math.sin(state.clock.elapsedTime * 18) * 0.03 : 1
      squeeze.current.scale.x += (k - squeeze.current.scale.x) * 0.3
      squeeze.current.scale.z = squeeze.current.scale.x
    }
  })

  const toLocal = (e: ThreeEvent<PointerEvent>) => {
    local.copy(e.point)
    local.y -= BASE
    return onTop(local) ? local : null
  }

  return (
    <group>
      <Turntable />
      <group
        position={[0, BASE, 0]}
        onPointerMove={(e) => {
          e.stopPropagation()
          bag.current?.position.set(e.point.x, e.point.y + 0.02, e.point.z)
          const last = drawing.current
          if (!last || !downRef.current) return
          const p = toLocal(e)
          if (!p || creamLeft <= 0) return
          // 너무 촘촘하지 않게, 크림 줄 위에 겹쳐도 살짝만 올라가게
          if (Math.hypot(p.x - last[0], p.z - last[2]) < 0.014) return
          const pt: [number, number, number] = [p.x, Math.min(p.y, last[1] + 0.02) - 0.006, p.z]
          drawing.current = pt
          onStroke(pt, false)
        }}
        onPointerDown={(e) => {
          e.stopPropagation()
          bag.current?.position.set(e.point.x, e.point.y + 0.02, e.point.z)
          const p = toLocal(e)
          if (!p || empty) return
          downRef.current = true
          if (mode === 'line') {
            const pt: [number, number, number] = [p.x, p.y - 0.006, p.z]
            drawing.current = pt
            onStroke(pt, true)
            return
          }
          growing.current = 0.6
          onAdd({ x: p.x, y: p.y - 0.012, z: p.z, s: 0.6, rot: Math.random() * Math.PI * 2 })
        }}
      >
        <CakeModel bake={bake} showCream coverSide={side} coverTop={top} dollops={dollops} strokes={strokes} />
      </group>
      <group ref={bag} position={[0.45, 0.6, 0.3]}>
        <group ref={squeeze} rotation={[0.25, 0, -0.3]}>
          <mesh geometry={pipingBagGeometry()} material={toolMat} castShadow />
        </group>
      </group>
    </group>
  )
}

// ───────────────────────────────── ⑤ 토핑 (돌리고 눕혀서 올리기)
export function TopScene({
  bake,
  showCream,
  side,
  top,
  dollops,
  strokes,
  toppings,
  selected,
  rot,
  lay,
  onRotate,
  onPlace,
}: {
  bake: number
  showCream: boolean
  side: Float32Array
  top: Float32Array
  dollops: Dollop[]
  strokes: number[][]
  toppings: Topping[]
  selected: ToppingId | null
  rot: number
  lay: boolean
  onRotate: (delta: number) => void
  onPlace: (t: Topping) => void
}) {
  const [hover, setHover] = useState<{
    x: number
    y: number
    z: number
  } | null>(null)
  const ghost = useRef<Group>(null)
  const { gl } = useThree()

  // 마우스 휠로 빙글
  const rotateRef = useRef(onRotate)
  useEffect(() => {
    rotateRef.current = onRotate
  })
  useEffect(() => {
    const el = gl.domElement
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      rotateRef.current(Math.sign(e.deltaY) * 0.3)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [gl])

  useFrame((state) => {
    if (ghost.current) {
      ghost.current.rotation.y += (rot - ghost.current.rotation.y) * 0.35
      ghost.current.position.y = (hover?.y ?? 0) + BASE + 0.02 + Math.sin(state.clock.elapsedTime * 5) * 0.012
    }
  })

  const toLocal = (e: ThreeEvent<PointerEvent>) => {
    local.copy(e.point)
    local.y -= BASE
    return onTop(local) ? { x: local.x, y: local.y - 0.01, z: local.z } : null
  }

  return (
    <group>
      <Turntable />
      <group
        position={[0, BASE, 0]}
        onPointerMove={(e) => {
          e.stopPropagation()
          setHover(toLocal(e))
        }}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => {
          e.stopPropagation()
          const p = toLocal(e)
          if (!p || !selected) return
          onPlace({ id: selected, x: p.x, y: p.y, z: p.z, rot, lay })
        }}
      >
        <CakeModel bake={bake} showCream={showCream} coverSide={side} coverTop={top} dollops={dollops} strokes={strokes} toppings={toppings} />
      </group>
      {/* 놓기 전에 미리 보기 — 마우스 밑에서 동동 */}
      {hover && selected && (
        <group ref={ghost} position={[hover.x, hover.y + BASE, hover.z]} rotation-y={rot}>
          <ToppingModel id={selected} lay={lay} />
          <mesh position-y={0.004} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.05, 0.062, 28]} />
            <meshBasicMaterial color="#d65a4f" transparent opacity={0.55} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  )
}
