import { useKeyboardControls } from '@react-three/drei'
import { playerPos } from './playerPos'
import { partyCam, playerSpot } from '../party/stage'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import { Group, PointLight, Vector3 } from 'three'
import { Controls, type ControlName } from '../game/controls'
import { isUiOpen, useGame } from '../game/store'
import { lampBulbMaterial } from '../world/timeOfDay'
import { CarryStack } from './CarryStack'
import { Monsoong, type MotionState } from './Monsoong'
import { intro } from './introState'
import { sfx } from '../audio/sound'
import { isIndoor } from '../world/indoor'
import { SpawnPoof } from './SpawnPoof'

const WALK_SPEED = 5
const RUN_SPEED = 8.5
/** 동숲 시점: 캐릭터 뒤쪽 위에서 고정 각도로 내려다봄 */
const CAMERA_OFFSET = new Vector3(0, 10, 10)
const CAMERA_LOOK_OFFSET = new Vector3(0, 0.8, 0)
const titleLook = new Vector3()

const START_POSITION: [number, number, number] = [-5.4, 1, 1]

const dir = new Vector3()
const camTarget = new Vector3()
const lookTarget = new Vector3()

function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  let diff = target - current
  diff = Math.atan2(Math.sin(diff), Math.cos(diff))
  return current + diff * (1 - Math.exp(-lambda * dt))
}

