import type { ThreeElements } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../game/store'
import { TreeDecor, WorldTreeGlow } from '../tree/TreeDecor'
import { plainPineGeometry, snowPineGeometry } from './pineShape'
import { Felt, SoftBox } from './soft'

/**
 * 맵 소품도 몽숭이처럼 SDF로 녹여 붙여서 만든 말랑한 모양이에요.
 * 지오메트리는 종류별로 한 번만 만들고 공유해요.
 */

/** 마당에 서 있는 눈 쌓인 소나무 */
export function Pine({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.5, 0.6]} position={[0, 1.5, 0]} />
      <mesh geometry={snowPineGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
    </RigidBody>
  )
}

/** 화분 + 트리 몸통 (거실과 꾸미기 화면이 똑같이 써요) */
export function TreeBody({ pine }: { pine?: Omit<ThreeElements['mesh'], 'geometry'> }) {
  return (
    <group>
      <SoftBox size={[1, 0.62, 1]} position={[0, 0.31, 0]} color="#c8664a" />
      <mesh geometry={plainPineGeometry()} position={[0, 0.45, 0]} scale={0.95} castShadow receiveShadow {...pine}>
        <Felt color="#ffffff" vertexColors />
      </mesh>
    </group>
  )
}

/** 거실 트리 — 꾸미면 장식이 달리고, 스위치를 켜면 반짝 */
export function LivingTree({ position }: { position: [number, number, number] }) {
  const tree = useGame((s) => s.tree)
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.8, 0.9]} position={[0, 1.8, 0]} />
      <TreeBody />
      {tree && <TreeDecor tree={tree} />}
      <WorldTreeGlow />
    </RigidBody>
  )
}

