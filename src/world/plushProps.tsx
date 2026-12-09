import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { polygonize, sdRoundCone, sdSphere, smin, smoothstep, type Bounds, type SdfFn } from '../sdf/sdf'
import { Felt, SoftBox } from './soft'

/**
 * 맵 소품도 몽숭이처럼 SDF로 녹여 붙여서 만든 말랑한 모양이에요.
 * 지오메트리는 종류별로 한 번만 만들고 공유해요.
 */

type Painter = (x: number, y: number, z: number, nx: number, ny: number, nz: number, out: Color) => void

function buildGeometry(sdf: SdfFn, bounds: Bounds, cell: number, paint: Painter) {
  const { positions, normals, indices } = polygonize(sdf, bounds, cell)
  const colors = new Float32Array(positions.length)
  const c = new Color()
  for (let i = 0; i < positions.length; i += 3) {
    paint(positions[i], positions[i + 1], positions[i + 2], normals[i], normals[i + 1], normals[i + 2], c)
    colors[i] = c.r
    colors[i + 1] = c.g
    colors[i + 2] = c.b
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}

function lazy<T>(make: () => T) {
  let value: T | undefined
  return () => (value ??= make())
}

// ── 소나무 (층층이 녹아 붙은 몽글몽글한 원뿔) ──
const TIERS = [
  { a: 0.95, b: 1.9, ra: 0.78, rb: 0.14 },
  { a: 1.55, b: 2.5, ra: 0.6, rb: 0.1 },
  { a: 2.1, b: 3.0, ra: 0.42, rb: 0.07 },
]
function pineSdf(x: number, y: number, z: number) {
  let s = sdRoundCone(x, y, z, [0, 0, 0], [0, 0.9, 0], 0.18, 0.14)
  for (const t of TIERS) s = smin(s, sdRoundCone(x, y, z, [0, t.a, 0], [0, t.b, 0], t.ra, t.rb), 0.14)
  return s
}
const PINE_BOUNDS: Bounds = { min: [-0.95, -0.05, -0.95], max: [0.95, 3.15, 0.95] }

const GREEN = new Color('#4f9a6e')
const SNOW = new Color('#fbfbf8')
const BARK = new Color('#8a5a3b')

const snowPineGeometry = lazy(() =>
  buildGeometry(pineSdf, PINE_BOUNDS, 0.045, (x, y, z, _nx, ny, _nz, out) => {
    if (y < 0.55 && Math.hypot(x, z) < 0.3) return out.copy(BARK)
    out.copy(GREEN).lerp(SNOW, smoothstep(0.45, 0.7, ny))
  }),
)
const plainPineGeometry = lazy(() =>
  buildGeometry(pineSdf, PINE_BOUNDS, 0.04, (x, y, z, _nx, _ny, _nz, out) => {
    if (y < 0.55 && Math.hypot(x, z) < 0.3) return out.copy(BARK)
    out.copy(GREEN)
  }),
)

// ── 눈사람 (두 덩이가 녹아 붙은) ──
function snowmanSdf(x: number, y: number, z: number) {
  return smin(sdSphere(x, y, z, [0, 0.55, 0], 0.6), sdSphere(x, y, z, [0, 1.32, 0], 0.42), 0.16)
}
const snowmanGeometry = lazy(() =>
  buildGeometry(
    snowmanSdf,
    { min: [-0.65, -0.05, -0.65], max: [0.65, 1.8, 0.65] },
    0.035,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.copy(SNOW),
  ),
)

/** 마당에 서 있는 눈 쌓인 소나무 */
export function Pine({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.5, 0.6]} position={[0, 1.5, 0]} />
      <mesh geometry={snowPineGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
    </RigidBody>
  )
}

/** 거실 트리 (아직 장식 없음 — 꾸미기 단계에서 채워져요) */
export function LivingTree({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.8, 0.9]} position={[0, 1.8, 0]} />
      <SoftBox size={[1, 0.62, 1]} position={[0, 0.31, 0]} color="#c8664a" />
      <mesh geometry={plainPineGeometry()} position={[0, 0.45, 0]} scale={0.95} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
    </RigidBody>
  )
}

export function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[0.9, 0.65]} position={[0, 0.9, 0]} />
      <mesh geometry={snowmanGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 1.4, 0.38]}>
          <sphereGeometry args={[0.045, 16, 12]} />
          <meshStandardMaterial color="#2a1d18" roughness={0.3} />
        </mesh>
      ))}
    </RigidBody>
  )
}
