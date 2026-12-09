import { useMemo } from 'react'
import { CatmullRomCurve3, Color, ExtrudeGeometry, Quaternion, Shape, Vector3 } from 'three'
import type { ItemId } from '../game/items'
import { sdRoundCone, smoothstep } from '../sdf/sdf'
import { buildGeometry, lazy } from '../world/geometry'
import { Felt, SoftBox } from '../world/soft'
import { glowMaterial } from '../world/timeOfDay'
import { starGeometry } from './itemShapes'
import { labelMaterial } from './label'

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

// ─────────────────────────── 공용 조각
type V = [number, number, number]

function Ball({ p, r, color, s, rot }: { p: V; r: number; color: string; s?: V; rot?: V }) {
  return (
    <mesh position={p} scale={s} rotation={rot} castShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <Felt color={color} />
    </mesh>
  )
}

function Cyl({ p, r, h, color, rTop, seg = 32, rot }: { p: V; r: number; h: number; color: string; rTop?: number; seg?: number; rot?: V }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={rot} castShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, seg]} />
      <Felt color={color} />
    </mesh>
  )
}

function Ring({ p, r, t, color, rot = [Math.PI / 2, 0, 0], arc }: { p: V; r: number; t: number; color: string; rot?: V; arc?: number }) {
  return (
    <mesh position={p} rotation={rot} castShadow>
      <torusGeometry args={[r, t, 10, 32, arc]} />
      <Felt color={color} />
    </mesh>
  )
}

/** 원통에 두르는 인쇄 라벨 (글자가 앞(+z)으로 오게 돌려 둬요) */
function Band({ p, r, h, material }: { p: V; r: number; h: number; material: ReturnType<typeof labelMaterial> }) {
  return (
    <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation-y={Math.PI} material={material}>
      <cylinderGeometry args={[r, r, h, 40, 1, true]} />
    </mesh>
  )
}

/** 상자 앞면에 붙이는 라벨 */
function Patch({ p, w, h, material, rot }: { p: V; w: number; h: number; material: ReturnType<typeof labelMaterial>; rot?: V }) {
  return (
    <mesh position={p} rotation={rot} material={material}>
      <planeGeometry args={[w, h]} />
    </mesh>
  )
}

const UP = new Vector3(0, 1, 0)

// ─────────────────────────── 🍓 딸기
const RED = new Color('#e0505a')
const RED_DEEP = new Color('#b93644')
const strawberrySdf = (x: number, y: number, z: number) => sdRoundCone(x, y, z, [0, 0.07, 0], [0, 0.22, 0], 0.06, 0.15)
const strawberryGeometry = lazy(() =>
  buildGeometry(strawberrySdf, { min: [-0.2, -0.02, -0.2], max: [0.2, 0.4, 0.2] }, 0.011, (_x, y, _z, _nx, _ny, _nz, out) =>
    out.copy(RED_DEEP).lerp(RED, smoothstep(0.02, 0.3, y)),
  ),
)
/** 씨: 표면을 따라 엇갈려 박힌 노란 알갱이 */
const strawberrySeeds = lazy(() => {
  const seeds: { p: V; q: Quaternion }[] = []
  for (let row = 0; row < 6; row++) {
    const y = 0.06 + row * 0.045
    const n = 5 + Math.round(Math.sin((row / 5) * Math.PI) * 4)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (row % 2) * (Math.PI / n)
      const dir = new Vector3(Math.cos(a), 0, Math.sin(a))
      // 축에서 바깥으로 걸어 나가며 표면 찾기
      let r = 0
      while (r < 0.3 && strawberrySdf(dir.x * r, y, dir.z * r) < 0) r += 0.002
      const e = 0.002
      const px = dir.x * r
      const pz = dir.z * r
      const n3 = new Vector3(
        strawberrySdf(px + e, y, pz) - strawberrySdf(px - e, y, pz),
        strawberrySdf(px, y + e, pz) - strawberrySdf(px, y - e, pz),
        strawberrySdf(px, y, pz + e) - strawberrySdf(px, y, pz - e),
      ).normalize()
      seeds.push({ p: [px - n3.x * 0.007, y - n3.y * 0.007, pz - n3.z * 0.007], q: new Quaternion().setFromUnitVectors(UP, n3) })
    }
  }
  return seeds
})
function Strawberry() {
  const calyx = useMemo(() => starGeometry(0.13, 0.05), [])
  const stem = useMemo(() => new CatmullRomCurve3([new Vector3(0, 0.33, 0), new Vector3(0.01, 0.38, 0), new Vector3(0.04, 0.41, 0.01)]), [])
  return (
    <group>
      <mesh geometry={strawberryGeometry()} castShadow>
        <Felt color="#ffffff" vertexColors />
      </mesh>
      {strawberrySeeds().map((s, i) => (
        <mesh key={i} position={s.p} quaternion={s.q} scale={[0.01, 0.009, 0.014]}>
          <sphereGeometry args={[1, 8, 6]} />
          <Felt color="#ffe7a0" />
        </mesh>
      ))}
      {/* 별 모양 꼭지 (살짝 처지게) */}
      <mesh geometry={calyx} position={[0, 0.335, 0]} rotation={[-Math.PI / 2, 0, 0.3]} scale={[1, 1, 0.5]} castShadow>
        <Felt color="#5d9a6c" />
      </mesh>
      <mesh>
        <tubeGeometry args={[stem, 12, 0.014, 8, false]} />
        <Felt color="#4f8a63" />
      </mesh>
    </group>
  )
}

