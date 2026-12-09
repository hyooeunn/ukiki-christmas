import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useRef } from 'react'
import { MeshPhysicalMaterial, type Group, type Mesh } from 'three'
import { ItemModel } from '../items/ItemModel'
import { getFelt } from '../world/felt'
import { Felt } from '../world/soft'
import { berryCapGeometry, berryGeometry, berryHalfGeometry, boardGeometry, hulledBerryGeometry, knifeGeometry, STRAWBERRY_DIRT } from './fruitShapes'
import { bowlGeometry } from './kitchenProps'
import { CUT_X, type CutState, type WashFruit } from './prep'
import { usePointerDown } from './usePointerDown'

/**
 * 🍓 과일 손질 장면
 * ① 물 담은 그릇에서 문질러 씻기 (흙 알갱이가 사라지고 거품이 보글보글)
 * ② 도마 위에서 칼로 톡 — 꼭지 따기, 한 번 더 톡 — 반 자르기
 */

const fruitMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.45 })
const berryMat = new MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.9,
  sheen: 0.6,
  sheenColor: '#b9c3ff',
})
const dirtMat = getFelt('#8d6b4b', { fuzz: 1 })
const bubbleMat = new MeshPhysicalMaterial({
  color: '#ffffff',
  roughness: 0.15,
  transparent: true,
  opacity: 0.75,
  sheen: 1,
  sheenColor: '#bfe6ff',
})
const waterMat = new MeshPhysicalMaterial({
  color: '#a9dcf0',
  roughness: 0.15,
  transparent: true,
  opacity: 0.5,
  depthWrite: false,
})
const metalMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.35 })

const WATER_Y = 0.48
const BERRY_DIRT = [
  [0.05, 0.05, 0.02],
  [-0.03, 0.07, 0.045],
  [-0.02, 0.025, -0.05],
] as const

// ───────────────────────────────── ① 씻기
const BUBBLES = 28

