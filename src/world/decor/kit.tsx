import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  Mesh,
  Object3D,
  Vector3,
  type BufferGeometry,
} from 'three'
import { getCharacterGeometry, getCharacterMaterial, makeEyes, type CharacterSpec } from '../../characters/chibi'
import { sdEllipsoid, sdSphere, smin, smoothstep, type V3 } from '../../sdf/sdf'
import { getFelt } from '../felt'
import { buildGeometry, lazy, roundedBox } from '../geometry'
import { Felt, SoftBox } from '../soft'
import { glowMaterial } from '../timeOfDay'

/**
 * 소품 부품 상자 🧺 — 맵을 채우는 말랑한 펠트 소품들.
 * 위치(position)는 모두 바닥 기준이에요.
 */

type P3 = [number, number, number]

/** 단순 펠트 공 */
export function Ball({ position, r, color, scale }: { position: P3; r: number; color: string; scale?: P3 }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <sphereGeometry args={[r, 24, 16]} />
      <Felt color={color} />
    </mesh>
  )
}

/** 단순 펠트 원기둥 (바닥 기준) */
export function Cyl({ position, r, h, color, rTop }: { position: P3; r: number; h: number; color: string; rTop?: number }) {
  return (
    <mesh position={[position[0], position[1] + h / 2, position[2]]} castShadow receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, 24]} />
      <Felt color={color} />
    </mesh>
  )
}

/** 충돌 있는 몸체 + 자유 장식 */
export function Fixed({
  position,
  box,
  cyl,
  children,
}: {
  position: P3
  box?: [number, number, number]
  cyl?: [number, number]
  children: ReactNode
}) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      {box && <CuboidCollider args={[box[0] / 2, box[1] / 2, box[2] / 2]} position={[0, box[1] / 2, 0]} />}
      {cyl && <CylinderCollider args={[cyl[1] / 2, cyl[0]]} position={[0, cyl[1] / 2, 0]} />}
      {children}
    </RigidBody>
  )
}

/** 벽에 붙은 창문 — 낮엔 하늘빛, 밤엔 따뜻하게 빛나요. facing: 창이 바라보는 방향(라디안) */
export function Window({ position, w = 1.5, h = 1.2, facing = 0 }: { position: P3; w?: number; h?: number; facing?: number }) {
  return (
    <group position={position} rotation-y={facing}>
      <SoftBox size={[w + 0.24, h + 0.24, 0.14]} color="#f6efe4" radius={0.07} />
      <mesh position={[0, 0, 0.075]} material={glowMaterial('#bcd9ef', 0.35, 1.6)}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <SoftBox size={[0.08, h, 0.1]} position={[0, 0, 0.1]} color="#f6efe4" radius={0.03} />
      <SoftBox size={[w, 0.08, 0.1]} position={[0, 0, 0.1]} color="#f6efe4" radius={0.03} />
      {/* 창틀 위 눈 & 커튼 */}
      <SoftBox size={[0.28, h + 0.3, 0.1]} position={[-w / 2 - 0.12, -0.02, 0.14]} color="#e8a3a0" radius={0.05} />
      <SoftBox size={[0.28, h + 0.3, 0.1]} position={[w / 2 + 0.12, -0.02, 0.14]} color="#e8a3a0" radius={0.05} />
    </group>
  )
}

/** 액자 */
export function Frame({ position, w = 0.7, h = 0.55, art = '#9cc7b5', facing = 0 }: { position: P3; w?: number; h?: number; art?: string; facing?: number }) {
  return (
    <group position={position} rotation-y={facing}>
      <SoftBox size={[w, h, 0.07]} color="#c9905f" radius={0.03} />
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[w - 0.16, h - 0.16]} />
        <Felt color={art} />
      </mesh>
      <Ball position={[-(w - 0.16) * 0.18, -(h - 0.16) * 0.1, 0.05]} r={(h - 0.16) * 0.22} color="#fbf1e3" scale={[1, 1, 0.25]} />
      <Ball position={[(w - 0.16) * 0.2, (h - 0.16) * 0.12, 0.05]} r={(h - 0.16) * 0.16} color="#f3c96b" scale={[1, 1, 0.25]} />
    </group>
  )
}

// ── SDF로 만든 몽글몽글 소품 ──
const LEAF = new Color('#6aa57a')
const LEAF_DARK = new Color('#4f8a63')
const SNOW = new Color('#fbfbf8')