// ─────────────────────────── 🍫 초콜릿
const chocoLabel = () =>
  labelMaterial('choco', {
    text: '초코',
    bg: '#d65a4f',
    fg: '#fff4e0',
    aspect: 0.65,
    size: 0.26,
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#f5d06b'
      ctx.fillRect(w * 0.08, 0, w * 0.08, h)
      ctx.fillRect(w * 0.84, 0, w * 0.08, h)
    },
  })
function Chocolate() {
  return (
    <group rotation-y={0.1}>
      {/* 판 + 칸 */}
      <SoftBox size={[0.48, 0.06, 0.3]} position={[0, 0.03, 0]} color="#6f4128" radius={0.025} />
      {[-0.16, 0, 0.16].map((x) =>
        [-0.07, 0.07].map((z) =>
          x === 0.16 && z === 0.07 ? null : (
            <SoftBox key={`${x},${z}`} size={[0.135, 0.05, 0.12]} position={[x, 0.08, z]} color="#8a5434" radius={0.025} />
          ),
        ),
      )}
      {/* 떨어져 나온 한 조각 */}
      <SoftBox size={[0.135, 0.05, 0.12]} position={[0.3, 0.04, 0.16]} rotation={[0.1, 0.5, 0.25]} color="#8a5434" radius={0.025} />
      {/* 반쯤 벗겨진 금박 */}
      <SoftBox size={[0.2, 0.125, 0.315]} position={[-0.05, 0.06, 0]} color="#e3b85a" radius={0.02} />
      <SoftBox size={[0.07, 0.02, 0.3]} position={[0.06, 0.13, 0]} rotation-z={-0.5} color="#efcc77" radius={0.008} />
      {/* 포장지 */}
      <SoftBox size={[0.2, 0.13, 0.32]} position={[-0.15, 0.065, 0]} color="#d65a4f" radius={0.02} />
      <Patch p={[-0.15, 0.132, 0]} w={0.19} h={0.3} rot={[-Math.PI / 2, 0, 0]} material={chocoLabel()} />
    </group>
  )
}

// ─────────────────────────── 🥛 생크림
const creamLabel = () =>
  labelMaterial('cream', {
    text: '생크림',
    bg: '#a9cfe6',
    fg: '#2f5774',
    aspect: 4.2,
    size: 0.5,
    draw: (ctx, w, h) => {
      // 물방울 그림
      ctx.fillStyle = '#fffaf2'
      ctx.beginPath()
      ctx.arc(w * 0.3, h * 0.58, h * 0.2, 0, Math.PI * 2)
      ctx.moveTo(w * 0.3 - h * 0.17, h * 0.48)
      ctx.lineTo(w * 0.3, h * 0.12)
      ctx.lineTo(w * 0.3 + h * 0.17, h * 0.48)
      ctx.fill()
    },
    x: 0.56,
  })
function Cream() {
  return (
    <group>
      <Cyl p={[0, 0, 0]} r={0.15} rTop={0.165} h={0.24} color="#fbf8f2" />
      <Band p={[0, 0.07, 0]} r={0.16} h={0.09} material={creamLabel()} />
      {/* 뚜껑 + 테두리 + 손잡이 */}
      <Cyl p={[0, 0.235, 0]} r={0.175} h={0.035} color="#f2a6a0" />
      <Ring p={[0, 0.25, 0]} r={0.172} t={0.012} color="#e48f8a" />
      <SoftBox size={[0.06, 0.012, 0.07]} position={[0, 0.245, 0.2]} color="#e48f8a" radius={0.005} />
      {/* 휘핑크림 장식 */}
      {[0.09, 0.065, 0.04].map((r, i) => (
        <Ring key={r} p={[0, 0.285 + i * 0.035, 0]} r={r} t={0.032 - i * 0.004} color="#fffaf2" />
      ))}
      <Ball p={[0, 0.39, 0]} r={0.03} color="#fffaf2" s={[1, 1.4, 1]} />
    </group>
  )
}

