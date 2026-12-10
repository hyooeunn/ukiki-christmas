import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import { Quaternion, Vector3, type Group } from 'three'
import { useGame } from '../game/store'
import { BALL_MAX, BASE_MIN, FIND_INFO, HEAD_MIN, SNOWMAN_SPOT, type SnowFind } from '../game/snowman'
import { YARD } from '../job/job'
import { playerPos } from '../player/playerPos'
import { Interactable } from '../world/Interactable'
import { SnowmanModel } from './SnowmanModel'
import { branchGeometry, partMat, snowballGeometry, snowMat } from './snowmanShapes'

/**
 * ⛄ 마당 눈사람 — 굴리고, 쌓고, 집에서 찾은 장식으로 꾸며요
 */
export function SnowmanYard() {
  return (
    <>
      <SnowmanSpot />
      <RollingBall />
      <FindSpot find={['carrot']} position={[7.45, 0, -1.25]} label="냉장고 열어 보기" />
      <FindSpot find={['scarf', 'hat']} position={[-8.05, 0, -4.25]} label="옷장 열어 보기" />
      <FindSpot find={['buttons']} position={[-4.35, 0, -5.0]} label="책상 서랍 열어 보기" radius={0.9} />
      <BranchPile position={[-7.6, 0, -8.3]} />
    </>
  )
}

function SnowmanSpot() {
  const snowman = useGame((s) => s.snowman)
  const rolling = useGame((s) => s.rolling)
  const finds = useGame((s) => s.snowFinds)
  const { base, head, deco } = snowman

  const label =
    rolling !== null
      ? base === null
        ? '몸통으로 놓기'
        : '머리로 올리기'
      : base === null
        ? '눈덩이 굴리기'
        : head === null
          ? '머리 굴리기'
          : deco
            ? '눈사람 다시 꾸미기'
            : '눈사람 꾸미기'

  return (
    <>
      {base !== null ? (
        <RigidBody type="fixed" colliders={false} position={SNOWMAN_SPOT}>
          <CylinderCollider args={[base, base * 0.85]} position={[0, base, 0]} />
          <SnowmanModel base={base} head={head} deco={deco} />
        </RigidBody>
      ) : (
        // 아직 빈자리: 눈 위에 동그랗게 표시
        <mesh position={[SNOWMAN_SPOT[0], 0.03, SNOWMAN_SPOT[2]]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.55, 0.68, 40]} />
          <meshBasicMaterial color="#9fc3dd" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      )}
      <Interactable
        id="snowman"
        label={label}
        position={SNOWMAN_SPOT}
        radius={base ? base + 1.3 : 1.6}
        onInteract={() => {
          const g = useGame.getState()
          if (g.rolling !== null) {
            const need = g.snowman.base === null ? BASE_MIN : HEAD_MIN
            if (g.rolling < need) return g.showToast('⛄ 아직 작아! 마당을 조금 더 굴려 보자')
            // 놓기 전 상태로 판단해야 해요 (g는 놓기 전 스냅숏) — 몸통이 없었으면 방금 놓은 게 몸통
            const wasBase = g.snowman.base === null
            g.placeBall()
            if (wasBase) return g.showToast('⛄ 통통한 몸통 완성! 이번엔 머리를 굴리자')
            // 다 쌓으면 몽숭이가 혼잣말 — 꾸밀 걸 찾으러 가자
            g.sayMonkey(finds.length === 0 ? '눈사람 완성! 근데 좀 허전한데… 🤔 집에서 꾸밀 만한 거 찾아볼까?' : '눈사람 완성! 찾아 둔 걸로 꾸며 볼까? ✨')
            return g.showToast(finds.length === 0 ? '🏠 냉장고·옷장·책상, 마당 나무 밑도 뒤져 보자!' : '⛄ 눈사람 앞에서 [E] 눌러서 꾸미기')
          }
          if (g.snowman.base === null || g.snowman.head === null) {
            g.startRolling()
            return g.showToast('⛄ 눈덩이를 밀고 마당을 돌아다니면 점점 커져! 다 키우면 여기로 와서 [E]')
          }
          if (finds.length === 0) {
            g.sayMonkey('꾸밀 게 하나도 없네… 집에서 뭐 찾아볼까? 🔍')
            return g.showToast('🏠 냉장고·옷장·책상, 마당 나무 밑도 뒤져 보자!')
          }
          g.openSnowman()
        }}
      />
    </>
  )
}

