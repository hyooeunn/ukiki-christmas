import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Felt } from './soft'

/** 눈 덮인 바닥 + 길 + 맵 경계(보이지 않는 벽) */
export function Ground() {
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[60, 0.5, 60]} position={[0, -0.5, 0]} />
        {/* 맵 경계 */}
        <CuboidCollider args={[0.5, 3, 28.5]} position={[-16.5, 3, -16.5]} />
        <CuboidCollider args={[0.5, 3, 28.5]} position={[16.5, 3, -16.5]} />
        {/* 뒷동네(삐약이·펭네)까지 걸어갈 수 있게 */}
        <CuboidCollider args={[17, 3, 0.5]} position={[0, 3, -44.5]} />
        <CuboidCollider args={[17, 3, 0.5]} position={[0, 3, 10.5]} />
      </RigidBody>

      {/* 눈밭 */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <Felt color="#f3f7fb" />
      </mesh>

      {/* 길 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -16]} receiveShadow>
        <planeGeometry args={[60, 4]} />
        <Felt color="#a9b2bd" />
      </mesh>
      {/* 횡단보도 */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[-2.5 + i, 0.02, -16]} receiveShadow>
          <planeGeometry args={[0.5, 3.4]} />
          <Felt color="#ffffff" />
        </mesh>
      ))}
      {/* 집 → 마트 오솔길 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -10]} receiveShadow>
        <planeGeometry args={[2, 8]} />
        <Felt color="#d9c7b0" />
      </mesh>
    </>
  )
}