export function WashScene({ fruits, washed, onWash }: { fruits: WashFruit[]; washed: number[]; onWash: (i: number, amount: number) => void }) {
  const downRef = usePointerDown()
  const last = useRef<{ x: number; z: number } | null>(null)
  const groups = useRef<(Group | null)[]>([])
  const wobbleRef = useRef(new Float32Array(16))
  const bubbles = useRef<(Mesh | null)[]>([])
  const lifeRef = useRef(Array.from({ length: BUBBLES }, () => ({ t: 1, x: 0, z: 0, s: 0 })))
  const nextBubble = useRef(0)
  const sponge = useRef<Group>(null)

  const move = (e: ThreeEvent<PointerEvent>) => {
    const p = e.point
    const r = Math.hypot(p.x, p.z)
    const k = r > 0.5 ? 0.5 / r : 1
    sponge.current?.position.set(p.x * k, WATER_Y + 0.06, p.z * k)
    if (!downRef.current) {
      last.current = null
      return
    }
    const prev = last.current
    last.current = { x: p.x, z: p.z }
    if (!prev) return
    const d = Math.hypot(p.x - prev.x, p.z - prev.z)
    if (d > 0.3 || d < 0.002) return
    fruits.forEach((f, i) => {
      if (Math.hypot(f.x - p.x, f.z - p.z) < (f.kind === 'strawberry' ? 0.13 : 0.09)) {
        onWash(i, d * 2.2)
        wobbleRef.current[i] = 1
      }
    })
    // 거품 보글
    const b = lifeRef.current[nextBubble.current]
    nextBubble.current = (nextBubble.current + 1) % BUBBLES
    b.t = 0
    b.x = p.x + (Math.random() - 0.5) * 0.08
    b.z = p.z + (Math.random() - 0.5) * 0.08
    b.s = 0.018 + Math.random() * 0.02
  }

  useFrame((state, dt) => {
    const time = state.clock.elapsedTime
    const wobble = wobbleRef.current
    fruits.forEach((_, i) => {
      const g = groups.current[i]
      if (!g) return
      wobble[i] = Math.max(0, wobble[i] - dt * 2.5)
      g.position.y = -0.05 + Math.sin(time * 1.6 + i) * 0.008
      g.rotation.z = Math.sin(time * 20 + i) * 0.15 * wobble[i]
    })
    lifeRef.current.forEach((b, i) => {
      const m = bubbles.current[i]
      if (!m) return
      b.t = Math.min(1, b.t + dt * 0.9)
      m.visible = b.t < 1
      m.position.set(b.x, WATER_Y + 0.01 + b.t * 0.12, b.z)
      m.scale.setScalar(b.s * (0.6 + b.t * 0.8) * (1 - Math.pow(b.t, 6)))
    })
    if (sponge.current) sponge.current.rotation.y = downRef.current ? Math.sin(time * 14) * 0.3 : 0
  })

  return (
    <group>
      <mesh geometry={bowlGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors fuzz={0.6} />
      </mesh>
      <mesh position-y={WATER_Y} rotation-x={-Math.PI / 2} material={waterMat}>
        <circleGeometry args={[0.6, 48]} />
      </mesh>
      {fruits.map((f, i) => {
        const dirt = 1 - Math.min(washed[i], 1)
        return (
          <group key={i} position={[f.x, WATER_Y, f.z]} rotation-y={f.tilt}>
            <group ref={(g) => void (groups.current[i] = g)}>
              {f.kind === 'strawberry' ? (
                // 물에 옆으로 둥둥
                <group rotation-x={1.25} position-z={-0.05} scale={0.46}>
                  <ItemModel id="strawberry" />
                  {STRAWBERRY_DIRT.map((p, j) => (
                    <mesh key={j} position={p as unknown as [number, number, number]} scale={0.03 * dirt} material={dirtMat}>
                      <sphereGeometry args={[1, 10, 8]} />
                    </mesh>
                  ))}
                </group>
              ) : (
                <group scale={1.25}>
                  <mesh geometry={berryGeometry()} material={berryMat} castShadow />
                  {BERRY_DIRT.map((p, j) => (
                    <mesh
                      key={j}
                      position={p as unknown as [number, number, number]}
                      scale={[0.012 * dirt, 0.007 * dirt, 0.012 * dirt]}
                      material={dirtMat}
                    >
                      <sphereGeometry args={[1, 10, 8]} />
                    </mesh>
                  ))}
                </group>
              )}
            </group>
          </group>
        )
      })}
      {Array.from({ length: BUBBLES }, (_, i) => (
        <mesh key={i} ref={(m) => void (bubbles.current[i] = m)} material={bubbleMat} visible={false}>
          <sphereGeometry args={[1, 12, 10]} />
        </mesh>
      ))}
      {/* 손에 든 수세미 대신 몽숭이 장갑 같은 둥근 거품 덩어리 */}
      <group ref={sponge} position={[0.3, WATER_Y + 0.06, 0.3]}>
        <mesh scale={[0.09, 0.05, 0.07]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          <meshPhysicalMaterial color="#ffd27a" roughness={0.95} sheen={1} sheenColor="#fff3c4" />
        </mesh>
        <mesh position={[0, -0.01, 0]} scale={[0.1, 0.03, 0.08]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshPhysicalMaterial color="#7fc08e" roughness={0.95} sheen={1} sheenColor="#d8ffe0" />
        </mesh>
      </group>
      {/* 마우스 위치를 읽는 보이지 않는 판 */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, WATER_Y, 0]}
        onPointerMove={move}
        onPointerDown={(e) => {
          downRef.current = true
          move(e)
        }}
      >
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

// ───────────────────────────────── ② 꼭지 따고 반 자르기
const BOARD_TOP = 0.07
const BERRY_SCALE = 0.42

export function CutScene({ cuts, onCut }: { cuts: CutState[]; onCut: (i: number) => void }) {
  const knife = useRef<Group>(null)
  const chop = useRef(0)

  const nearest = (x: number, z: number) => {
    let best = -1
    let bd = 0.14
    CUT_X.forEach((cx, i) => {
      const d = Math.hypot(cx - x, z)
      if (i < cuts.length && cuts[i] < 2 && d < bd) {
        bd = d
        best = i
      }
    })
    return best
  }

  useFrame((_, dt) => {
    chop.current = Math.max(0, chop.current - dt * 4)
    if (knife.current) {
      const c = chop.current
      knife.current.position.y = BOARD_TOP + 0.22 - Math.sin(c * Math.PI) * 0.2
    }
  })

  return (
    <group>
      <mesh geometry={boardGeometry()} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.95} sheen={0.4} sheenColor="#fff1dc" />
      </mesh>
      {cuts.map((c, i) => (
        <BoardBerry key={i} x={CUT_X[i]} state={c} />
      ))}
      <group ref={knife} position={[0.25, BOARD_TOP + 0.22, 0.05]}>
        {/* 칼날 가운데가 마우스 자리에 오도록 */}
        <mesh geometry={knifeGeometry()} material={metalMat} position-x={0.1} castShadow />
      </group>
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, BOARD_TOP, 0]}
        onPointerMove={(e) => knife.current?.position.set(e.point.x, knife.current.position.y, e.point.z)}
        onPointerDown={(e) => {
          knife.current?.position.set(e.point.x, knife.current.position.y, e.point.z)
          const i = nearest(e.point.x, e.point.z)
          chop.current = 1
          if (i >= 0) setTimeout(() => onCut(i), 110)
        }}
      >
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

/** 도마 위 딸기 하나 — 손질할 때마다 톡톡 바뀌어요 */
function BoardBerry({ x, state }: { x: number; state: CutState }) {
  const cap = useRef<Group>(null)
  const halves = useRef<[Group | null, Group | null]>([null, null])
  const capT = useRef(state >= 1 ? 1 : 0)
  const splitT = useRef(state >= 2 ? 1 : 0)
  const pop = useRef<Group>(null)
  const popT = useRef(1)
  const prev = useRef(state)

  useFrame((_, dt) => {
    if (prev.current !== state) {
      prev.current = state
      popT.current = 0
    }
    popT.current = Math.min(1, popT.current + dt * 3)
    if (pop.current) pop.current.scale.setScalar(1 + Math.sin(popT.current * Math.PI) * 0.12)
    if (state >= 1 && capT.current < 1) capT.current = Math.min(1, capT.current + dt * 1.6)
    if (cap.current) {
      const t = capT.current
      cap.current.visible = t < 1
      cap.current.position.set(t * 0.25, Math.sin(t * Math.PI) * 0.6 + t * 0.1, -t * 0.1)
      cap.current.rotation.set(t * 5, 0, t * 3)
      cap.current.scale.setScalar(1 - t * t)
    }
    if (state >= 2) splitT.current = Math.min(1, splitT.current + dt * 3)
    const s = splitT.current
    const ease = 1 - Math.pow(1 - s, 3)
    halves.current.forEach((h, k) => {
      if (!h) return
      const dir = k === 0 ? -1 : 1
      // 칼이 지나간 자리에서 반쪽이 앞뒤로 톡 벌어져요 (단면이 위로)
      h.position.z = dir * ease * 0.13
      h.rotation.y = Math.PI / 2
    })
  })

  return (
    <group position={[x, BOARD_TOP, 0]}>
      <group ref={pop} scale={1}>
        <group scale={BERRY_SCALE}>
          {state === 0 && <ItemModel id="strawberry" />}
          {state === 1 && <mesh geometry={hulledBerryGeometry()} material={fruitMat} castShadow />}
          {state === 2 &&
            [0, 1].map((k) => (
              <group key={k} ref={(g) => void (halves.current[k] = g)}>
                {/* 단면(+z)을 위로 눕히고 뾰족한 끝은 앞으로 */}
                <mesh geometry={berryHalfGeometry()} material={fruitMat} rotation-x={-Math.PI / 2} position={[0, 0.15, 0.17]} castShadow />
              </group>
            ))}
        </group>
      </group>
      {state >= 1 && (
        <group ref={cap} scale={1}>
          <group scale={BERRY_SCALE}>
            <mesh geometry={berryCapGeometry()} material={fruitMat} castShadow />
          </group>
        </group>
      )}
    </group>
  )
}