export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<Group>(null)
  const motion = useRef<MotionState>({ speed: 0 })
  const [subscribe, getKeys] = useKeyboardControls<ControlName>()
  const firstFrame = useRef(true)

  // E 키 → 지금 가까이 있는 오브젝트와 상호작용
  useEffect(
    () =>
      subscribe(
        (s) => s[Controls.interact],
        (pressed) => {
          if (pressed) useGame.getState().interact()
        },
      ),
    [subscribe],
  )

  // 개발용: window.__teleport(x, z) 로 순간이동
  useEffect(() => {
    if (!import.meta.env.DEV) return
    ;(window as unknown as { __teleport: (x: number, z: number) => void }).__teleport = (x, z) => {
      body.current?.setTranslation({ x, y: 1, z }, true)
      firstFrame.current = true
    }
  }, [])

  // 파티 땐 머리 위 짐을 내려놔요
  const inParty = useGame((s) => s.party !== null)
  const spotVersion = useRef(0)
  const stepT = useRef(0)
  const partyLook = useRef(new Vector3())

  useFrame((state, delta) => {
    const rb = body.current
    if (!rb) return
    const dt = Math.min(delta, 0.05)
    // 파티 연출: 사진 자리로 순간이동하고 친구들 쪽을 봐요
    if (spotVersion.current !== playerSpot.version) {
      spotVersion.current = playerSpot.version
      rb.setTranslation({ x: playerSpot.x, y: 1, z: playerSpot.z }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (visual.current) visual.current.rotation.y = playerSpot.yaw
      // 카메라도 같이 순간이동 (맵을 가로질러 날아가지 않게)
      firstFrame.current = true
    }
    const keys = getKeys()

    // 카메라가 회전하지 않으니 월드 축 그대로: W = 화면 위(-Z)
    dir.set(
      Number(keys.right) - Number(keys.left),
      0,
      Number(keys.back) - Number(keys.forward),
    )
    // 폰·진열대·계산대 패널을 보는 동안, 등장 연출 중에는 멈춰 있기
    if (isUiOpen(useGame.getState()) || intro.playing) dir.set(0, 0, 0)
    const moving = dir.lengthSq() > 0
    if (moving) dir.normalize()

    const maxSpeed = keys.run ? RUN_SPEED : WALK_SPEED
    const vel = rb.linvel()
    const vx = damp(vel.x, dir.x * maxSpeed, 18, dt)
    const vz = damp(vel.z, dir.z * maxSpeed, 18, dt)
    rb.setLinvel({ x: vx, y: vel.y, z: vz }, true)

    const planar = Math.hypot(vx, vz)
    motion.current.speed = planar / WALK_SPEED
    // 👣 발소리: 걸음 빠르기에 맞춰 뽀득뽀득 (집·마트·친구 집 안은 톡톡)
    if (planar > 0.6) {
      stepT.current += dt * (planar / WALK_SPEED) * 3.1
      if (stepT.current >= 1) {
        stepT.current -= 1
        const t = rb.translation()
        sfx.step(!isIndoor(t.x, t.z))
      }
    } else stepT.current = 0.6

    if (visual.current && moving) {
      const targetYaw = Math.atan2(dir.x, dir.z)
      visual.current.rotation.y = dampAngle(visual.current.rotation.y, targetYaw, 12, dt)
    }

    // 카메라 따라가기
    const p = rb.translation()
    playerPos.x = p.x
    playerPos.z = p.z
    if (visual.current) playerPos.yaw = visual.current.rotation.y
    if (import.meta.env.DEV) {
      ;(window as unknown as { __monsoong?: { x: number; z: number } }).__monsoong = { x: p.x, z: p.z }
    }
    camTarget.set(p.x, p.y, p.z).add(CAMERA_OFFSET)
    lookTarget.set(p.x, p.y, p.z).add(CAMERA_LOOK_OFFSET)
    if (!useGame.getState().started) {
      // 시작 화면: 앞마당 쪽에서 집을 바라보며 천천히 좌우로 흔들려요
      const a = Math.sin(state.clock.elapsedTime * 0.07) * 0.45
      state.camera.position.set(Math.sin(a) * 13 - 1, 6.2, -7.5 - Math.cos(a) * 13)
      titleLook.set(-0.5, 1.6, -6.5)
      state.camera.lookAt(titleLook)
      // 시작하면 여기서 몽숭이 쪽으로 스르르 날아가요
      firstFrame.current = false
      return
    }
    if (partyCam.active) {
      useGame.getState().setFocus(null)
      // 파티 연출 카메라
      const k = 1 - Math.exp(-2.6 * dt)
      state.camera.position.lerp(partyCam.pos, k)
      partyLook.current.lerp(partyCam.look, k)
      state.camera.lookAt(partyLook.current)
      return
    }
    partyLook.current.copy(lookTarget)
    if (firstFrame.current) {
      state.camera.position.copy(camTarget)
      firstFrame.current = false
    } else {
      const k = 1 - Math.exp(-5 * dt)
      state.camera.position.lerp(camTarget, k)
    }
    state.camera.lookAt(lookTarget)

    // 가장 가까운 상호작용 오브젝트 찾기
    const { interactables, setFocus } = useGame.getState()
    let best: string | null = null
    let bestDist = Infinity
    for (const item of Object.values(interactables)) {
      const d = Math.hypot(item.position[0] - p.x, item.position[2] - p.z)
      if (d < item.radius && d < bestDist) {
        best = item.id
        bestDist = d
      }
    }
    setFocus(best)
  })

  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={START_POSITION}
      enabledRotations={[false, false, false]}
      linearDamping={0.5}
      friction={0}
      canSleep={false}
    >
      {/* 캡슐 중심이 0.8 높이 → 발바닥이 원점, 큰 머리와 귀를 감싸는 굵기 */}
      <CapsuleCollider args={[0.3, 0.5]} position={[0, 0.8, 0]} />
      {/* 💨 펑! 연기 7개와 함께 등장 */}
      <SpawnPoof>
        <group ref={visual} visible={!inParty}>
          <Monsoong motion={motion} />
          {/* 🧺 담은 물건이 머리 위에 쌓여요 */}
          {!inParty && <CarryStack motion={motion} />}
        </group>
      </SpawnPoof>
      {/* 밤에 몽숭이가 어둠에 묻히지 않게 비춰 주는 은은한 빛 */}
      <NightGlow />
    </RigidBody>
  )
}

/** 밤 정도(가로등 밝기)를 따라 켜지는 머리 위 빛 */
function NightGlow() {
  const light = useRef<PointLight>(null)
  useFrame(() => {
    if (light.current) light.current.intensity = Math.max(0, lampBulbMaterial.emissiveIntensity - 0.3) * 1.6
  })
  return <pointLight ref={light} position={[0, 2.6, 1.2]} color="#ffe2bd" intensity={0} distance={6} decay={1.2} />
}