/** 덤불 (눈이 소복이) */
const bushGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let s = sdSphere(x, y, z, [0, 0.45, 0], 0.5)
      s = smin(s, sdSphere(x, y, z, [0.45, 0.35, 0.1], 0.38), 0.15)
      s = smin(s, sdSphere(x, y, z, [-0.42, 0.33, -0.05], 0.36), 0.15)
      s = smin(s, sdSphere(x, y, z, [0.1, 0.3, 0.38], 0.32), 0.15)
      return Math.max(s, -y)
    },
    { min: [-0.9, -0.05, -0.6], max: [0.95, 1.0, 0.8] },
    0.04,
    (_x, y, _z, _nx, ny, _nz, out) => out.copy(LEAF_DARK).lerp(LEAF, smoothstep(0.1, 0.6, y)).lerp(SNOW, smoothstep(0.55, 0.8, ny) * 0.95),
  ),
)

/** 화분 식물 (둥근 잎 덩어리) */
const plantGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let s = sdEllipsoid(x, y, z, [0, 0.95, 0], [0.32, 0.42, 0.32])
      s = smin(s, sdEllipsoid(x, y, z, [0.22, 0.75, 0.05], [0.22, 0.26, 0.22]), 0.1)
      s = smin(s, sdEllipsoid(x, y, z, [-0.2, 0.7, -0.03], [0.2, 0.24, 0.2]), 0.1)
      return s
    },
    { min: [-0.5, 0.4, -0.45], max: [0.5, 1.45, 0.45] },
    0.03,
    (_x, y, _z, _nx, _ny, _nz, out) => out.copy(LEAF_DARK).lerp(LEAF, smoothstep(0.6, 1.2, y)),
  ),
)

/** 눈더미 */
const moundGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let s = sdEllipsoid(x, y, z, [0, 0, 0], [0.9, 0.38, 0.7])
      s = smin(s, sdEllipsoid(x, y, z, [0.55, 0, 0.25], [0.55, 0.26, 0.5]), 0.2)
      s = smin(s, sdEllipsoid(x, y, z, [-0.5, 0, -0.2], [0.5, 0.22, 0.45]), 0.2)
      return Math.max(s, -y)
    },
    { min: [-1.1, -0.05, -0.8], max: [1.2, 0.45, 0.9] },
    0.05,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.copy(SNOW),
  ),
)

export function Bush({ position, scale = 1, rotation = 0 }: { position: P3; scale?: number; rotation?: number }) {
  return (
    <Fixed position={position} cyl={[0.7 * scale, 0.9 * scale]}>
      <mesh geometry={bushGeometry()} scale={scale} rotation-y={rotation} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
    </Fixed>
  )
}

export function SnowMound({ position, scale = 1, rotation = 0 }: { position: P3; scale?: number; rotation?: number }) {
  return (
    <mesh geometry={moundGeometry()} position={position} scale={scale} rotation-y={rotation} receiveShadow castShadow>
      <Felt color="#ffffff" vertexColors />
    </mesh>
  )
}

export function Plant({ position, pot = '#d38a5f' }: { position: P3; pot?: string }) {
  return (
    <Fixed position={position} cyl={[0.35, 1.3]}>
      <Cyl position={[0, 0, 0]} r={0.28} rTop={0.34} h={0.55} color={pot} />
      <mesh geometry={plantGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
    </Fixed>
  )
}

/** 스탠드 조명 */
export function FloorLamp({ position, shade = '#f6d7a7' }: { position: P3; shade?: string }) {
  return (
    <Fixed position={position} cyl={[0.25, 1.8]}>
      <Cyl position={[0, 0, 0]} r={0.28} h={0.08} color="#8c5c3c" />
      <Cyl position={[0, 0.05, 0]} r={0.045} h={1.45} color="#8c5c3c" />
      <mesh position={[0, 1.62, 0]} material={glowMaterial('#ffe3b0', 0.2, 1.4)}>
        <sphereGeometry args={[0.12, 16, 12]} />
      </mesh>
      <Cyl position={[0, 1.45, 0]} r={0.42} rTop={0.26} h={0.42} color={shade} />
    </Fixed>
  )
}

/** 리본 묶은 선물 상자 */
export function Gift({ position, size = 0.5, color = '#d65a4f', ribbon = '#f5d06b', rotation = 0 }: { position: P3; size?: number; color?: string; ribbon?: string; rotation?: number }) {
  const s = size
  return (
    <group position={position} rotation-y={rotation}>
      <SoftBox size={[s, s * 0.8, s]} position={[0, s * 0.4, 0]} color={color} radius={s * 0.12} />
      <SoftBox size={[s * 0.18, s * 0.82, s + 0.02]} position={[0, s * 0.4, 0]} color={ribbon} radius={0.02} />
      <SoftBox size={[s + 0.02, s * 0.82, s * 0.18]} position={[0, s * 0.4, 0]} color={ribbon} radius={0.02} />
      <Ball position={[-s * 0.12, s * 0.85, 0]} r={s * 0.14} color={ribbon} scale={[1, 0.7, 0.6]} />
      <Ball position={[s * 0.12, s * 0.85, 0]} r={s * 0.14} color={ribbon} scale={[1, 0.7, 0.6]} />
    </group>
  )
}

/** 축 늘어진 전구 가랜드 — 밤에 반짝 */
const GARLAND_COLORS = ['#ff7b6b', '#ffd36b', '#7fd0a0', '#7fb6ff', '#ffa3d1']
export function Garland({ from, to, sag = 0.3, bulbs = 12 }: { from: P3; to: P3; sag?: number; bulbs?: number }) {
  const { curve, points } = useMemo(() => {
    const a = new Vector3(...from)
    const b = new Vector3(...to)
    const mid = a.clone().lerp(b, 0.5)
    mid.y -= sag
    const c = new CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).setY(a.y - sag * 0.75), mid, b.clone().lerp(mid, 0.5).setY(b.y - sag * 0.75), b])
    return { curve: c, points: c.getSpacedPoints(bulbs + 1).slice(1, -1) }
  }, [from, to, sag, bulbs])
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 40, 0.018, 6, false]} />
        <Felt color="#3f6b4c" />
      </mesh>
      {points.map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 0.07, p.z]} material={glowMaterial(GARLAND_COLORS[i % GARLAND_COLORS.length], 0.45, 2.2)}>
          <sphereGeometry args={[0.06, 12, 10]} />
        </mesh>
      ))}
    </group>
  )
}

