import { Outlines } from '@react-three/drei'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../game/store'
import { Interactable } from './Interactable'
import { ToonBox, ToonMaterial } from './toon'
import { OUTLINE_COLOR } from './toonStyle'
import { Solid, Wall } from './Wall'

/**
 * 몽숭이네 집 (x: -9~9, z: -6~6)
 *  - 서쪽: 내 방 (시작 지점)
 *  - 동쪽: 거실 + 부엌
 *  - 북쪽 벽 가운데가 현관 → 마당 → 길 → 마트
 */
export function House() {
  const toast = useGame((s) => s.showToast)

  return (
    <group>
      {/* 바닥 (보기용, 충돌은 Ground) */}
      <mesh rotation-x={-Math.PI / 2} position={[-6, 0.02, 0]} receiveShadow>
        <planeGeometry args={[6, 12]} />
        <ToonMaterial color="#f1d9c9" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[3, 0.02, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <ToonMaterial color="#d8a878" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[7, 0.03, 3]} receiveShadow>
        <planeGeometry args={[4, 6]} />
        <ToonMaterial color="#e9e4da" />
      </mesh>

      {/* 벽 */}
      <Wall at={[-5.1, -6]} size={[7.8, 0.3]} />
      <Wall at={[5.1, -6]} size={[7.8, 0.3]} />
      <FrontDoor />
      <Wall at={[0, 6]} size={[18.3, 0.3]} cutaway />
      <Wall at={[-9, 0]} size={[0.3, 12]} />
      <Wall at={[9, 0]} size={[0.3, 12]} />
      <Wall at={[-3, -3]} size={[0.3, 6]} color="#f6dfe0" />
      <Wall at={[-3, 4]} size={[0.3, 4]} color="#f6dfe0" cutaway />

      {/* ── 내 방 ── */}
      <Solid position={[-7.4, 0, 3.6]} size={[2, 0.6, 3]} color="#ffffff" />
      <ToonBox size={[2.02, 0.15, 2]} position={[-7.4, 0.65, 4.1]} color="#7fb8e6" />
      <ToonBox size={[1.2, 0.2, 0.6]} position={[-7.4, 0.7, 2.5]} color="#fff6e8" />
      <Solid position={[-5.8, 0, 5.2]} size={[0.8, 0.7, 0.8]} color="#c48d5c" />
      <ToonBox size={[0.22, 0.04, 0.38]} position={[-5.8, 0.73, 5.2]} color="#2b2b3a" />
      <mesh rotation-x={-Math.PI / 2} position={[-6, 0.04, 0]}>
        <circleGeometry args={[1.3, 32]} />
        <ToonMaterial color="#ffd3a1" />
      </mesh>
      <Interactable
        id="phone"
        label="폰 확인하기"
        position={[-5.8, 0, 5.2]}
        radius={2}
        onInteract={() => toast('📱 모모: "메리크리스마스!! 오늘 저녁 7시에 너네 집 간다~ 🎉"')}
      />

      {/* ── 거실 ── */}
      <ChristmasTree position={[6.6, 0, -3.8]} />
      <Interactable
        id="tree"
        label="트리 꾸미기"
        position={[6.6, 0, -3.8]}
        radius={2.4}
        bubbleHeight={4}
        onInteract={() => toast('🎄 아직 장식이 없어! 마트에서 사 오자')}
      />
      {/* 소파 */}
      <Solid position={[2, 0, 4.8]} size={[3.2, 0.5, 1.1]} color="#d9534f" />
      <ToonBox size={[3.2, 0.8, 0.3]} position={[2, 0.9, 5.25]} color="#c9443f" />
      {/* 테이블 */}
      <Solid position={[2, 0, 2.6]} size={[1.8, 0.45, 1]} color="#a46a3f" />
      {/* 러그 */}
      <mesh rotation-x={-Math.PI / 2} position={[2, 0.04, 2.8]}>
        <planeGeometry args={[4.4, 3.2]} />
        <ToonMaterial color="#f5efe2" />
      </mesh>
      {/* 전구 스위치 */}
      <ToonBox size={[0.3, 0.4, 0.1]} position={[2.5, 1.4, -5.8]} color="#ffffff" />
      <Interactable
        id="switch"
        label="전구 스위치"
        position={[2.5, 0, -5.4]}
        radius={1.3}
        bubbleHeight={2.4}
        onInteract={() => toast('💡 트리를 다 꾸미고 켜자!')}
      />

      {/* ── 부엌 ── */}
      <Solid position={[8.2, 0, 3.4]} size={[1.2, 1, 4]} color="#f7f2ea" />
      <ToonBox size={[1.25, 0.08, 4.05]} position={[8.2, 1.04, 3.4]} color="#9fb7c9" />
      <Solid position={[8.2, 0, 0.6]} size={[1.2, 1.1, 1.3]} color="#5c6670" />
      <ToonBox size={[0.05, 0.5, 0.8]} position={[7.58, 0.55, 0.6]} color="#ffb347" outline={false} />
      <Interactable
        id="kitchen"
        label="케이크 만들기"
        position={[7.2, 0, 2]}
        radius={1.8}
        onInteract={() => toast('🍰 재료가 없어! 먼저 장을 보자')}
      />
    </group>
  )
}

/** 현관 (x: -1.2~1.2) — 문틀 + 매트로 문인 걸 알아보게 */
function FrontDoor() {
  return (
    <group position={[0, 0, -6]}>
      <ToonBox size={[0.25, 2.6, 0.45]} position={[-1.3, 1.3, 0]} color="#a8643a" />
      <ToonBox size={[0.25, 2.6, 0.45]} position={[1.3, 1.3, 0]} color="#a8643a" />
      <ToonBox size={[2.85, 0.4, 0.45]} position={[0, 2.8, 0]} color="#a8643a" />
      {/* 리스 */}
      <mesh position={[0, 2.8, 0.26]}>
        <torusGeometry args={[0.28, 0.09, 10, 24]} />
        <ToonMaterial color="#2f8f5b" />
      </mesh>
      <mesh position={[0, 2.55, 0.3]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <ToonMaterial color="#e0393e" />
      </mesh>
      {/* 바깥 매트 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, -1]}>
        <planeGeometry args={[2, 1.1]} />
        <ToonMaterial color="#c0392b" />
      </mesh>
    </group>
  )
}

function ChristmasTree({ position }: { position: [number, number, number] }) {
  const tiers: { y: number; r: number; h: number }[] = [
    { y: 1.1, r: 1.3, h: 1.6 },
    { y: 2.0, r: 1.0, h: 1.4 },
    { y: 2.8, r: 0.7, h: 1.2 },
  ]
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.8, 1]} position={[0, 1.8, 0]} />
      {/* 화분 */}
      <ToonBox size={[0.9, 0.6, 0.9]} position={[0, 0.3, 0]} color="#b5523b" />
      <mesh castShadow position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.15, 0.18, 0.6, 12]} />
        <ToonMaterial color="#6b4428" />
      </mesh>
      {tiers.map((t) => (
        <mesh key={t.y} castShadow position={[0, t.y + t.h / 2 - 0.3, 0]}>
          <coneGeometry args={[t.r, t.h, 20]} />
          <ToonMaterial color="#2e8b57" />
          <Outlines thickness={0.03} color={OUTLINE_COLOR} />
        </mesh>
      ))}
    </RigidBody>
  )
}
