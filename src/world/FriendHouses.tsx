import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, PointLight } from 'three'
import { Character, type MotionState } from '../characters/Character'
import { FRIENDS } from '../characters/friends'
import { useGame } from '../game/store'
import { playerPos } from '../player/playerPos'
import { Ball, Books, Cyl, Fixed, FloorLamp, Frame, Garland, Gift, Plant, Window } from './decor/kit'
import { FeltSign } from './FeltSign'
import { doorInside, doorOutside, FRIEND_HOMES, ROOM, type FriendHome } from './friendHomes'
import { INTERIOR_X } from './indoor'
import { Interactable } from './Interactable'
import { Felt, SoftBox } from './soft'
import { travel } from './travel'
import { Solid, Wall } from './Wall'

/** 🏡 친구네 집 네 채: 바깥 문 + 안쪽 방 */
export function FriendHouses() {
  return (
    <>
      {FRIEND_HOMES.map((h) => (
        <FriendHouse key={h.id} home={h} />
      ))}
      <RoomLight />
    </>
  )
}

function FriendHouse({ home }: { home: FriendHome }) {
  const [ox, oz] = doorOutside(home)
  const [ix, iz] = doorInside(home)
  return (
    <>
      {/* 바깥: 문패 + 들어가기 */}
      <FeltSign text={`${home.name}네 집`} position={[home.cottage[0], 2.5, home.cottage[1] + 2.42]} width={2.2} color="#8c5c3c" />
      <Interactable
        id={`home-${home.id}`}
        label={`🚪 ${home.name}네 들어가기`}
        position={[ox, 0, oz - 0.35]}
        radius={1.2}
        onInteract={() => {
          if (useGame.getState().minutes >= 18 * 60 + 30) {
            useGame.getState().sayMonkey(`${withNeun(home.name)} 벌써 우리 집에 오는 중이겠다! 얼른 가자 🏃`)
            return
          }
          travel(ix, iz, Math.PI)
        }}
      />
      <Room home={home} />
    </>
  )
}

function Room({ home }: { home: FriendHome }) {
  const [cx, cz] = home.room
  const { w, d } = ROOM
  const [ix, iz] = doorInside(home)
  const [ox, oz] = doorOutside(home)
  const front = cz + d / 2
  const back = cz - d / 2
  const talk = useRef(0)
  const friendAt: [number, number, number] = [cx + 1.6, 0, cz - 0.6]
  return (
    <group>
      {/* 바닥 + 둥근 러그 */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.012, cz]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <Felt color={home.floor} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[cx + 0.4, 0.02, cz + 0.4]} receiveShadow>
        <circleGeometry args={[1.6, 40]} />
        <Felt color={home.rug} />
      </mesh>
      {/* 벽: 뒤·양옆은 높게, 카메라 쪽 앞벽은 낮게 (문 자리만 비워요) */}
      <Wall at={[cx, back]} size={[w + 0.3, 0.3]} color={home.wall} />
      <Wall at={[cx - w / 2, cz]} size={[0.3, d]} color={home.wall} />
      <Wall at={[cx + w / 2, cz]} size={[0.3, d]} color={home.wall} />
      <Wall at={[cx - w / 4 - 0.45, front]} size={[w / 2 - 0.9, 0.3]} color={home.wall} cutaway />
      <Wall at={[cx + w / 4 + 0.45, front]} size={[w / 2 - 0.9, 0.3]} color={home.wall} cutaway />
      {/* 문 바깥쪽은 막아 둬요 (나가기는 [E]로) */}
      <Fixed position={[cx, 0, front + 0.35]} box={[1.8, 3, 0.3]}>
        <SoftBox size={[1.6, 0.06, 0.5]} position={[0, 0.03, -0.25]} color="#c98a52" radius={0.02} />
      </Fixed>
      <Window position={[cx - 1.8, 1.7, back + 0.2]} />
      <Window position={[cx + 1.8, 1.7, back + 0.2]} w={1.2} />
      {/* 친구 */}
      <Friend home={home} at={friendAt} />
      <Interactable
        id={`talk-${home.id}`}
        label={`💬 ${withRang(home.name)} 얘기하기`}
        position={[friendAt[0], 0, friendAt[2] + 0.4]}
        radius={1.5}
        onInteract={() => {
          const g = useGame.getState()
          const lines = home.lines(g)
          g.sayNpc(lines[talk.current % lines.length], [friendAt[0], 2.9, friendAt[2]])
          talk.current++
        }}
      />
      {/* 나가기 */}
      <Interactable id={`exit-${home.id}`} label="🚪 밖으로 나가기" position={[ix, 0, iz + 0.5]} radius={1.0} onInteract={() => travel(ox, oz, 0)} />
      <Decor home={home} />
    </group>
  )
}

/** 친구는 몽숭이가 오면 쳐다보고 콩콩 */
function Friend({ home, at }: { home: FriendHome; at: [number, number, number] }) {
  const root = useRef<Group>(null)
  const motion = useRef<MotionState>({ speed: 0 })
  useFrame((state, dt) => {
    const g = root.current
    if (!g) return
    const dx = playerPos.x - at[0]
    const dz = playerPos.z - at[2]
    const near = Math.hypot(dx, dz) < 6
    const target = near ? Math.atan2(dx, dz) : 0.3
    let diff = target - g.rotation.y
    diff = Math.atan2(Math.sin(diff), Math.cos(diff))
    g.rotation.y += diff * Math.min(1, dt * 4)
    g.position.y = at[1] + (near ? Math.abs(Math.sin(state.clock.elapsedTime * 3)) * 0.05 : 0)
  })
  return (
    <group ref={root} position={at} scale={0.95}>
      <Character spec={FRIENDS[home.id]} motion={motion} timeOffset={home.room[1]} />
    </group>
  )
}