const ahead = new Vector3()
const axis = new Vector3()
const spinQ = new Quaternion()

/** 몽숭이 앞에서 데굴데굴 — 마당 눈 위를 지나가면 점점 커져요 */
function RollingBall() {
  const rolling = useGame((s) => s.rolling)
  const group = useRef<Group>(null)
  const ball = useRef<Group>(null)
  const last = useRef<{ x: number; z: number } | null>(null)
  const r = useRef(rolling ?? 0)

  useFrame(() => {
    const g = useGame.getState()
    if (g.rolling === null || !group.current || !ball.current) {
      last.current = null
      return
    }
    if (Math.abs(r.current - g.rolling) > 0.05) r.current = g.rolling
    const rad = r.current
    ahead.set(Math.sin(playerPos.yaw), 0, Math.cos(playerPos.yaw)).multiplyScalar(0.55 + rad)
    const x = playerPos.x + ahead.x
    const z = playerPos.z + ahead.z
    group.current.position.set(x, rad * 0.95, z)
    ball.current.scale.setScalar(rad)

    const prev = last.current
    last.current = { x, z }
    if (!prev) return
    const dx = x - prev.x
    const dz = z - prev.z
    const d = Math.hypot(dx, dz)
    if (d < 1e-4 || d > 1) return
    // 굴러간 거리만큼 회전
    axis.set(dz, 0, -dx).normalize()
    spinQ.setFromAxisAngle(axis, d / rad)
    ball.current.quaternion.premultiply(spinQ)
    // 마당 눈 위에서만 눈이 묻어요
    const inYard = x > YARD.x0 - 0.5 && x < YARD.x1 + 0.5 && z > YARD.z0 - 0.5 && z < YARD.z1 + 0.8
    if (inYard && rad < BALL_MAX) {
      r.current = Math.min(BALL_MAX, rad + d * 0.012)
      if (r.current - g.rolling > 0.01) g.growBall(r.current)
    }
  })

  if (rolling === null) return null
  return (
    <group ref={group}>
      <group ref={ball}>
        <mesh geometry={snowballGeometry()} material={snowMat} castShadow receiveShadow />
      </group>
    </group>
  )
}

/** 집 안 뒤지기 — 한 번 찾으면 끝 */
function FindSpot({ find, position, label, radius = 1.15 }: { find: SnowFind[]; position: [number, number, number]; label: string; radius?: number }) {
  const id = `find-${find.join('-')}`
  return (
    <Interactable
      id={id}
      label={label}
      position={position}
      radius={radius}
      onInteract={() => {
        const g = useGame.getState()
        const got = find.filter((f) => g.findSnow(f))
        if (got.length === 0) return g.showToast('🔍 여긴 이미 다 챙겼어')
        g.showToast(`${got.map((f) => FIND_INFO[f].emoji + ' ' + FIND_INFO[f].name).join(', ')} 찾았다! 눈사람한테 딱이야`)
      }}
    />
  )
}

/** 마당 나무 밑 나뭇가지 더미 */
function BranchPile({ position }: { position: [number, number, number] }) {
  const found = useGame((s) => s.snowFinds.includes('branches'))
  return (
    <>
      {!found && (
        <group position={position}>
          {[0, 1.9, 3.6].map((a, i) => (
            <mesh key={i} geometry={branchGeometry()} material={partMat} position={[Math.cos(a) * 0.12, 0.03, Math.sin(a) * 0.12]} rotation={[-Math.PI / 2 + 0.05, 0, a]} scale={1.3} castShadow />
          ))}
        </group>
      )}
      <FindSpot find={['branches']} position={position} label="나뭇가지 줍기" radius={1.1} />
    </>
  )
}
