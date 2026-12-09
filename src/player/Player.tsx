import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import { Group, Vector3 } from 'three'
import { Controls, type ControlName } from '../game/controls'
import { useGame } from '../game/store'
import { Monsoong, type MotionState } from './Monsoong'

const WALK_SPEED = 4
const RUN_SPEED = 7
/** 동숲 시점: 캐릭터 뒤쪽 위에서 고정 각도로 내려다봄 */
const CAMERA_OFFSET = new Vector3(0, 10, 10)
const CAMERA_LOOK_OFFSET = new Vector3(0, 0.8, 0)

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

  useFrame((state, delta) => {
    const rb = body.current
    if (!rb) return
    const dt = Math.min(delta, 0.05)
    const keys = getKeys()

    // 카메라가 회전하지 않으니 월드 축 그대로: W = 화면 위(-Z)
    dir.set(
      Number(keys.right) - Number(keys.left),
      0,
      Number(keys.back) - Number(keys.forward),
    )
    // 폰을 보는 동안은 멈춰 있기
    if (useGame.getState().phoneOpen) dir.set(0, 0, 0)
    const moving = dir.lengthSq() > 0
    if (moving) dir.normalize()

    const maxSpeed = keys.run ? RUN_SPEED : WALK_SPEED
    const vel = rb.linvel()
    const vx = damp(vel.x, dir.x * maxSpeed, 14, dt)
    const vz = damp(vel.z, dir.z * maxSpeed, 14, dt)
    rb.setLinvel({ x: vx, y: vel.y, z: vz }, true)

    const planar = Math.hypot(vx, vz)
    motion.current.speed = planar / WALK_SPEED

    if (visual.current && moving) {
      const targetYaw = Math.atan2(dir.x, dir.z)
      visual.current.rotation.y = dampAngle(visual.current.rotation.y, targetYaw, 12, dt)
    }

    // 카메라 따라가기
    const p = rb.translation()
    if (import.meta.env.DEV) {
      ;(window as unknown as { __monsoong?: { x: number; z: number } }).__monsoong = { x: p.x, z: p.z }
    }
    camTarget.set(p.x, p.y, p.z).add(CAMERA_OFFSET)
    lookTarget.set(p.x, p.y, p.z).add(CAMERA_LOOK_OFFSET)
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
      <group ref={visual}>
        <Monsoong motion={motion} />
      </group>
    </RigidBody>
  )
}