// ─────────────────────────── 🫐 블루베리
const BERRIES: V[] = [
  [-0.1, 0.15, -0.06],
  [0.0, 0.15, -0.07],
  [0.1, 0.15, -0.06],
  [-0.06, 0.15, 0.05],
  [0.05, 0.15, 0.06],
  [0.0, 0.225, -0.005],
  [-0.1, 0.22, 0.0],
]
function Blueberry() {
  const crown = useMemo(() => starGeometry(0.022, 0.01), [])
  return (
    <group>
      {/* 골이 진 팩 */}
      <SoftBox size={[0.36, 0.13, 0.27]} position={[0, 0.065, 0]} color="#e8f0f6" radius={0.04} />
      {[-0.12, -0.04, 0.04, 0.12].map((x) => (
        <SoftBox key={x} size={[0.03, 0.11, 0.275]} position={[x, 0.066, 0]} color="#d3e2ee" radius={0.012} />
      ))}
      {BERRIES.map((p, i) => (
        <group key={i} position={p}>
          <Ball p={[0, 0, 0]} r={0.056} color={i % 3 === 0 ? '#5566b0' : '#4a58a0'} s={[1, 0.92, 1]} />
          <mesh geometry={crown} position={[0, 0.05, 0]} rotation-x={-Math.PI / 2} scale={[0.8, 0.8, 0.12]}>
            <Felt color="#3a4280" />
          </mesh>
        </group>
      ))}
      {/* 잎사귀 + 가격표 */}
      <Ball p={[0.11, 0.25, 0.04]} r={0.05} color="#6aa57a" s={[1.3, 0.25, 0.6]} rot={[0, 0.6, 0.3]} />
      <SoftBox size={[0.11, 0.06, 0.01]} position={[0.1, 0.07, 0.14]} color="#f5d06b" radius={0.006} />
    </group>
  )
}

// ─────────────────────────── 💡 반짝 전구
const BULBS = ['#ff7b6b', '#ffd36b', '#7fd0a0', '#7fb6ff', '#ffa3d1']
function Lights() {
  const tail = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(0.17, 0.07, 0.04),
        new Vector3(0.24, 0.05, 0.12),
        new Vector3(0.22, 0.03, 0.2),
        new Vector3(0.14, 0.03, 0.24),
      ]),
    [],
  )
  return (
    <group>
      {/* 감아 둔 전선 */}
      {[0.04, 0.075, 0.11].map((y, k) => (
        <Ring key={y} p={[0, y, 0]} r={0.165 - k * 0.005} t={0.017} color="#3f6b4c" rot={[Math.PI / 2, 0, k * 0.7]} />
      ))}
      {/* 소켓 + 물방울 전구 (바깥을 향해) */}
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2
        const y = 0.06 + (i % 3) * 0.03
        return (
          <group key={i} position={[Math.cos(a) * 0.165, y, Math.sin(a) * 0.165]} rotation={[0, -a, -Math.PI / 2 + 0.5]}>
            <Cyl p={[0, 0, 0]} r={0.018} h={0.03} color="#2f5a3e" seg={12} />
            <mesh position={[0, 0.06, 0]} scale={[1, 1.4, 1]} material={glowMaterial(BULBS[i % BULBS.length], 0.75, 2.2)}>
              <sphereGeometry args={[0.03, 12, 10]} />
            </mesh>
          </group>
        )
      })}
      {/* 플러그 */}
      <mesh>
        <tubeGeometry args={[tail, 12, 0.012, 6, false]} />
        <Felt color="#3f6b4c" />
      </mesh>
      <SoftBox size={[0.07, 0.045, 0.05]} position={[0.1, 0.03, 0.25]} color="#fbf1e3" radius={0.012} />
      {[-0.012, 0.012].map((z) => (
        <SoftBox key={z} size={[0.03, 0.008, 0.008]} position={[0.055, 0.03, 0.25 + z]} color="#c9a64a" radius={0.003} />
      ))}
    </group>
  )
}

