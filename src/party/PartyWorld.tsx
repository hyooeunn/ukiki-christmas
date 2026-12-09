import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { Character, type MotionState } from '../characters/Character'
import { FRIENDS as SPECS } from '../characters/friends'
import { FRIENDS, type FriendId } from '../game/friendsData'
import { useGame } from '../game/store'
import { SoftBox } from '../world/soft'
import { camera as photoCam, DOOR_IN, DOOR_OUT, partyCam, placePlayer, SPOTS } from './stage'

/**
 * 🎉 파티 무대 (3D)
 * 친구들이 현관으로 하나씩 들어와 사진 자리에 서고, 차례가 되면 기뻐서 폴짝 / 시무룩.
 * 카메라는 대본의 focus를 따라 움직여요.
 */

const WALK = 2.4
const GROUP_CAM = { pos: [5.3, 3.3, 4.6], look: [5.3, 0.9, -1.6] } as const
const PHOTO_CAM = { pos: [5.3, 3.0, 3.6], look: [5.3, 0.85, -1.7] } as const

export function PartyWorld() {
  const active = useGame((s) => s.party !== null)
  useEffect(() => {
    partyCam.active = active
    return () => {
      partyCam.active = false
    }
  }, [active])
  if (!active) return null
  return <PartyStage />
}

function PartyStage() {
  const party = useGame((s) => s.party!)
  const { gl } = useThree()
  const step = party.steps[party.step]
  const focus = step?.focus ?? 'photo'

  useEffect(() => {
    placePlayer(SPOTS.me.x, SPOTS.me.z, 0)
    photoCam.capture = () => {
      try {
        return gl.domElement.toDataURL('image/jpeg', 0.92)
      } catch {
        return null
      }
    }
  }, [gl])

  // 카메라 자리
  useEffect(() => {
    let pos: readonly number[]
    let look: readonly number[]
    if (focus === 'door') {
      pos = [2.4, 6.2, 4.4]
      look = [2.4, 0.6, -3.2]
    } else if (focus === 'group') {
      pos = GROUP_CAM.pos
      look = GROUP_CAM.look
    } else if (focus === 'photo') {
      pos = PHOTO_CAM.pos
      look = PHOTO_CAM.look
    } else {
      const s = SPOTS[focus]
      pos = [s.x, 1.9, s.z + 2.9]
      look = [s.x, 0.8, s.z]
    }
    partyCam.pos.set(pos[0], pos[1], pos[2])
    partyCam.look.set(look[0], look[1], look[2])
  }, [focus])

  const last = party.steps.length
  const showExtras = party.step >= last - 2

  return (
    <group>
      {FRIENDS.map((f, i) => (
        <FriendActor key={f.id} id={f.id} delay={0.4 + i * 0.75} reacting={step?.who === f.id ? (step.mood ?? null) : null} photo={focus === 'photo' || party.step >= last} />
      ))}
      {party.ending === 'best' && showExtras && <Gifts />}
      {party.ending === 'chicken' && party.step >= last - 2 && <ChickenBox />}
    </group>
  )
}

/** 한 친구: 현관 밖 → 안 → 사진 자리 */
function FriendActor({ id, delay, reacting, photo }: { id: FriendId; delay: number; reacting: 'happy' | 'sad' | null; photo: boolean }) {
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const motion = useRef<MotionState>({ speed: 0 })
  const t0 = useRef<number | null>(null)
  const spot = SPOTS[id]
  const path = useMemo(
    () => [
      [DOOR_OUT.x + (delay % 1) * 0.4 - 0.2, DOOR_OUT.z],
      [DOOR_IN.x, DOOR_IN.z],
      [spot.x, spot.z],
    ],
    [spot, delay],
  )
  const lengths = useMemo(() => {
    const out: number[] = []
    for (let i = 1; i < path.length; i++) out.push(Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
    return out
  }, [path])

  useFrame((state) => {
    const g = group.current
    if (!g) return
    if (t0.current === null) t0.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - t0.current - delay
    let d = Math.max(0, t) * WALK
    let x = path[0][0]
    let z = path[0][1]
    let yaw = Math.PI
    let moving = t > 0
    for (let i = 0; i < lengths.length; i++) {
      const [ax, az] = path[i]
      const [bx, bz] = path[i + 1]
      if (d <= lengths[i]) {
        const k = d / lengths[i]
        x = ax + (bx - ax) * k
        z = az + (bz - az) * k
        yaw = Math.atan2(bx - ax, bz - az)
        break
      }
      d -= lengths[i]
      x = bx
      z = bz
      if (i === lengths.length - 1) moving = false
    }
    g.visible = t > -0.2
    g.position.set(x, 0, z)
    // 도착하면 앞(카메라)을 봐요
    const want = moving ? yaw : 0
    g.rotation.y += (want - g.rotation.y) * 0.15
    motion.current.speed = moving ? 1 : 0
    // 반응: 기쁘면 폴짝폴짝, 시무룩하면 고개 푹
    const b = body.current
    if (b) {
      const time = state.clock.elapsedTime
      const hop = reacting === 'happy' ? Math.abs(Math.sin(time * 7)) * 0.22 : photo ? Math.abs(Math.sin(time * 3 + delay)) * 0.04 : 0
      b.position.y += (hop - b.position.y) * 0.5
      const tilt = reacting === 'sad' ? 0.22 : 0
      b.rotation.x += (tilt - b.rotation.x) * 0.15
    }
  })

  return (
    <group ref={group} visible={false}>
      <group ref={body}>
        <Character spec={SPECS[id]} motion={motion} timeOffset={delay * 3} />
      </group>
      {reacting && (
        <Html position={[0, 1.95, 0]} center zIndexRange={[20, 0]}>
          <div className={`emote ${reacting}`}>{reacting === 'happy' ? '💖' : '💧'}</div>
        </Html>
      )}
    </group>
  )
}

/** 🎁 선물 교환 — 다들 발밑에 선물 상자 */
function Gifts() {
  const colors = ['#e0393e', '#5d8fb8', '#f2c14e', '#7fb88e', '#f4a6b8']
  return (
    <group>
      {(['momo', 'gomi', 'me', 'ppiyak', 'peng'] as const).map((id, i) => {
        const s = SPOTS[id]
        return (
          <group key={id} position={[s.x + 0.38, 0, s.z + 0.35]} rotation-y={i * 0.4}>
            <SoftBox size={[0.34, 0.3, 0.34]} position={[0, 0.15, 0]} color={colors[i]} />
            <SoftBox size={[0.36, 0.06, 0.08]} position={[0, 0.31, 0]} color="#fffaf3" />
            <SoftBox size={[0.08, 0.06, 0.36]} position={[0, 0.31, 0]} color="#fffaf3" />
          </group>
        )
      })}
    </group>
  )
}

/** 🍗 식탁 위 치킨 상자 */
function ChickenBox() {
  return (
    <group position={[4.1, 0.79, 1.15]} rotation-y={-0.3}>
      <SoftBox size={[0.62, 0.22, 0.48]} position={[0, 0.11, 0]} color="#e0393e" />
      <SoftBox size={[0.64, 0.05, 0.12]} position={[0, 0.2, 0]} color="#fffaf3" />
      {[-0.15, 0.05, 0.2].map((x, i) => (
        <group key={i} position={[x, 0.28, (i - 1) * 0.08]} rotation={[0.3, i, 0.4]}>
          <mesh scale={[0.11, 0.08, 0.08]} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#c9822f" roughness={0.8} />
          </mesh>
          <mesh position={[0.12, 0, 0]} scale={[0.07, 0.025, 0.025]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#f6ead8" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