/** 같은 모양을 여러 개 (책, 울타리 기둥, 딸기…) — 한 번에 그려서 가벼워요 */
export function Instances({
  geometry,
  color,
  items,
}: {
  geometry: BufferGeometry
  color: string
  items: { p: P3; s?: P3; r?: P3 }[]
}) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new Object3D()
    items.forEach((it, i) => {
      o.position.set(...it.p)
      o.scale.set(...(it.s ?? [1, 1, 1]))
      o.rotation.set(...(it.r ?? [0, 0, 0]))
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])
  return <instancedMesh ref={ref} args={[geometry, getFelt(color), items.length]} castShadow receiveShadow />
}

/** 책 한 줄 (색이 섞인 책등) */
const BOOK_COLORS = ['#d65a4f', '#5d9a6c', '#e8b75a', '#6f95c9', '#c98bb0', '#a8724c']
export function Books({ origin, count, axis = 'x', facing = 0 }: { origin: P3; count: number; axis?: 'x' | 'z'; facing?: number }) {
  const groups = useMemo(() => {
    const byColor = new Map<string, { p: P3; s?: P3; r?: P3 }[]>()
    let offset = 0
    for (let i = 0; i < count; i++) {
      const c = BOOK_COLORS[(i * 7) % BOOK_COLORS.length]
      const h = 0.34 + ((i * 37) % 10) * 0.012
      const t = 0.07 + ((i * 13) % 4) * 0.012
      const p: P3 =
        axis === 'x' ? [origin[0] + offset, origin[1] + h / 2, origin[2]] : [origin[0], origin[1] + h / 2, origin[2] + offset]
      offset += t + 0.012
      if (!byColor.has(c)) byColor.set(c, [])
      // z 방향으로 꽂을 땐 90° 돌려서 책등이 +x(방 안)를 보게
      byColor.get(c)!.push({ p, s: [t / 0.1, h / 0.4, 1], r: [0, facing + (axis === 'z' ? Math.PI / 2 : 0), 0] })
    }
    return [...byColor.entries()]
  }, [origin, count, axis, facing])
  const geo = roundedBox(0.1, 0.4, 0.26, 0.02)
  return (
    <>
      {groups.map(([c, items]) => (
        <Instances key={c} geometry={geo} color={c} items={items} />
      ))}
    </>
  )
}

/** 캐릭터 모양 봉제 인형 (움직이지 않는 소품) */
export function PlushToy({ spec, position, scale = 0.3, rotation = 0 }: { spec: CharacterSpec; position: P3; scale?: number; rotation?: number }) {
  const obj = useMemo(() => {
    const mesh = new Mesh(getCharacterGeometry(spec), getCharacterMaterial(spec))
    mesh.castShadow = true
    const eyes = makeEyes(spec)
    const head = spec.bones.find((b) => b.name === 'head')!.joint
    eyes.position.set(...(head as V3))
    mesh.add(eyes)
    return mesh
  }, [spec])
  return <primitive object={obj} position={position} scale={scale} rotation-y={rotation} />
}
