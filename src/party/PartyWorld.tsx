import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group, Mesh } from 'three'
import { Character, type MotionState } from '../characters/Character'
import { FRIENDS as SPECS } from '../characters/friends'
import { monsoongSpec } from '../characters/monsoong'
import { FRIENDS } from '../game/friendsData'
import { useGame } from '../game/store'
import { Gift } from '../world/decor/kit'
import { SoftBox } from '../world/soft'
import { arrange, camera as photoCam, DOOR_IN, DOOR_OUT, partyCam, PHOTO_AREA, photoSpots, placePlayer, resetPhotoSpots, SPOTS, type ActorId } from './stage'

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
    resetPhotoSpots()
    // 파티 동안 진짜 몽숭이는 숨겨 두고, 끌어서 옮길 수 있는 몽숭이 인형(Actor)이 대신 서요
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

  // 엔딩 뒤 파티 더 즐기기: 친구들 앞을 천천히 좌우로 빙글
  useFrame((state) => {
    if (!partyCam.orbit) return
    const a = Math.sin(state.clock.elapsedTime * 0.18) * 0.6
    const c = GROUP_CAM.look
    partyCam.pos.set(c[0] + Math.sin(a) * 5.6, 2.8 + Math.sin(state.clock.elapsedTime * 0.27) * 0.4, c[2] + Math.cos(a) * 5.6)
    partyCam.look.set(c[0], c[1] + 0.2, c[2])
  })

  const last = party.steps.length
  const showGift = party.ending === 'best' && party.step >= last - 2
  const arranging = focus === 'photo' && party.step < last

  return (
    <group>
      <Actor id="me" delay={0} reacting={null} photo={focus === 'photo' || party.step >= last} arranging={arranging} gift={showGift} />
      {FRIENDS.map((f, i) => (
        <Actor
          key={f.id}
          id={f.id}
          delay={0.4 + i * 0.75}
          reacting={step?.who === f.id ? (step.mood ?? null) : null}
          photo={focus === 'photo' || party.step >= last}
          arranging={arranging}
          gift={showGift}
        />
      ))}
      {arranging && <ArrangeFloor />}
      {party.ending === 'chicken' && party.step >= last - 2 && <ChickenBox />}
    </group>
  )
}

const GIFT_COLORS: Record<ActorId, string> = { momo: '#e0393e', gomi: '#5d8fb8', me: '#f2c14e', ppiyak: '#7fb88e', peng: '#f4a6b8' }

/** 한 명: 친구는 현관 밖 → 안 → 자리, 몽숭이는 처음부터 자리. 사진 땐 끌어서 옮길 수 있어요 */
function Actor({
  id,
  delay,
  reacting,
  photo,
  arranging,
  gift,
}: {
  id: ActorId
  delay: number
  reacting: 'happy' | 'sad' | null
  photo: boolean
  arranging: boolean
  gift: boolean
}) {
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const motion = useRef<MotionState>({ speed: 0 })
  const t0 = useRef<number | null>(null)
  const spot = SPOTS[id]
  const path = useMemo(
    () =>
      id === 'me'
        ? [
            [spot.x, spot.z],
            [spot.x, spot.z + 0.001],
          ]
        : [
            [DOOR_OUT.x + (delay % 1) * 0.4 - 0.2, DOOR_OUT.z],
            [DOOR_IN.x, DOOR_IN.z],
            [spot.x, spot.z],
          ],
    [id, spot, delay],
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
    if (id === 'me') moving = false
    g.visible = t > -0.2
    let want = moving ? yaw : 0
    if (!moving) {
      // 도착한 뒤엔 사진 배치 자리를 따라가요 (끌면 바로 옮겨져요)
      const ps = photoSpots[id]
      x = g.position.x + (ps.x - g.position.x) * (arrange.dragging === id ? 1 : 0.25)
      z = g.position.z + (ps.z - g.position.z) * (arrange.dragging === id ? 1 : 0.25)
      want = ps.yaw
    }
    g.position.set(x, 0, z)
    g.rotation.y += (want - g.rotation.y) * 0.15
    motion.current.speed = moving ? 1 : 0
    // 반응: 기쁘면 폴짝폴짝, 시무룩하면 고개 푹, 끌고 있으면 살짝 들려요
    const b = body.current
    if (b) {
      const time = state.clock.elapsedTime
      const lifted = arrange.dragging === id ? 0.25 : 0
      const hop = reacting === 'happy' ? Math.abs(Math.sin(time * 7)) * 0.22 : photo ? Math.abs(Math.sin(time * 3 + delay)) * 0.04 : 0
      b.position.y += (hop + lifted - b.position.y) * 0.5
      const tilt = reacting === 'sad' ? 0.22 : 0
      b.rotation.x += (tilt - b.rotation.x) * 0.15
    }
    if (ring.current) ring.current.visible = arranging && arrange.selected === id && !arrange.hideRing
  })

  return (
    <group ref={group} visible={false}>
      <group
        ref={body}
        onPointerDown={(e) => {
          if (!arranging) return
          e.stopPropagation()
          arrange.dragging = id
          arrange.selected = id
          document.body.style.cursor = 'grabbing'
        }}
        onPointerOver={() => arranging && (document.body.style.cursor = 'grab')}
        onPointerOut={() => arranging && !arrange.dragging && (document.body.style.cursor = '')}
      >
        <Character spec={id === 'me' ? monsoongSpec : SPECS[id]} motion={motion} timeOffset={delay * 3} />
      </group>
      {/* 고른 캐릭터 발밑 동그라미 */}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.03} visible={false}>
        <ringGeometry args={[0.42, 0.5, 40]} />
        <meshBasicMaterial color="#ffc94a" transparent opacity={0.85} depthWrite={false} />
      </mesh>
      {gift && <Gift position={[0.4, 0, 0.36]} size={0.36} color={GIFT_COLORS[id]} ribbon="#fffaf3" rotation={0.3} />}
      {reacting && (
        <Html position={[0, 1.95, 0]} center zIndexRange={[20, 0]}>
          <div className={`emote ${reacting}`}>{reacting === 'happy' ? '💖' : '💧'}</div>
        </Html>
      )}
    </group>
  )
}

/** 끄는 동안 바닥 위 위치를 읽는 보이지 않는 판 */
function ArrangeFloor() {
  useEffect(() => {
    const up = () => {
      arrange.dragging = null
      document.body.style.cursor = ''
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position={[5.3, 0.01, -1.5]}
      onPointerMove={(e) => {
        const id = arrange.dragging
        if (!id) return
        const p = photoSpots[id]
        p.x = Math.min(PHOTO_AREA.x1, Math.max(PHOTO_AREA.x0, e.point.x))
        p.z = Math.min(PHOTO_AREA.z1, Math.max(PHOTO_AREA.z0, e.point.z))
      }}
    >
      <planeGeometry args={[12, 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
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
