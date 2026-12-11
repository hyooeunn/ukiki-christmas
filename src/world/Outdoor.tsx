import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, CanvasTexture, MeshBasicMaterial } from 'three'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useGame } from '../game/store'
import { ShelfBody } from './decor/MartDecor'
import { FeltSign } from './FeltSign'
import { Interactable } from './Interactable'
import { MartClerk } from './MartClerk'
import { FriendHouses } from './FriendHouses'
import { CLERK_HEAD, clerkTalk } from '../game/events'
import { JOB_BOARD } from '../job/job'
import { JobBoard } from '../job/SnowJob'
import { Pine } from './plushProps'
import { Felt, SoftBox } from './soft'
import { lampBulbMaterial } from './timeOfDay'
import { Solid, Wall } from './Wall'

/** 마당, 길가, 동네 마트 */
export function Outdoor() {
  return (
    <group>
      {/* ── 마당 ── */}
      <JobBoard position={JOB_BOARD} />

      {[
        [-12, -8],
        [-13, -3],
        [-12, 3],
        [12, -9],
        [13, -2],
        [12.5, 4],
        [-13, -30],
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
        <Felt color="#e6eef0" />
      </mesh>
      <Wall at={[0, -28]} size={[12.3, 0.3]} color="#cfe8df" />
      <Wall at={[-6, -24]} size={[0.3, 8]} color="#cfe8df" />
      <Wall at={[6, -24]} size={[0.3, 8]} color="#cfe8df" />
      <Wall at={[-3.75, -20]} size={[4.5, 0.3]} color="#cfe8df" cutaway />
      <Wall at={[3.75, -20]} size={[4.5, 0.3]} color="#cfe8df" cutaway />
      {/* 간판 (마트 뒷벽 위 — 마당에서도 보여요) */}
      <FeltSign text="🛒 동네 마트" position={[0, 3.75, -28]} />

      <Shelf id="shelf-cake" label="케이크 재료" position={[-3.5, 0, -26.6]} kind="cake" />
      <Shelf id="shelf-deco" label="트리 장식" position={[0, 0, -26.6]} kind="deco" />
      <Shelf id="shelf-drink" label="음료" position={[3.5, 0, -26.6]} kind="drink" />

      {/* 계산대 — 오른쪽 벽을 따라 세로로, 점원 냥이는 벽 쪽 안에 서서 손님을 바라봐요 */}
      <Solid position={[4.15, 0, -22.6]} size={[0.9, 1, 2.2]} color="#f4a259" />
      <SoftBox size={[0.4, 0.35, 0.5]} position={[4.15, 1.18, -23.1]} color="#3d3d4e" />
      <MartClerk position={[5.2, 0.02, -22.5]} facing={-Math.PI / 2} />
      <Interactable
        id="counter"
        label="계산하기"
        position={[3.2, 0, -22.4]}
        radius={1.4}
        onInteract={() => {
          const g = useGame.getState()
          if (g.basket.length === 0) return g.sayNpc('장바구니가 비었다냥! 진열대에서 골라 오라냥 🧺', CLERK_HEAD)
          g.openCheckout()
        }}
      />
      {/* 💬 계산대 옆에서 냥이랑 수다 */}
      <Interactable id="clerk" label="💬 냥이랑 얘기하기" position={[3.2, 0, -23.95]} radius={0.85} onInteract={clerkTalk} />
      <FriendHouses />
    </group>
  )
}

function Shelf({
  id,
  label,
  position,
  kind,
}: {
  id: string
  label: string
  position: [number, number, number]
  kind: 'cake' | 'deco' | 'drink'
}) {
  const toast = useGame((s) => s.showToast)
  const [x, , z] = position
  return (
    <>
      <ShelfBody position={position} kind={kind} />
      <Interactable
        id={id}
        label={`${label} 고르기`}
        position={[x, 0, z + 1.1]}
        radius={1.3}
        onInteract={() => {
          const g = useGame.getState()
          if (!g.phoneRead) return toast('📱 먼저 단톡방을 확인하자 (Tab)')
          g.openShop(kind)
        }}
      />
    </>
  )
}

export function StreetLamp({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CuboidCollider args={[0.15, 1.6, 0.15]} position={[0, 1.6, 0]} />
      <mesh castShadow position={[0, 1.6, 0]}>
        <capsuleGeometry args={[0.11, 3, 8, 16]} />
        <Felt color="#5b6b7d" />
      </mesh>
      <mesh position={[0, 3.35, 0]} material={lampBulbMaterial}>
        <sphereGeometry args={[0.3, 24, 16]} />
      </mesh>
      {/* 밤에 가로등 아래를 비추는 빛 */}
      <LampGlow />
    </RigidBody>
  )
}

/** 가로등 불빛 — 진짜 조명 대신 바닥에 둥근 빛 웅덩이 (조명 수를 줄여서 가볍게) */
const poolMat = new MeshBasicMaterial({ map: poolTexture(), color: '#ffd590', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
function poolTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(255,255,255,0.9)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}
function LampGlow() {
  useFrame(() => {
    poolMat.opacity = Math.max(0, lampBulbMaterial.emissiveIntensity - 0.3) * 0.22
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0.4]} material={poolMat}>
      <circleGeometry args={[2.4, 32]} />
    </mesh>
  )
}
