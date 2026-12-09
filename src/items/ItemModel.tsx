import { useMemo } from 'react'
import { Color } from 'three'
import type { ItemId } from '../game/items'
import { sdRoundCone, smoothstep } from '../sdf/sdf'
import { buildGeometry, lazy } from '../world/geometry'
import { Felt, SoftBox } from '../world/soft'
import { glowMaterial } from '../world/timeOfDay'
import { starGeometry } from './itemShapes'

/**
 * 🧺 상품 펠트 모델 — 진열대, 카드 아이콘, 몽숭이 머리 위, 케이크·트리에 같이 써요.
 * 모두 바닥이 y = 0, 폭은 0.5 안팎.
 */

export function ItemModel({ id }: { id: ItemId }) {
  switch (id) {
    case 'strawberry':
      return <Strawberry />
    case 'chocolate':
      return <Chocolate />
    case 'cream':
      return <Cream />
    case 'blueberry':
      return <Blueberry />
    case 'lights':
      return <Lights />
    case 'star':
      return <Star />
    case 'ornaments':
      return <Ornaments />
    case 'cocoa':
      return <Cocoa />
    case 'milk':
      return <Milk />
    case 'marshmallow':
      return <Marshmallow />
  }
}

function Ball({ p, r, color, s }: { p: [number, number, number]; r: number; color: string; s?: [number, number, number] }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <Felt color={color} />
    </mesh>
  )
}

function Cyl({ p, r, h, color, rTop, seg = 28 }: { p: [number, number, number]; r: number; h: number; color: string; rTop?: number; seg?: number }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} castShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
      <Felt color={color} />
    </mesh>
  )
}

// ── 🍓 딸기: 아래가 뾰족한 몽글한 덩어리 + 씨 + 꼭지
const RED = new Color('#e0505a')
const RED_DARK = new Color('#c63c48')
const SEED = new Color('#ffe9a6')
const strawberryGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdRoundCone(x, y, z, [0, 0.07, 0], [0, 0.22, 0], 0.06, 0.15),
    { min: [-0.2, -0.02, -0.2], max: [0.2, 0.4, 0.2] },
    0.012,
    (x, y, z, _nx, _ny, _nz, out) => {
      out.copy(RED_DARK).lerp(RED, smoothstep(0.05, 0.3, y))
      // 씨: 표면에 점점이
      const a = Math.atan2(z, x) * 6
      const seed = Math.sin(a) * Math.sin(y * 70)
      if (seed > 0.86 && y < 0.33) out.copy(SEED)
    },
  ),
)
function Strawberry() {
  return (
    <group>
      <mesh geometry={strawberryGeometry()} castShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.257) * 0.07, 0.35, Math.sin(i * 1.257) * 0.07]} rotation={[Math.sin(i * 1.257) * 0.9, 0, -Math.cos(i * 1.257) * 0.9]} scale={[1, 0.35, 0.55]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <Felt color="#5d9a6c" />
        </mesh>
      ))}
      <Cyl p={[0, 0.34, 0]} r={0.018} h={0.06} color="#4f8a63" />
    </group>
  )
}

// ── 🍫 초콜릿: 칸이 나뉜 판
function Chocolate() {
  return (
    <group>
      <SoftBox size={[0.46, 0.08, 0.3]} position={[0, 0.04, 0]} color="#7a4a2e" radius={0.03} />
      {[-0.15, 0, 0.15].map((x) =>
        [-0.07, 0.07].map((z) => <SoftBox key={`${x},${z}`} size={[0.12, 0.05, 0.11]} position={[x, 0.1, z]} color="#8f5a38" radius={0.02} />),
      )}
      <SoftBox size={[0.48, 0.07, 0.16]} position={[0.02, 0.05, -0.1]} color="#e9d2b4" radius={0.02} />
    </group>
  )
}

// ── 🥛 생크림 통
function Cream() {
  return (
    <group>
      <Cyl p={[0, 0, 0]} r={0.16} rTop={0.17} h={0.24} color="#fbf8f2" />
      <Cyl p={[0, 0.24, 0]} r={0.18} h={0.05} color="#f2a6a0" />
      <Ball p={[0, 0.3, 0]} r={0.05} color="#f2a6a0" s={[1, 0.6, 1]} />
      <Cyl p={[0, 0.08, 0]} r={0.163} h={0.07} color="#a9cfe6" />
    </group>
  )
}

