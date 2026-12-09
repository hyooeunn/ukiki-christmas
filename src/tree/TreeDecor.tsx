import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { PointLight } from 'three'
import { TREE_TOP, type TreeResult } from '../game/tree'
import { useGame } from '../game/store'
import { ItemModel } from '../items/ItemModel'
import { skyNight } from '../world/timeOfDay'
import {
  bulbGeometry,
  bulbGlowMats,
  bulbMats,
  buildStrand,
  capMat,
  ornamentBallGeometry,
  ornamentCapGeometry,
  ornamentMat,
  setTreeGlow,
  socketGeometry,
  starHaloMat,
  wireMat,
} from './treeShapes'

/** 🎄 트리 장식 (전구 줄 · 오너먼트 · 꼭대기 별) — 좌표는 트리 바닥 가운데 기준 */
export function TreeDecor({ tree }: { tree: TreeResult }) {
  return (
    <group>
      {tree.strands.map((pts, i) => (
        <Strand key={i} pts={pts} />
      ))}
      {tree.ornaments.map((o, i) => (
        <group key={i} position={[o.x, o.y, o.z]}>
          <mesh geometry={ornamentBallGeometry()} material={ornamentMat(o.color)} castShadow />
          <mesh geometry={ornamentCapGeometry()} material={capMat} />
        </group>
      ))}
      {tree.star && <TopStar />}
    </group>
  )
}

function Strand({ pts }: { pts: number[] }) {
  const built = useMemo(() => buildStrand(pts), [pts])
  useEffect(() => () => built?.wire.dispose(), [built])
  if (!built) return null
  return (
    <group>
      <mesh geometry={built.wire} material={wireMat} />
      {built.bulbs.map((b, i) => (
        <group key={i} position={b.p} quaternion={b.q}>
          <mesh geometry={socketGeometry()} material={wireMat} />
          <mesh geometry={bulbGeometry()} material={bulbMats[b.color]} />
          <sprite material={bulbGlowMats[b.color]} position-y={-0.065} scale={0.32} />
        </group>
      ))}
    </group>
  )
}

/** 꼭대기 별 — 켜지면 뒤에 은은한 빛무리 */
export function TopStar({ y = TREE_TOP }: { y?: number }) {
  return (
    <group position={[0, y, 0]}>
      <group rotation-x={Math.PI / 2} position={[0, 0.02, 0.06]} scale={1.5}>
        <group position={[0, -0.075, 0]}>
          <ItemModel id="star" />
        </group>
      </group>
      <mesh material={starHaloMat} position={[0, 0.02, -0.05]}>
        <planeGeometry args={[1.5, 1.5]} />
      </mesh>
    </group>
  )
}

/** 거실 트리 불빛 — 스위치를 켜 두면 저녁이 될수록 더 반짝 */
export function WorldTreeGlow() {
  const light = useRef<PointLight>(null)
  useFrame((state) => {
    const { treeLit, tree } = useGame.getState()
    const on = treeLit && tree ? 0.45 + skyNight.value * 0.9 : 0
    setTreeGlow(on, state.clock.elapsedTime)
    if (light.current) light.current.intensity = tree && treeLit && tree.strands.length > 0 ? skyNight.value * 6 : 0
  })
  return <pointLight ref={light} position={[0, 1.8, 0.9]} color="#ffcf8a" intensity={0} distance={6} decay={1.6} />
}
