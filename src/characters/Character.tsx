import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Group, Skeleton, SkinnedMesh } from 'three'
import { useGeometry } from '../workers/geomClient'
import { createBones, getCharacterMaterial, makeEyes, type CharacterSpec } from './chibi'

export type MotionState = {
  /** 0 = 서 있음, 1 = 걷기, 1 이상 = 달리기 */
  speed: number
}

type Props = {
  spec: CharacterSpec
  motion: RefObject<MotionState>
  /** 같은 캐릭터 여러 명이 똑같이 움직이지 않게 시간 차이 */
  timeOffset?: number
}

/**
 * 2등신 봉제 인형 캐릭터 — 이음새 없는 메쉬 하나 + 뼈대(스키닝).
 * 관절 근처 정점은 여러 뼈를 섞어서 따라가서, 움직여도 말랑하게 휘어요.
 * 귀·꼬리 뼈가 있는 캐릭터만 귀 팔랑, 꼬리 살랑이 들어가요.
 */
export function Character({ spec, motion, timeOffset = 0 }: Props) {
  const root = useRef<Group>(null)
  const phase = useRef(0)

  // 메쉬는 일꾼이 뒤에서 빚어요 — 다 될 때까지는 안 보여요
  const geometry = useGeometry('char', [spec.id])
  const rig = useMemo(() => {
    if (!geometry) return null
    const mesh = new SkinnedMesh(geometry, getCharacterMaterial(spec))
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    const { bones, list } = createBones(spec)
    mesh.add(bones.root)
    mesh.updateMatrixWorld(true)
    mesh.bind(new Skeleton(list))
    bones.head.add(makeEyes(spec))
    return { mesh, bones, restBodyY: bones.body.position.y }
  }, [spec, geometry])
  const bonesRef = useRef(rig?.bones ?? null)
  useEffect(() => {
    bonesRef.current = rig?.bones ?? null
  }, [rig])

  useFrame((state, dt) => {
    const b = bonesRef.current
    if (!b || !rig) return
    const speed = motion.current?.speed ?? 0
    const moving = Math.min(speed, 1)
    const idle = 1 - moving
    const t = state.clock.elapsedTime + timeOffset
    phase.current += dt * (9 + speed * 5) * moving
    const ph = phase.current
    const swing = Math.sin(ph) * moving

    // 짧은 다리라 종종걸음
    b.legL.rotation.x = -swing * 0.65
    b.legR.rotation.x = swing * 0.65
    b.armL.rotation.x = swing * 0.6
    b.armR.rotation.x = -swing * 0.6
    b.armL.rotation.z = -0.05 - idle * Math.sin(t * 2) * 0.04
    b.armR.rotation.z = 0.05 + idle * Math.sin(t * 2) * 0.04

    // 몸 좌우로 뒤뚱뒤뚱
    b.body.rotation.z = Math.sin(ph) * 0.09 * moving
    b.body.rotation.y = Math.sin(ph) * 0.06 * moving
    b.body.position.y = rig.restBodyY - Math.abs(Math.cos(ph)) * 0.02 * moving

    // 큰 머리는 살짝 늦게 따라 흔들리고, 서 있을 땐 갸웃갸웃
    b.head.rotation.z = -Math.sin(ph - 0.6) * 0.07 * moving + idle * Math.sin(t * 0.9) * 0.05
    b.head.rotation.x = idle * Math.sin(t * 1.3) * 0.025 + moving * 0.05

    if (b.earL && b.earR) {
      const flap = Math.sin(ph * 2 - 1) * 0.12 * moving + idle * Math.sin(t * 1.7) * 0.03
      b.earL.rotation.z = flap
      b.earR.rotation.z = -flap
    }
    if (b.tail) {
      b.tail.rotation.y = Math.sin(t * (moving > 0.05 ? 9 : 2.5)) * 0.3
      b.tail.rotation.z = Math.sin(t * 1.9) * 0.08
    }

    if (root.current) {
      root.current.position.y = moving > 0.05 ? Math.abs(Math.sin(ph)) * 0.06 * moving : Math.sin(t * 2) * 0.008
    }
  })

  return (
    <group ref={root}>
      {rig && <primitive object={rig.mesh} />}
    </group>
  )
}
