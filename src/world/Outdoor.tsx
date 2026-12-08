import { Html, Outlines } from '@react-three/drei'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../game/store'
import { Interactable } from './Interactable'
import { ToonBox, ToonMaterial } from './toon'
import { OUTLINE_COLOR } from './toonStyle'
import { Solid, Wall } from './Wall'

/** 마당, 길가, 동네 마트 */
export function Outdoor() {
  const toast = useGame((s) => s.showToast)

  return (
    <group>
      {/* ── 마당 ── */}
      <Snowman position={[-5, 0, -10]} />
      <Interactable
        id="snowman"
        label="눈사람"
        position={[-5, 0, -10]}
        onInteract={() => toast('⛄ 코가 없네… 나중에 당근을 달아 줄까?')}
      />
      {[
        [-12, -8],
        [-13, -3],
        [-12, 3],
        [12, -9],
        [13, -2],
        [12.5, 4],
        [-11, -25],
        [11, -26],
        [-13, -30],
        [13.5, -21],
      ].map(([x, z]) => (
        <Pine key={`${x},${z}`} position={[x, 0, z]} />
      ))}

      {/* ── 길가 가로등 ── */}
      {[-8, 8].map((x) => (
        <StreetLamp key={x} position={[x, 0, -13.6]} />
      ))}

      {/* ── 동네 마트 (x: -6~6, z: -28~-20) ── */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, -24]} receiveShadow>
        <planeGeometry args={[12, 8]} />
        <ToonMaterial color="#e6eef0" />
      </mesh>
      <Wall at={[0, -28]} size={[12.3, 0.3]} color="#cfe8df" />
      <Wall at={[-6, -24]} size={[0.3, 8]} color="#cfe8df" />
      <Wall at={[6, -24]} size={[0.3, 8]} color="#cfe8df" />
      <Wall at={[-3.75, -20]} size={[4.5, 0.3]} color="#cfe8df" cutaway />
      <Wall at={[3.75, -20]} size={[4.5, 0.3]} color="#cfe8df" cutaway />
      {/* 간판 */}
      <Html transform position={[0, 3.2, -19.8]} distanceFactor={6} zIndexRange={[5, 0]}>
        <div className="sign">🛒 동네 마트</div>
      </Html>

      <Shelf id="shelf-cake" label="케이크 재료" position={[-3.5, 0, -26.6]} colors={['#ff6b81', '#6b3e26', '#fffaf0', '#4a6fe3']} />
      <Shelf id="shelf-deco" label="트리 장식" position={[0, 0, -26.6]} colors={['#ffd93d', '#e0393e', '#5bc0eb', '#c0c0c0']} />
      <Shelf id="shelf-drink" label="음료" position={[3.5, 0, -26.6]} colors={['#7b4b2a', '#ffffff', '#ffe0b3', '#b07a4f']} />

      {/* 계산대 */}
      <Solid position={[3.8, 0, -22.4]} size={[2.4, 1, 0.9]} color="#f4a259" />
      <ToonBox size={[0.5, 0.35, 0.4]} position={[3.2, 1.18, -22.4]} color="#3d3d4e" />
      <Interactable
        id="counter"
        label="계산하기"
        position={[3.8, 0, -21.6]}
        radius={1.4}
        onInteract={() => toast('🧾 아직 장바구니가 비어 있어!')}
      />
    </group>
  )
}

function Shelf({
  id,
  label,
  position,
  colors,
}: {
  id: string
  label: string
  position: [number, number, number]
  colors: string[]
}) {
  const toast = useGame((s) => s.showToast)
  const [x, , z] = position
  return (
    <>
      <Solid position={position} size={[2.6, 1.8, 0.7]} color="#ffffff" />
      {[0.6, 1.2].map((y) =>
        colors.map((c, i) => (
          <ToonBox
            key={`${y}-${c}`}
            size={[0.4, 0.4, 0.3]}
            position={[x - 0.9 + i * 0.6, y + 0.2, z + 0.36]}
            color={c}
          />
        )),
      )}
      <Interactable
        id={id}
        label={`${label} 고르기`}
        position={[x, 0, z + 1.1]}
        radius={1.3}
        onInteract={() => toast(`🛒 ${label} 진열대 — 장보기는 곧 만들어져요!`)}
      />
    </>
  )
}

function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[0.9, 0.7]} position={[0, 0.9, 0]} />
      <mesh castShadow position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.6, 24, 18]} />
        <ToonMaterial color="#ffffff" />
        <Outlines thickness={0.03} color={OUTLINE_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 1.35, 0]}>
        <sphereGeometry args={[0.42, 24, 18]} />
        <ToonMaterial color="#ffffff" />
        <Outlines thickness={0.03} color={OUTLINE_COLOR} />
      </mesh>
      <mesh position={[0, 1.42, 0.4]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#222" />
      </mesh>
    </RigidBody>
  )
}

function Pine({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.5, 0.5]} position={[0, 1.5, 0]} />
      <mesh castShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.2, 0.25, 0.8, 10]} />
        <ToonMaterial color="#6b4428" />
      </mesh>
      {[
        { y: 1.3, r: 1.3, h: 1.6 },
        { y: 2.3, r: 0.95, h: 1.4 },
        { y: 3.1, r: 0.6, h: 1.1 },
      ].map((t) => (
        <group key={t.y}>
          <mesh castShadow position={[0, t.y, 0]}>
            <coneGeometry args={[t.r, t.h, 16]} />
            <ToonMaterial color="#2f7d55" />
            <Outlines thickness={0.03} color={OUTLINE_COLOR} />
          </mesh>
          {/* 쌓인 눈 */}
          <mesh position={[0, t.y + t.h * 0.28, 0]}>
            <coneGeometry args={[t.r * 0.45, t.h * 0.45, 16]} />
            <ToonMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </RigidBody>
  )
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[0.15, 1.6, 0.15]} position={[0, 1.6, 0]} />
      <mesh castShadow position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 3.2, 10]} />
        <ToonMaterial color="#3e4a5a" />
      </mesh>
      <mesh position={[0, 3.3, 0]}>
        <sphereGeometry args={[0.25, 16, 12]} />
        <meshBasicMaterial color="#ffe7a8" />
      </mesh>
    </RigidBody>
  )
}