// ── 🫐 블루베리 한 팩
function Blueberry() {
  const berries: [number, number, number][] = [
    [-0.1, 0.14, -0.05],
    [0.0, 0.15, -0.06],
    [0.1, 0.14, -0.05],
    [-0.05, 0.15, 0.06],
    [0.06, 0.15, 0.06],
    [0.0, 0.22, 0.0],
  ]
  return (
    <group>
      <SoftBox size={[0.36, 0.13, 0.26]} position={[0, 0.065, 0]} color="#e8f0f6" radius={0.04} />
      {berries.map((p, i) => (
        <Ball key={i} p={p} r={0.055} color="#4f5fa8" />
      ))}
    </group>
  )
}

// ── 💡 반짝 전구 꾸러미
const BULBS = ['#ff7b6b', '#ffd36b', '#7fd0a0', '#7fb6ff', '#ffa3d1']
function Lights() {
  return (
    <group position={[0, 0.06, 0]}>
      {[0, 0.05].map((y, k) => (
        <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2} rotation-z={k * 0.6}>
          <torusGeometry args={[0.17, 0.025, 8, 28]} />
          <Felt color="#3f6b4c" />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh
          key={i}
          position={[Math.cos(i * 0.785) * 0.17, 0.05 + (i % 2) * 0.03, Math.sin(i * 0.785) * 0.17]}
          material={glowMaterial(BULBS[i % BULBS.length], 0.7, 2.2)}
        >
          <sphereGeometry args={[0.04, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

// ── ⭐ 커다란 별 (통통한 펠트 별)
function Star() {
  const geo = useMemo(() => starGeometry(), [])
  return (
    <mesh geometry={geo} position={[0, 0.06, 0]} rotation-x={-Math.PI / 2} castShadow>
      <Felt color="#f5c84a" />
    </mesh>
  )
}

// ── 🔴 오너먼트 상자
function Ornaments() {
  return (
    <group>
      <SoftBox size={[0.44, 0.1, 0.3]} position={[0, 0.05, 0]} color="#fbf1e3" radius={0.03} />
      {[
        [-0.13, '#d65a4f'],
        [0, '#f5d06b'],
        [0.13, '#7fb6ff'],
      ].map(([x, c]) => (
        <group key={x as number}>
          <Ball p={[x as number, 0.16, 0]} r={0.075} color={c as string} />
          <Cyl p={[x as number, 0.225, 0]} r={0.02} h={0.03} color="#c9a64a" />
        </group>
      ))}
    </group>
  )
}

// ── ☕ 코코아 통
function Cocoa() {
  return (
    <group>
      <Cyl p={[0, 0, 0]} r={0.15} h={0.3} color="#8a5434" />
      <Cyl p={[0, 0.1, 0]} r={0.153} h={0.1} color="#f3d2b3" />
      <Cyl p={[0, 0.3, 0]} r={0.155} h={0.04} color="#6b3e26" />
      <Ball p={[0, 0.15, 0.15]} r={0.035} color="#8a5434" s={[1, 1, 0.4]} />
    </group>
  )
}

// ── 🥛 우유팩
function Milk() {
  return (
    <group>
      <SoftBox size={[0.24, 0.32, 0.24]} position={[0, 0.16, 0]} color="#fbfbf8" radius={0.04} />
      <SoftBox size={[0.25, 0.11, 0.25]} position={[0, 0.17, 0]} color="#7fb6ff" radius={0.03} />
      <mesh position={[0, 0.36, 0]} rotation-y={Math.PI / 4} castShadow>
        <cylinderGeometry args={[0.02, 0.17, 0.1, 4]} />
        <Felt color="#fbfbf8" />
      </mesh>
    </group>
  )
}

// ── ☁️ 마시멜로 봉지
function Marshmallow() {
  return (
    <group>
      <SoftBox size={[0.4, 0.28, 0.2]} position={[0, 0.14, 0]} color="#ffd1dc" radius={0.09} />
      <SoftBox size={[0.26, 0.05, 0.18]} position={[0, 0.3, 0]} color="#f2a6b8" radius={0.02} />
      <Ball p={[-0.08, 0.15, 0.1]} r={0.06} color="#fbfbf8" s={[1, 1, 0.5]} />
      <Ball p={[0.07, 0.12, 0.1]} r={0.06} color="#fbfbf8" s={[1, 1, 0.5]} />
    </group>
  )
}