// ─────────────────────────── ⭐ 커다란 별
function Star() {
  const outer = useMemo(() => starGeometry(0.25, 0.115), [])
  const inner = useMemo(() => starGeometry(0.17, 0.08), [])
  const sparkle = useMemo(() => {
    const s = new Shape()
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 0.05 : 0.014
      const a = (i * Math.PI) / 4
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    s.closePath()
    return new ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 })
  }, [])
  return (
    <group position={[0, 0.07, 0]} rotation-x={-Math.PI / 2}>
      <mesh geometry={outer} castShadow>
        <Felt color="#e3a93a" />
      </mesh>
      <mesh geometry={inner} position={[0, 0, 0.045]} castShadow>
        <Felt color="#f7d35a" />
      </mesh>
      {/* 걸이 고리 */}
      <Ring p={[0, 0.28, 0]} r={0.035} t={0.008} color="#d65a4f" rot={[0, 0, 0]} />
      {/* 반짝이 */}
      <mesh geometry={sparkle} position={[0.27, 0.12, 0.02]}>
        <Felt color="#fff4c2" />
      </mesh>
      <mesh geometry={sparkle} position={[-0.25, -0.16, 0.02]} scale={0.7}>
        <Felt color="#fff4c2" />
      </mesh>
    </group>
  )
}

