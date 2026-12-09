import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'
import { Pine } from '../plushProps'
import { Felt, SoftBox } from '../soft'
import { glowMaterial } from '../timeOfDay'
import { roundedBox } from '../geometry'
import { Ball, Bush, Cyl, Fixed, Garland, Gift, Instances, SnowMound } from './kit'
import { StreetLamp } from '../Outdoor'

/**
 * 바깥 소품 🌲 — 마당 울타리, 덤불, 길가, 이웃집.
 * 집(x: -9~9, z: -6~6) 북쪽이 마당(z: -6~-13), 길(z: -14~-18), 마트(z: -20~-28).
 */
export function OutdoorDecor() {
  return (
    <group>
      <YardFence />

      {/* 집 앞 덤불 & 마당 */}
      <Bush position={[-7.6, 0, -6.9]} scale={0.95} />
      <Bush position={[-3.7, 0, -6.85]} scale={0.8} rotation={1.2} />
      <Bush position={[3.7, 0, -6.9]} scale={0.85} rotation={2.1} />
      <Bush position={[7.5, 0, -6.9]} scale={1} rotation={0.6} />
      <Bush position={[8.3, 0, -12.4]} scale={0.8} rotation={2.6} />
      <Bush position={[-8.3, 0, -12.4]} scale={0.9} rotation={0.3} />

      {/* 눈사람 친구들: 썰매, 눈뭉치 */}
      <Sled position={[-3.4, 0, -10.8]} rotation={0.5} />
      <Ball position={[-6.3, 0.2, -11.2]} r={0.22} color="#fbfbf8" />
      <Ball position={[-6.7, 0.16, -10.9]} r={0.17} color="#fbfbf8" />
      <Ball position={[-6.45, 0.48, -11.05]} r={0.14} color="#fbfbf8" />
      <Mailbox position={[2.1, 0, -12.6]} />
      <Gift position={[4.6, 0, -9.4]} size={0.55} color="#7fb6ff" ribbon="#fbf1e3" rotation={0.5} />

      {/* 길가 */}
      <Bench position={[-12.2, 0, -13.1]} />
      <Garland from={[-8, 3.25, -13.6]} to={[8, 3.25, -13.6]} sag={0.9} bulbs={22} />
      <StreetLamp position={[-7.4, 0, -19.3]} />
      <StreetLamp position={[7.4, 0, -19.3]} />
      <Garland from={[-7.4, 3.25, -19.3]} to={[7.4, 3.25, -19.3]} sag={0.6} bulbs={18} />

      {[
        [-11.5, -6.3, 1.2, 0.3],
        [-13.6, -12.2, 0.9, 1.4],
        [13.6, -11.8, 1.1, 2.2],
        [11.6, -6.4, 0.8, 0.8],
        [9.6, -19.6, 0.8, 0.2],
        [-9.4, -19.7, 0.9, 2.8],
        [-14.6, -20.6, 1.1, 1.1],
        [14.4, -29.5, 1.2, 0.4],
        [-7.6, -30.0, 1.0, 1.9],
        [7.9, -30.2, 0.9, 2.7],
        [-14.2, 6.5, 1.0, 0.6],
        [14.0, 7.0, 0.9, 1.6],
      ].map(([x, z, s, r]) => (
        <SnowMound key={`${x},${z}`} position={[x, 0, z]} scale={s} rotation={r} />
      ))}

      {/* 빈 들판 채우는 소나무 */}
      {[
        [-14.6, -9.4],
        [14.7, -5.8],
        [-15.2, 1.2],
        [15.1, 1.6],
        [-15.6, -22],
        [15.5, -21.5],
      ].map(([x, z]) => (
        <Pine key={`${x},${z}`} position={[x, 0, z]} />
      ))}

      {/* 이웃집들 (밤이면 창문에 불이 켜져요) */}
      <Cottage position={[-11.8, 0, -24.8]} wall="#f6d7c8" roof="#c8665a" door="#8c5c3c" />
      <Cottage position={[11.8, 0, -24.8]} wall="#d9e8d4" roof="#5d8f6e" door="#c98a52" chimney />
      <Cottage position={[-5.5, 0, -38]} wall="#e9ddf2" roof="#8a78b8" door="#a8724c" chimney />
      <Cottage position={[6, 0, -39]} wall="#fbe6b8" roof="#c98a52" door="#8c5c3c" />
    </group>
  )
}

