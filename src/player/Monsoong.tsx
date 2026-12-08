import { Outlines } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import { CatmullRomCurve3, Group, Vector3 } from 'three'
import { ToonMaterial } from '../world/toon'
import { OUTLINE_COLOR } from '../world/toonStyle'

const FUR = '#8a5a3b'
const FACE = '#f2d2b0'
const BLUSH = '#ff9a9a'
const HAT = '#e0393e'
const WHITE = '#fbf7f2'
const SCARF = '#2f8f5b'

export type MotionState = {
  /** 0 = 서 있음, 1 = 걷기, 1 이상 = 달리기 */
  speed: number
}

type Props = { motion: RefObject<MotionState> }

/**
 * 몽숭이 🐵 — 기본 도형으로 만든 임시 모델.
 * 로컬 +Z 방향이 얼굴(앞)이고, 카메라에서는 주로 등과 꼬리가 보여요.
 */
export function Monsoong({ motion }: Props) {
  const body = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const tail = useRef<Group>(null)
  const phase = useRef(0)

  const tailCurve = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(0, 0, 0),
        new Vector3(0, 0.05, -0.3),
        new Vector3(0, 0.35, -0.5),
        new Vector3(0, 0.65, -0.38),
        new Vector3(0, 0.62, -0.18),
      ]),
    [],
  )

  useFrame((state, dt) => {
    const speed = motion.current?.speed ?? 0
    const t = state.clock.elapsedTime
    phase.current += dt * (6 + speed * 6) * Math.min(speed, 1)

    const swing = Math.sin(phase.current) * 0.7 * Math.min(speed, 1)
    if (armL.current) armL.current.rotation.x = swing
    if (armR.current) armR.current.rotation.x = -swing
    if (legL.current) legL.current.rotation.x = -swing
    if (legR.current) legR.current.rotation.x = swing

    if (body.current) {
      // 걸을 땐 통통 튀고, 서 있을 땐 숨쉬듯 살짝
      const bob = speed > 0.05 ? Math.abs(Math.sin(phase.current)) * 0.08 : Math.sin(t * 2) * 0.015
      body.current.position.y = bob
    }
    if (tail.current) {
      tail.current.rotation.z = Math.sin(t * (speed > 0.05 ? 9 : 3)) * 0.35
    }
  })

  return (
    <group ref={body}>
      {/* 몸통 */}
      <mesh castShadow position={[0, 0.62, 0]} scale={[1, 1.05, 0.9]}>
        <capsuleGeometry args={[0.32, 0.28, 8, 16]} />
        <ToonMaterial color={FUR} />
        <Outlines thickness={0.025} color={OUTLINE_COLOR} />
      </mesh>
      {/* 배 */}
      <mesh position={[0, 0.58, 0.2]} scale={[0.8, 0.95, 0.5]}>
        <sphereGeometry args={[0.28, 24, 16]} />
        <ToonMaterial color={FACE} />
      </mesh>

      {/* 목도리 */}
      <mesh castShadow position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.27, 0.08, 12, 24]} />
        <ToonMaterial color={SCARF} />
        <Outlines thickness={0.02} color={OUTLINE_COLOR} />
      </mesh>
      <mesh castShadow position={[0.14, 0.8, -0.28]} rotation={[0.25, 0, -0.15]}>
        <boxGeometry args={[0.13, 0.32, 0.06]} />
        <ToonMaterial color={SCARF} />
      </mesh>

      {/* 머리 */}
      <group position={[0, 1.38, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.46, 32, 24]} />
          <ToonMaterial color={FUR} />
          <Outlines thickness={0.025} color={OUTLINE_COLOR} />
        </mesh>
        {/* 얼굴 (하트 모양 느낌으로 두 개 겹치기) */}
        <mesh position={[-0.12, 0.06, 0.3]} scale={[1, 1.1, 0.6]}>
          <sphereGeometry args={[0.2, 24, 16]} />
          <ToonMaterial color={FACE} />
        </mesh>
        <mesh position={[0.12, 0.06, 0.3]} scale={[1, 1.1, 0.6]}>
          <sphereGeometry args={[0.2, 24, 16]} />
          <ToonMaterial color={FACE} />
        </mesh>
        <mesh position={[0, -0.12, 0.32]} scale={[1.3, 0.85, 0.75]}>
          <sphereGeometry args={[0.2, 24, 16]} />
          <ToonMaterial color={FACE} />
        </mesh>
        {/* 눈 */}
        <mesh position={[-0.12, 0.08, 0.43]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshBasicMaterial color="#1e1410" />
        </mesh>
        <mesh position={[0.12, 0.08, 0.43]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshBasicMaterial color="#1e1410" />
        </mesh>
        {/* 볼터치 */}
        <mesh position={[-0.22, -0.06, 0.37]} scale={[1, 0.6, 0.3]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color={BLUSH} />
        </mesh>
        <mesh position={[0.22, -0.06, 0.37]} scale={[1, 0.6, 0.3]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color={BLUSH} />
        </mesh>
        {/* 코 */}
        <mesh position={[0, -0.06, 0.46]} scale={[1.4, 0.8, 0.6]}>
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshBasicMaterial color="#6b3f2a" />
        </mesh>

        {/* 귀 */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.46, 0.02, 0]}>
            <mesh castShadow scale={[0.55, 1, 1]}>
              <sphereGeometry args={[0.17, 20, 16]} />
              <ToonMaterial color={FUR} />
              <Outlines thickness={0.02} color={OUTLINE_COLOR} />
            </mesh>
            <mesh position={[side * 0.04, 0, 0.03]} scale={[0.4, 0.75, 0.75]}>
              <sphereGeometry args={[0.15, 16, 12]} />
              <ToonMaterial color={FACE} />
            </mesh>
          </group>
        ))}

        {/* 산타 모자 */}
        <group position={[0, 0.3, -0.04]} rotation={[-0.25, 0, 0.18]}>
          <mesh castShadow position={[0, 0.25, 0]}>
            <coneGeometry args={[0.34, 0.55, 24]} />
            <ToonMaterial color={HAT} />
            <Outlines thickness={0.02} color={OUTLINE_COLOR} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.33, 0.07, 12, 28]} />
            <ToonMaterial color={WHITE} />
          </mesh>
          <mesh castShadow position={[0.06, 0.55, -0.04]}>
            <sphereGeometry args={[0.085, 16, 12]} />
            <ToonMaterial color={WHITE} />
          </mesh>
        </group>
      </group>

      {/* 팔 (어깨 기준으로 회전) */}
      {[
        { ref: armL, x: -0.36 },
        { ref: armR, x: 0.36 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.88, 0]}>
          <mesh castShadow position={[0, -0.22, 0]} rotation={[0, 0, x > 0 ? 0.2 : -0.2]}>
            <capsuleGeometry args={[0.08, 0.3, 6, 12]} />
            <ToonMaterial color={FUR} />
            <Outlines thickness={0.02} color={OUTLINE_COLOR} />
          </mesh>
        </group>
      ))}

      {/* 다리 */}
      {[
        { ref: legL, x: -0.16 },
        { ref: legR, x: 0.16 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.32, 0]}>
          <mesh castShadow position={[0, -0.15, 0]}>
            <capsuleGeometry args={[0.1, 0.16, 6, 12]} />
            <ToonMaterial color={FUR} />
            <Outlines thickness={0.02} color={OUTLINE_COLOR} />
          </mesh>
          <mesh castShadow position={[0, -0.27, 0.06]} scale={[1, 0.6, 1.4]}>
            <sphereGeometry args={[0.1, 12, 10]} />
            <ToonMaterial color={FACE} />
          </mesh>
        </group>
      ))}

      {/* 꼬리 — 뒷모습 포인트 */}
      <group ref={tail} position={[0, 0.45, -0.26]}>
        <mesh castShadow>
          <tubeGeometry args={[tailCurve, 24, 0.05, 8, false]} />
          <ToonMaterial color={FUR} />
          <Outlines thickness={0.015} color={OUTLINE_COLOR} />
        </mesh>
      </group>
    </group>
  )
}