// ─────────────────────────── 🔴 오너먼트 상자
const ORN = [
  { x: -0.14, c: '#d65a4f', band: '#fbf1e3' },
  { x: 0, c: '#f5d06b', band: '#d65a4f' },
  { x: 0.14, c: '#7fb6ff', band: '#fbf1e3' },
]
function Ornaments() {
  return (
    <group>
      {/* 칸막이 상자 */}
      <SoftBox size={[0.46, 0.1, 0.22]} position={[0, 0.05, 0]} color="#fbf1e3" radius={0.025} />
      {[-0.07, 0.07].map((x) => (
        <SoftBox key={x} size={[0.012, 0.09, 0.2]} position={[x, 0.07, 0]} color="#e9d2b4" radius={0.004} />
      ))}
      <SoftBox size={[0.46, 0.01, 0.22]} position={[0, 0.105, -0.11]} color="#d65a4f" radius={0.004} />
      {/* 뒤로 기댄 뚜껑 */}
      <group position={[0, 0.1, -0.12]} rotation-x={-1.25}>
        <SoftBox size={[0.47, 0.035, 0.23]} position={[0, 0, -0.115]} color="#d65a4f" radius={0.015} />
        <SoftBox size={[0.06, 0.037, 0.23]} position={[0, 0, -0.115]} color="#5d9a6c" radius={0.012} />
      </group>
      {ORN.map((o) => (
        <group key={o.x} position={[o.x, 0.16, 0.01]}>
          <Ball p={[0, 0, 0]} r={0.068} color={o.c} />
          <Ring p={[0, 0, 0]} r={0.066} t={0.009} color={o.band} rot={[Math.PI / 2, 0, 0]} />
          <Cyl p={[0, 0.06, 0]} r={0.018} h={0.025} color="#c9a64a" seg={12} />
          <Ring p={[0, 0.098, 0]} r={0.013} t={0.004} color="#c9a64a" rot={[0, 0, 0]} />
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────── ☕ 코코아
const cocoaLabel = () =>
  labelMaterial('cocoa', {
    text: 'COCOA',
    bg: '#f3d2b3',
    fg: '#6b3e26',
    aspect: 4.2,
    size: 0.36,
    draw: (ctx, w, h) => {
      // 글씨 양옆 작은 하트
      ctx.fillStyle = '#d65a4f'
      for (const x of [0.36, 0.64]) {
        const cx = w * x
        const cy = h * 0.52
        const r = h * 0.09
        ctx.beginPath()
        ctx.arc(cx - r * 0.55, cy - r * 0.3, r * 0.6, 0, Math.PI * 2)
        ctx.arc(cx + r * 0.55, cy - r * 0.3, r * 0.6, 0, Math.PI * 2)
        ctx.moveTo(cx - r * 1.1, cy - r * 0.1)
        ctx.lineTo(cx, cy + r * 1.1)
        ctx.lineTo(cx + r * 1.1, cy - r * 0.1)
        ctx.fill()
      }
    },
  })
function Cocoa() {
  return (
    <group>
      <Cyl p={[0, 0, 0]} r={0.15} h={0.3} color="#8a5434" />
      <Band p={[0, 0.08, 0]} r={0.153} h={0.13} material={cocoaLabel()} />
      <Cyl p={[0, 0.3, 0]} r={0.158} h={0.035} color="#6b3e26" />
      <Ring p={[0, 0.318, 0]} r={0.155} t={0.01} color="#5a331f" />
      {/* 계량 스푼 */}
      <group position={[0.02, 0.345, 0.02]} rotation={[0, 0.6, 0.12]}>
        <SoftBox size={[0.2, 0.012, 0.025]} position={[-0.05, 0.005, 0]} color="#c9955f" radius={0.005} />
        <Ball p={[0.07, 0.01, 0]} r={0.035} color="#c9955f" s={[1, 0.4, 1]} />
      </group>
    </group>
  )
}

// ─────────────────────────── 🥛 우유팩
const milkLabel = () =>
  labelMaterial('milk', {
    text: '우유',
    bg: '#fbfbf8',
    fg: '#3d6fa8',
    aspect: 1,
    size: 0.32,
    draw: (ctx, w, h) => {
      ctx.fillStyle = '#7fb6ff'
      ctx.fillRect(0, h * 0.78, w, h * 0.22)
      ctx.fillStyle = '#2f2f36'
      const spots: [number, number, number][] = [
        [0.18, 0.2, 0.1],
        [0.8, 0.15, 0.08],
        [0.72, 0.62, 0.07],
        [0.2, 0.68, 0.06],
      ]
      for (const [x, y, r] of spots) {
        ctx.beginPath()
        ctx.ellipse(w * x, h * y, w * r * 1.3, h * r, 0.4, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  })
function Milk() {
  const roof = useMemo(() => {
    const s = new Shape()
    s.moveTo(-0.12, 0)
    s.lineTo(0.12, 0)
    s.lineTo(0, 0.1)
    s.closePath()
    const g = new ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 })
    g.translate(0, 0, -0.11)
    return g
  }, [])
  return (
    <group>
      <SoftBox size={[0.24, 0.3, 0.24]} position={[0, 0.15, 0]} color="#fbfbf8" radius={0.035} />
      <Patch p={[0, 0.15, 0.121]} w={0.22} h={0.26} material={milkLabel()} />
      {/* 박공 지붕 + 접힌 날개 + 뚜껑 */}
      <mesh geometry={roof} position={[0, 0.295, 0]} rotation-y={Math.PI / 2} castShadow>
        <Felt color="#eef3f7" />
      </mesh>
      <SoftBox size={[0.24, 0.05, 0.02]} position={[0, 0.41, 0]} color="#eef3f7" radius={0.008} />
      <Cyl p={[0.0, 0.33, 0.06]} r={0.028} h={0.035} color="#7fb6ff" rot={[-0.75, 0, 0]} seg={16} />
    </group>
  )
}

// ─────────────────────────── ☁️ 마시멜로
const mallowLabel = () =>
  labelMaterial('mallow', {
    text: '마시멜로',
    bg: '#f2a6b8',
    fg: '#fffaf2',
    aspect: 3.2,
    size: 0.45,
  })
const MALLOWS: { p: V; c: string; r: V }[] = [
  { p: [-0.09, 0.1, 0.06], c: '#fffaf2', r: [0.2, 0, 0.3] },
  { p: [0.0, 0.085, 0.07], c: '#ffd1dc', r: [Math.PI / 2, 0, 0.1] },
  { p: [0.1, 0.1, 0.06], c: '#fffaf2', r: [0.1, 0, -0.4] },
  { p: [-0.04, 0.16, 0.065], c: '#ffe6a8', r: [Math.PI / 2, 0.4, 0] },
  { p: [0.06, 0.165, 0.06], c: '#ffd1dc', r: [0.3, 0, 0.2] },
]
function Marshmallow() {
  return (
    <group>
      {/* 봉지 */}
      <SoftBox size={[0.4, 0.28, 0.16]} position={[0, 0.14, 0]} color="#ffd1dc" radius={0.07} />
      {/* 지그재그로 봉한 윗부분 */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-0.16 + i * 0.04, 0.3 + (i % 2) * 0.012, 0]} rotation-z={Math.PI / 4}>
          <boxGeometry args={[0.035, 0.035, 0.05]} />
          <Felt color="#f2a6b8" />
        </mesh>
      ))}
      <SoftBox size={[0.36, 0.035, 0.06]} position={[0, 0.285, 0]} color="#f2a6b8" radius={0.012} />
      {/* 속이 보이는 창 */}
      <mesh position={[0, 0.125, 0.081]}>
        <planeGeometry args={[0.3, 0.13]} />
        <meshStandardMaterial color="#fff6f8" roughness={0.6} transparent opacity={0.85} />
      </mesh>
      {MALLOWS.map((m, i) => (
        <mesh key={i} position={m.p} rotation={m.r} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.05, 16]} />
          <Felt color={m.c} />
        </mesh>
      ))}
      <Patch p={[0, 0.235, 0.082]} w={0.3} h={0.07} material={mallowLabel()} />
    </group>
  )
}