/** 마당 나무 울타리 (현관 앞 길은 열려 있어요) */
function YardFence() {
  const posts = useMemo(() => {
    const p: { p: [number, number, number] }[] = []
    for (let x = -9.3; x <= -1.4; x += 0.8) p.push({ p: [x, 0.5, -13.3] })
    for (let x = 1.4; x <= 9.35; x += 0.8) p.push({ p: [x, 0.5, -13.3] })
    for (let z = -6.6; z >= -12.6; z -= 0.8) {
      p.push({ p: [-9.3, 0.5, z] })
      p.push({ p: [9.3, 0.5, z] })
    }
    return p
  }, [])
  const caps = useMemo(() => posts.map((it) => ({ p: [it.p[0], 1.02, it.p[2]] as [number, number, number] })), [posts])
  const post = roundedBox(0.2, 1, 0.2, 0.08)
  const cap = roundedBox(0.24, 0.08, 0.24, 0.04)
  return (
    <group>
      <Instances geometry={post} color="#f3e3cc" items={posts} />
      <Instances geometry={cap} color="#fbfbf8" items={caps} />
      {/* 가로대 */}
      {[0.35, 0.72].map((y) => (
        <group key={y}>
          <SoftBox size={[7.9, 0.09, 0.08]} position={[-5.35, y, -13.3]} color="#ecd6b8" radius={0.03} />
          <SoftBox size={[7.9, 0.09, 0.08]} position={[5.35, y, -13.3]} color="#ecd6b8" radius={0.03} />
          <SoftBox size={[0.08, 0.09, 6.8]} position={[-9.3, y, -9.85]} color="#ecd6b8" radius={0.03} />
          <SoftBox size={[0.08, 0.09, 6.8]} position={[9.3, y, -9.85]} color="#ecd6b8" radius={0.03} />
        </group>
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[3.95, 0.6, 0.12]} position={[-5.35, 0.6, -13.3]} />
        <CuboidCollider args={[3.95, 0.6, 0.12]} position={[5.35, 0.6, -13.3]} />
        <CuboidCollider args={[0.12, 0.6, 3.5]} position={[-9.3, 0.6, -9.85]} />
        <CuboidCollider args={[0.12, 0.6, 3.5]} position={[9.3, 0.6, -9.85]} />
      </RigidBody>
    </group>
  )
}

function Sled({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <SoftBox size={[0.7, 0.1, 1.3]} position={[0, 0.28, 0]} color="#d65a4f" radius={0.05} />
      {[-0.3, 0.3].map((x) => (
        <group key={x}>
          <SoftBox size={[0.06, 0.06, 1.4]} position={[x, 0.05, 0.02]} color="#c9955f" radius={0.03} />
          <SoftBox size={[0.06, 0.24, 0.06]} position={[x, 0.15, -0.4]} color="#c9955f" radius={0.03} />
          <SoftBox size={[0.06, 0.24, 0.06]} position={[x, 0.15, 0.4]} color="#c9955f" radius={0.03} />
        </group>
      ))}
      <mesh position={[0, 0.12, 0.72]} rotation-y={Math.PI / 2}>
        <torusGeometry args={[0.1, 0.03, 8, 16, Math.PI]} />
        <Felt color="#c9955f" />
      </mesh>
    </group>
  )
}

function Mailbox({ position }: { position: [number, number, number] }) {
  return (
    <Fixed position={position} box={[0.4, 1.3, 0.4]}>
      <Cyl position={[0, 0, 0]} r={0.06} h={0.95} color="#8c5c3c" />
      <SoftBox size={[0.4, 0.38, 0.6]} position={[0, 1.12, 0]} color="#d65a4f" radius={0.17} />
      <SoftBox size={[0.04, 0.22, 0.05]} position={[0.22, 1.25, -0.12]} color="#f5d06b" radius={0.02} />
      <SoftBox size={[0.36, 0.06, 0.5]} position={[0, 1.33, 0]} color="#fbfbf8" radius={0.03} />
    </Fixed>
  )
}

function Bench({ position }: { position: [number, number, number] }) {
  return (
    <Fixed position={position} box={[1.8, 0.9, 0.7]}>
      <SoftBox size={[1.8, 0.1, 0.55]} position={[0, 0.45, 0]} color="#c98a52" radius={0.04} />
      <SoftBox size={[1.8, 0.4, 0.08]} position={[0, 0.78, 0.28]} color="#c98a52" radius={0.04} />
      {[-0.75, 0.75].map((x) => (
        <SoftBox key={x} size={[0.08, 0.45, 0.5]} position={[x, 0.22, 0]} color="#5b6b7d" radius={0.03} />
      ))}
      <SoftBox size={[1.7, 0.06, 0.48]} position={[0, 0.53, 0]} color="#fbfbf8" radius={0.03} />
    </Fixed>
  )
}

/** 이웃집 — 앞(+z)이 길을 봐요 */
function Cottage({
  position,
  wall,
  roof,
  door,
  chimney = false,
}: {
  position: [number, number, number]
  wall: string
  roof: string
  door: string
  chimney?: boolean
}) {
  const w = 5
  const h = 2.8
  const d = 4.6
  const pitch = 0.58
  const over = 0.35
  const half = w / 2 + over
  const plate = half / Math.cos(pitch)
  const rise = Math.tan(pitch) * half

  const gable = useMemo(() => {
    const s = new Shape()
    s.moveTo(-w / 2, 0)
    s.lineTo(w / 2, 0)
    s.lineTo(0, Math.tan(pitch) * (w / 2))
    s.closePath()
    const g = new ExtrudeGeometry(s, { depth: d - 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 })
    g.translate(0, 0, -(d - 0.2) / 2)
    return g
  }, [])

  const windowGlow = glowMaterial('#ffd89a', 0.12, 2.0)

  return (
    <Fixed position={position} box={[w, h + rise, d]}>
      <SoftBox size={[w, h, d]} position={[0, h / 2, 0]} color={wall} radius={0.18} />
      <mesh geometry={gable} position={[0, h - 0.05, 0]} castShadow receiveShadow>
        <Felt color={wall} />
      </mesh>
      {/* 지붕 두 장 + 눈 */}
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * half) / 2, h + rise / 2 + 0.05, 0]} rotation-z={-s * pitch}>
          <SoftBox size={[plate + 0.1, 0.28, d + 0.7]} color={roof} radius={0.12} />
          <SoftBox size={[plate - 0.1, 0.16, d + 0.55]} position={[0, 0.2, 0]} color="#fbfbf8" radius={0.08} />
        </group>
      ))}
      {chimney && (
        <group position={[1.2, h + rise * 0.55, -0.6]}>
          <SoftBox size={[0.6, 1.4, 0.6]} position={[0, 0.5, 0]} color="#c47a6a" radius={0.08} />
          <SoftBox size={[0.7, 0.18, 0.7]} position={[0, 1.25, 0]} color="#fbfbf8" radius={0.08} />
        </group>
      )}
      {/* 문 + 리스 */}
      <SoftBox size={[0.95, 1.65, 0.12]} position={[0, 0.83, d / 2 + 0.02]} color={door} radius={0.1} />
      <Ball position={[0.3, 0.85, d / 2 + 0.1]} r={0.05} color="#f5d06b" />
      <mesh position={[0, 1.95, d / 2 + 0.1]}>
        <torusGeometry args={[0.2, 0.07, 8, 20]} />
        <Felt color="#4f8a63" />
      </mesh>
      {/* 창문 */}
      {[-1.6, 1.6].map((x) => (
        <group key={x} position={[x, 1.55, d / 2 + 0.03]}>
          <SoftBox size={[1.05, 0.95, 0.1]} color="#f6efe4" radius={0.06} />
          <mesh position={[0, 0, 0.06]} material={windowGlow}>
            <planeGeometry args={[0.82, 0.72]} />
          </mesh>
          <SoftBox size={[0.06, 0.72, 0.06]} position={[0, 0, 0.08]} color="#f6efe4" radius={0.02} />
          <SoftBox size={[1.1, 0.12, 0.2]} position={[0, -0.52, 0.06]} color="#fbfbf8" radius={0.05} />
        </group>
      ))}
      <SoftBox size={[1.4, 0.04, 0.8]} position={[0, 0.02, d / 2 + 0.5]} color="#c0574d" radius={0.02} />
    </Fixed>
  )
}
