import { Outlines } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  Vector3,
} from 'three'
import { OUTLINE_COLOR } from '../world/toonStyle'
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

/** 눈: 표면에 딱 붙은 까만 눈 + 하이라이트 (머리 뼈를 따라 움직여요) */
function makeEyes() {
  const group = new Group()
  const head = jointPosition('head')
  const eyeGeo = new SphereGeometry(1, 20, 14)
  const dark = new MeshBasicMaterial({ color: '#1e1410' })
  const shine = new MeshBasicMaterial({ color: '#ffffff' })
  for (const s of [-1, 1]) {
    const p = surfacePointFront(s * 0.13, 1.4)
    const eye = new Mesh(eyeGeo, dark)
    eye.scale.set(0.042, 0.058, 0.025)
    eye.position.copy(p).sub(head)
    eye.position.z -= 0.006
    eye.rotation.y = s * 0.28
    const hl = new Mesh(eyeGeo, shine)
    hl.scale.set(0.013, 0.013, 0.008)
    hl.position.copy(eye.position).add(new Vector3(s * 0.012 + 0.008, 0.02, 0.022))
    group.add(eye, hl)
  }
  return group
}

/**
 * 몽숭이 🐵 — 이음새 없는 메쉬 하나 + 뼈대(스키닝).
 * 관절 근처 정점은 여러 뼈를 섞어서 따라가서, 움직여도 찰흙처럼 매끈하게 휘어요.
 */
export function Monsoong({ motion }: Props) {
  const root = useRef<Group>(null)
  const phase = useRef(0)

  const rig = useMemo(() => {
    const geometry = getMonsoongGeometry()
    const material = createMonsoongMaterial()
    const mesh = new SkinnedMesh(geometry, material)
    mesh.castShadow = true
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
    const t = state.clock.elapsedTime
    phase.current += dt * (7 + speed * 5) * moving

    const ph = phase.current
    const swing = Math.sin(ph) * 0.75 * moving
    const idle = 1 - moving

    bones.legL.rotation.x = -swing
    bones.legR.rotation.x = swing
    bones.armL.rotation.x = swing * 0.9
    bones.armR.rotation.x = -swing * 0.9
    bones.armL.rotation.z = -0.08 - idle * Math.sin(t * 2) * 0.03
    bones.armR.rotation.z = 0.08 + idle * Math.sin(t * 2) * 0.03

    // 엉덩이 실룩 + 통통 튀기
    bones.body.rotation.z = Math.sin(ph) * 0.07 * moving
    bones.body.rotation.y = Math.sin(ph) * 0.08 * moving
    bones.body.position.y = rig.restBodyY - Math.abs(Math.cos(ph)) * 0.03 * moving

    // 머리는 반대로 살짝 기울여 균형, 가만히 있을 땐 갸웃갸웃
    bones.head.rotation.z = -Math.sin(ph) * 0.06 * moving + idle * Math.sin(t * 0.9) * 0.06
    bones.head.rotation.x = idle * Math.sin(t * 1.3) * 0.03 + moving * 0.06

    bones.tail.rotation.y = Math.sin(t * (moving > 0.05 ? 10 : 3)) * 0.4
    bones.tail.rotation.x = Math.sin(t * 2.2) * 0.08

    if (root.current) {
      root.current.position.y =
        moving > 0.05 ? Math.abs(Math.sin(ph)) * 0.07 * moving : Math.sin(t * 2) * 0.01
    }
  })

  return (
    <group ref={root}>
      <primitive object={rig.mesh}>
        <Outlines thickness={0.022} color={OUTLINE_COLOR} />
      </primitive>
    </group>
  )
}