/** 친구마다 다른 방 꾸밈 */
function Decor({ home }: { home: FriendHome }) {
  const [cx, cz] = home.room
  const { w, d } = ROOM
  const back = cz - d / 2
  const L = cx - w / 2
  const R = cx + w / 2
  // 공통: 침대, 작은 탁자, 화분, 스탠드
  const common = (
    <>
      <Solid position={[L + 1.2, 0, back + 1.3]} size={[1.8, 0.5, 2.2]} color="#ffffff" />
      <SoftBox size={[1.7, 0.16, 1.6]} position={[L + 1.2, 0.58, back + 1.55]} color={home.rug} radius={0.07} />
      <SoftBox size={[1.2, 0.2, 0.45]} position={[L + 1.2, 0.62, back + 0.5]} color="#fffaf3" radius={0.1} />
      <Solid position={[cx - 0.4, 0, cz + 0.5]} size={[1.1, 0.55, 0.8]} color="#c98a52" />
      <Plant position={[R - 0.6, 0, back + 0.6]} />
      <FloorLamp position={[L + 0.5, 0, cz + 1.8]} />
    </>
  )
  switch (home.id) {
    case 'momo':
      return (
        <>
          {common}
          {/* 딸기 케이크 모형 + 당근 쿠션 */}
          <Cyl position={[cx - 0.4, 0.55, cz + 0.5]} r={0.26} h={0.2} color="#fff4ea" />
          <Ball position={[cx - 0.4, 0.8, cz + 0.5]} r={0.07} color="#e0473f" />
          <Ball position={[cx - 0.3, 0.79, cz + 0.42]} r={0.06} color="#e0473f" />
          <Ball position={[R - 1.2, 0.18, cz + 1.6]} r={0.22} color="#f39a4c" scale={[1.6, 0.8, 0.8]} />
          <Frame position={[cx, 1.7, back + 0.18]} art="#f2a7a4" />
          <Gift position={[R - 1.6, 0, back + 0.7]} size={0.45} color="#f2a7a4" ribbon="#fffaf3" />
        </>
      )
    case 'gomi':
      return (
        <>
          {common}
          {/* 꿀단지 + 책장 + 벽에 반짝 전구 */}
          {[0, 1, 2].map((i) => (
            <Cyl key={i} position={[cx - 0.65 + i * 0.25, 0.55, cz + 0.5]} r={0.1} h={0.22} color="#f2b443" />
          ))}
          <Solid position={[R - 0.3, 0, cz + 0.4]} size={[0.5, 1.8, 1.8]} color="#b07848" />
          <Books origin={[R - 0.55, 1.2, cz - 0.3]} count={9} axis="z" facing={-Math.PI / 2} />
          <Garland from={[L + 0.3, 2.6, back + 0.25]} to={[R - 0.3, 2.6, back + 0.25]} sag={0.4} bulbs={14} />
        </>
      )
    case 'ppiyak':
      return (
        <>
          {common}
          {/* 별 포스터 + 둥지 쿠션 */}
          {[-2, 0, 2].map((x) => (
            <Frame key={x} position={[cx + x * 0.55, 2.1, back + 0.18]} w={0.5} h={0.5} art="#f5d06b" />
          ))}
          <mesh position={[R - 1.3, 0.15, cz + 1.4]} rotation-x={-Math.PI / 2}>
            <torusGeometry args={[0.45, 0.17, 12, 28]} />
            <Felt color="#c98a52" />
          </mesh>
          <Ball position={[cx - 0.4, 0.66, cz + 0.5]} r={0.12} color="#f5d06b" />
        </>
      )
    case 'peng':
      return (
        <>
          {common}
          {/* 코코아 머그 + 담요 + 물고기 액자 */}
          <Cyl position={[cx - 0.4, 0.55, cz + 0.5]} r={0.11} h={0.2} color="#a9cfe6" />
          <SoftBox size={[1.4, 0.08, 1.0]} position={[R - 1.4, 0.05, cz + 1.4]} color="#8fa9d6" radius={0.04} />
          <Frame position={[cx, 1.7, back + 0.18]} art="#7fb6ff" />
          <Ball position={[R - 1.0, 0.25, back + 1.4]} r={0.25} color="#ffffff" />
        </>
      )
  }
}

/** 친구 집 안에 있을 때만 켜지는 포근한 방 불빛 (항상 하나라서 다른 곳 성능엔 영향 없어요) */
function RoomLight() {
  const light = useRef<PointLight>(null)
  useFrame(() => {
    const l = light.current
    if (!l) return
    const inside = playerPos.x > INTERIOR_X - ROOM.w
    const home = inside ? FRIEND_HOMES.reduce((a, b) => (Math.abs(b.room[1] - playerPos.z) < Math.abs(a.room[1] - playerPos.z) ? b : a)) : null
    if (home) l.position.set(home.room[0], 2.6, home.room[1])
    l.intensity = home ? 6 : 0
  })
  return <pointLight ref={light} color="#ffd9a8" intensity={0} distance={10} decay={1.4} />
}

/** 받침 있으면 '이랑/은', 없으면 '랑/는' */
const hasBatchim = (w: string) => {
  const c = w.charCodeAt(w.length - 1) - 0xac00
  return c >= 0 && c <= 11171 && c % 28 !== 0
}
const withRang = (w: string) => w + (hasBatchim(w) ? '이랑' : '랑')
const withNeun = (w: string) => w + (hasBatchim(w) ? '은' : '는')
