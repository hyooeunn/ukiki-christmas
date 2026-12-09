import type { ThreeElements } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../game/store'
import { TreeDecor, WorldTreeGlow } from '../tree/TreeDecor'
import { sdSphere, smin } from '../sdf/sdf'
import { plainPineGeometry, SNOW, snowPineGeometry } from './pineShape'
import { buildGeometry, lazy } from './geometry'
import { Felt, SoftBox } from './soft'

/**
 * 맵 소품도 몽숭이처럼 SDF로 녹여 붙여서 만든 말랑한 모양이에요.
 * 지오메트리는 종류별로 한 번만 만들고 공유해요.
 */

// ── 눈사람 (두 덩이가 녹아 붙은) ──
function snowmanSdf(x: number, y: number, z: number) {
  return smin(sdSphere(x, y, z, [0, 0.55, 0], 0.6), sdSphere(x, y, z, [0, 1.32, 0], 0.42), 0.16)
}
const snowmanGeometry = lazy(() =>
  buildGeometry(
    snowmanSdf,
    { min: [-0.65, -0.05, -0.65], max: [0.65, 1.8, 0.65] },
    0.035,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.copy(SNOW),
  ),
)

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

export function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[0.9, 0.65]} position={[0, 0.9, 0]} />
      <mesh geometry={snowmanGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 1.4, 0.38]}>
          <sphereGeometry args={[0.045, 16, 12]} />
          <meshStandardMaterial color="#2a1d18" roughness={0.3} />
        </mesh>
      ))}
    </RigidBody>
  )
}
