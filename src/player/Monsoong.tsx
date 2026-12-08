import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Vector3,
} from 'three'
import { createMonsoongMaterial } from './monsoongMaterial'
import {
  createMonsoongBones,
  getMonsoongGeometry,
  jointPosition,
  surfacePointFront,
} from './monsoongModel'

export type MotionState = {
  /** 0 = 서 있음, 1 = 걷기, 1 이상 = 달리기 */
  speed: number
}

type Props = { motion: RefObject<MotionState> }

const Z = new Vector3(0, 0, 1)

/** 눈: 반들반들한 단추 눈 + 반짝이 두 개 (머리 뼈를 따라 움직여요) */
function makeEyes() {
  const group = new Group()
  const head = jointPosition('head')
  const sphere = new SphereGeometry(1, 32, 20)
  const eyeMat = new MeshPhysicalMaterial({
    color: '#2a160d',
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  })
  const shine = new MeshBasicMaterial({ color: '#ffffff' })

  for (const s of [-1, 1]) {
    const { point, normal } = surfacePointFront(s * 0.165, 0.85)
    const eye = new Group()
    eye.position.copy(point).sub(head).addScaledVector(normal, -0.012)
    eye.quaternion.copy(new Quaternion().setFromUnitVectors(Z, normal))

    const ball = new Mesh(sphere, eyeMat)
    ball.scale.set(0.068, 0.072, 0.04)
    const big = new Mesh(sphere, shine)
    big.scale.set(0.02, 0.02, 0.01)
    big.position.set(0.022, 0.03, 0.036)
    const small = new Mesh(sphere, shine)
    small.scale.set(0.009, 0.009, 0.006)
    small.position.set(-0.024, -0.026, 0.035)
    eye.add(ball, big, small)
    group.add(eye)
  }
  return group
}

/**
 * 몽숭이 🐵 — 이음새 없는 메쉬 하나 + 뼈대(스키닝).
 * 관절 근처 정점은 여러 뼈를 섞어서 따라가서, 움직여도 인형처럼 말랑하게 휘어요.
 */
export function Monsoong({ motion }: Props) {
  const root = useRef<Group>(null)
  const phase = useRef(0)

  const rig = useMemo(() => {
    const geometry = getMonsoongGeometry()
    const material = createMonsoongMaterial()
    const mesh = new SkinnedMesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    const { bones, list } = createMonsoongBones()
    mesh.add(bones.root)
    mesh.updateMatrixWorld(true)
    mesh.bind(new Skeleton(list))
    bones.head.add(makeEyes())
    return { mesh, material, bones, restBodyY: bones.body.position.y }
  }, [])
  const bonesRef = useRef(rig.bones)

  useEffect(() => () => rig.material.dispose(), [rig])

  useFrame((state, dt) => {
    const bones = bonesRef.current
    const speed = motion.current?.speed ?? 0
    const moving = Math.min(speed, 1)
    const idle = 1 - moving
    const t = state.clock.elapsedTime
    phase.current += dt * (9 + speed * 5) * moving
    const ph = phase.current
    const swing = Math.sin(ph) * moving

    // 짧은 다리라 종종걸음
    bones.legL.rotation.x = -swing * 0.65
    bones.legR.rotation.x = swing * 0.65
    bones.armL.rotation.x = swing * 0.6
    bones.armR.rotation.x = -swing * 0.6
    bones.armL.rotation.z = -0.05 - idle * Math.sin(t * 2) * 0.04
    bones.armR.rotation.z = 0.05 + idle * Math.sin(t * 2) * 0.04

    // 몸 좌우로 뒤뚱뒤뚱
    bones.body.rotation.z = Math.sin(ph) * 0.09 * moving
    bones.body.rotation.y = Math.sin(ph) * 0.06 * moving
    bones.body.position.y = rig.restBodyY - Math.abs(Math.cos(ph)) * 0.02 * moving

    // 큰 머리는 살짝 늦게 따라 흔들리고, 서 있을 땐 갸웃갸웃
    bones.head.rotation.z = -Math.sin(ph - 0.6) * 0.07 * moving + idle * Math.sin(t * 0.9) * 0.05
    bones.head.rotation.x = idle * Math.sin(t * 1.3) * 0.025 + moving * 0.05

    // 귀가 걸음에 맞춰 팔랑
    const flap = Math.sin(ph * 2 - 1) * 0.12 * moving + idle * Math.sin(t * 1.7) * 0.03
    bones.earL.rotation.z = flap
    bones.earR.rotation.z = -flap

    bones.tail.rotation.y = Math.sin(t * (moving > 0.05 ? 9 : 2.5)) * 0.3
    bones.tail.rotation.z = Math.sin(t * 1.9) * 0.08

    if (root.current) {
      root.current.position.y =
        moving > 0.05 ? Math.abs(Math.sin(ph)) * 0.06 * moving : Math.sin(t * 2) * 0.008
    }
  })

  return (
    <group ref={root}>
      <primitive object={rig.mesh} />
    </group>
  )
}
