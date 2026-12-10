import { useMemo } from 'react'
import { FeltSign } from '../FeltSign'
import { Felt, SoftBox } from '../soft'
import { glowMaterial } from '../timeOfDay'
import { roundedBox } from '../geometry'
import { Ball, Cyl, Fixed, Garland, Instances } from './kit'

/**
 * 동네 마트 소품 🛒 (x: -6~6, z: -28~-20, 입구 x: -1.5~1.5)
 */
export function MartDecor() {
  return (
    <group>
      <CheckerFloor />
      <FeltSign text="🎁 크리스마스 특가" position={[0, 2.55, -27.78]} width={3.6} color="#d65a4f" />
      <Garland from={[-5.7, 2.95, -27.75]} to={[5.7, 2.95, -27.75]} sag={0.25} bulbs={16} />

      {/* 냉장고 (서쪽 벽) */}
      <Fixed position={[-5.35, 0, -24.2]} box={[1, 2.3, 3.2]}>
        <SoftBox size={[1, 2.3, 3.2]} position={[0, 1.15, 0]} color="#d7ecf2" radius={0.14} />
        <mesh position={[0.51, 1.2, 0]} rotation-y={Math.PI / 2} material={glowMaterial('#e8f6ff', 0.55, 1.2)}>
          <planeGeometry args={[2.9, 1.8]} />
        </mesh>
        {[0.55, 1.15, 1.75].map((y) =>
          [-1.1, -0.55, 0, 0.55, 1.1].map((z, i) => (
            <Cyl
              key={`${y},${z}`}
              position={[0.32, y, z]}
              r={0.1}
              h={0.38}
              color={['#fbf1e3', '#f6c1c8', '#8bbf8f', '#f5d06b', '#a9cfe6'][(i + Math.round(y * 3)) % 5]}
            />
          )),
        )}
      </Fixed>

      {/* 입구 옆 딸기 상자 & 카트 & 장바구니 */}
      <FruitCrate position={[-2.9, 0, -21.3]} />
      <Cart position={[-4.6, 0, -21.4]} rotation={0.4} />
      {[0, 0.13, 0.26].map((y, i) => (
        <SoftBox key={i} size={[0.6, 0.12, 0.42]} position={[1.95, 0.06 + y, -21.0]} color="#d65a4f" radius={0.05} />
      ))}

      {/* 계산대 위: 계산기, 사탕 병 */}
      <Cyl position={[4.15, 1.0, -22.0]} r={0.18} h={0.36} color="#e8f6ff" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Ball
          key={i}
          position={[4.15 + Math.cos(i * 1.3) * 0.08, 1.08 + (i % 2) * 0.1, -22.0 + Math.sin(i * 1.3) * 0.08]}
          r={0.055}
          color={['#ff7b6b', '#ffd36b', '#7fd0a0', '#7fb6ff', '#ffa3d1'][i]}
        />
      ))}
    </group>
  )
}

function CheckerFloor() {
  const tiles = useMemo(() => {
    const a: { p: [number, number, number] }[] = []
    const b: { p: [number, number, number] }[] = []
    for (let x = -5.5; x <= 5.5; x += 1)
      for (let z = -27.5; z <= -20.5; z += 1) ((Math.round(x + z) & 1 ? a : b) as typeof a).push({ p: [x, 0.03, z] })
    return { a, b }
  }, [])
  const geo = roundedBox(0.98, 0.04, 0.98, 0.02)
  return (
    <>
      <Instances geometry={geo} color="#f6efe4" items={tiles.a} />
      <Instances geometry={geo} color="#e9d6c0" items={tiles.b} />
    </>
  )
}

/** 진열대 몸체 — 칸이 있는 선반 + 종류별 상품 */
export function ShelfBody({ position, kind }: { position: [number, number, number]; kind: 'cake' | 'deco' | 'drink' }) {
  const w = 2.6
  const h = 1.8
  const d = 0.7
  const boards = [0.1, 0.66, 1.22]
  return (
    <Fixed position={position} box={[w, h, d]}>
      <SoftBox size={[w, h, 0.1]} position={[0, h / 2, -d / 2 + 0.05]} color="#f3e3cc" radius={0.05} />
      <SoftBox size={[0.1, h, d]} position={[-w / 2 + 0.05, h / 2, 0]} color="#e9d2b4" radius={0.05} />
      <SoftBox size={[0.1, h, d]} position={[w / 2 - 0.05, h / 2, 0]} color="#e9d2b4" radius={0.05} />
      <SoftBox size={[w, 0.1, d]} position={[0, h - 0.05, 0]} color="#e9d2b4" radius={0.05} />
      {boards.map((y) => (
        <group key={y}>
          <SoftBox size={[w - 0.1, 0.07, d - 0.05]} position={[0, y, 0]} color="#e9d2b4" radius={0.03} />
          {/* 가격표 */}
          {[-0.75, 0.05, 0.85].map((x) => (
            <SoftBox key={x} size={[0.22, 0.1, 0.03]} position={[x, y - 0.01, d / 2 - 0.01]} color="#f5d06b" radius={0.02} />
          ))}
        </group>
      ))}
      {kind === 'cake' && <CakeGoods boards={boards} />}
      {kind === 'deco' && <DecoGoods boards={boards} />}
      {kind === 'drink' && <DrinkGoods boards={boards} />}
    </Fixed>
  )
}

const ROW_X = [-0.95, -0.55, -0.15, 0.25, 0.65, 1.0]

function CakeGoods({ boards }: { boards: number[] }) {
  const [b1, b2, b3] = boards.map((y) => y + 0.035)
  return (
    <>
      {/* 딸기 바구니 */}
      {[-0.8, -0.05, 0.75].map((x) => (
        <group key={x} position={[x, b1, 0.05]}>
          <SoftBox size={[0.55, 0.18, 0.4]} position={[0, 0.09, 0]} color="#f3e3cc" radius={0.05} />
          {[-0.15, 0, 0.15].map((dx) =>
            [-0.08, 0.08].map((dz) => <Ball key={`${dx},${dz}`} position={[dx, 0.24, dz]} r={0.075} color="#e0505a" scale={[1, 1.1, 1]} />),
          )}
        </group>
      ))}
      {/* 초콜릿 */}
      {ROW_X.map((x, i) => (
        <SoftBox key={x} size={[0.3, 0.42, 0.08]} position={[x, b2 + 0.21, 0.05 - (i % 2) * 0.05]} rotation-x={-0.12} color={i % 2 ? '#7a4a2e' : '#8f5a38'} radius={0.03} />
      ))}
      {/* 생크림 통 & 블루베리 */}
      {[-0.95, -0.55, -0.15].map((x) => (
        <group key={x}>
          <Cyl position={[x, b3, 0.05]} r={0.15} h={0.28} color="#fbf8f2" />
          <Cyl position={[x, b3 + 0.28, 0.05]} r={0.16} h={0.04} color="#f2a6a0" />
        </group>
      ))}
      {[0.35, 0.85].map((x) => (
        <group key={x} position={[x, b3, 0.05]}>
          <SoftBox size={[0.42, 0.12, 0.32]} position={[0, 0.06, 0]} color="#e8f0f6" radius={0.04} />
          {[-0.12, 0, 0.12].map((dx) => (
            <Ball key={dx} position={[dx, 0.15, 0]} r={0.055} color="#4f5fa8" />
          ))}
        </group>
      ))}
    </>
  )
}

function DecoGoods({ boards }: { boards: number[] }) {
  const [b1, b2, b3] = boards.map((y) => y + 0.035)
  const colors = ['#d65a4f', '#f5d06b', '#7fb6ff', '#7fd0a0']
  return (
    <>
      {/* 오너먼트 공 상자 */}
      {[-0.75, 0.05, 0.85].map((x, i) => (
        <group key={x} position={[x, b1, 0.05]}>
          <SoftBox size={[0.6, 0.14, 0.42]} position={[0, 0.07, 0]} color="#fbf1e3" radius={0.04} />
          {[-0.18, 0, 0.18].map((dx, j) => (
            <Ball key={dx} position={[dx, 0.2, 0]} r={0.09} color={colors[(i + j) % 4]} />
          ))}
        </group>
      ))}
      {/* 별 */}
      {[-0.85, -0.25, 0.35, 0.9].map((x) => (
        <mesh key={x} position={[x, b2 + 0.25, 0.05]} rotation-z={0.3} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.08, 5]} />
          <Felt color="#f5c84a" />
        </mesh>
      ))}
      {/* 전구 꾸러미 */}
      {[-0.7, 0.1, 0.85].map((x) => (
        <group key={x} position={[x, b3 + 0.12, 0.05]}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.2, 0.05, 10, 24]} />
            <Felt color="#3f6b4c" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh
              key={i}
              position={[Math.cos(i) * 0.2, 0.06, Math.sin(i) * 0.2]}
              material={glowMaterial(['#ff7b6b', '#ffd36b', '#7fd0a0', '#7fb6ff', '#ffa3d1'][i % 5], 0.5, 1.6)}
            >
              <sphereGeometry args={[0.04, 8, 6]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}

function DrinkGoods({ boards }: { boards: number[] }) {
  const [b1, b2, b3] = boards.map((y) => y + 0.035)
  return (
    <>
      {/* 코코아 통 */}
      {ROW_X.map((x) => (
        <group key={x}>
          <Cyl position={[x, b1, 0.05]} r={0.15} h={0.36} color="#8a5434" />
          <Cyl position={[x, b1 + 0.14, 0.05]} r={0.153} h={0.1} color="#f3d2b3" />
        </group>
      ))}
      {/* 우유팩 */}
      {[-0.9, -0.45, 0, 0.45, 0.9].map((x) => (
        <group key={x} position={[x, b2, 0.05]}>
          <SoftBox size={[0.26, 0.38, 0.26]} position={[0, 0.19, 0]} color="#fbfbf8" radius={0.04} />
          <SoftBox size={[0.27, 0.12, 0.27]} position={[0, 0.2, 0]} color="#7fb6ff" radius={0.03} />
        </group>
      ))}
      {/* 마시멜로 봉지 */}
      {[-0.8, -0.05, 0.75].map((x) => (
        <group key={x} position={[x, b3, 0.05]}>
          <SoftBox size={[0.5, 0.36, 0.22]} position={[0, 0.18, 0]} color="#ffd1dc" radius={0.1} />
          <Ball position={[-0.1, 0.2, 0.11]} r={0.06} color="#fbfbf8" scale={[1, 1, 0.5]} />
          <Ball position={[0.08, 0.16, 0.11]} r={0.06} color="#fbfbf8" scale={[1, 1, 0.5]} />
        </group>
      ))}
    </>
  )
}

function FruitCrate({ position }: { position: [number, number, number] }) {
  const berries = useMemo(() => {
    const out: { p: [number, number, number] }[] = []
    for (let i = 0; i < 18; i++) {
      out.push({ p: [-0.38 + (i % 6) * 0.15, 0.62 + (i % 3) * 0.02, -0.22 + Math.floor(i / 6) * 0.2] })
    }
    return out
  }, [])
  const berry = useMemo(() => roundedBox(0.13, 0.15, 0.13, 0.06), [])
  return (
    <Fixed position={position} box={[1.1, 0.7, 0.75]}>
      <SoftBox size={[1.1, 0.55, 0.75]} position={[0, 0.28, 0]} color="#d9a877" radius={0.06} />
      {[0.15, 0.4].map((y) => (
        <SoftBox key={y} size={[1.12, 0.06, 0.77]} position={[0, y, 0]} color="#c9955f" radius={0.02} />
      ))}
      <Instances geometry={berry} color="#e0505a" items={berries} />
      <SoftBox size={[0.4, 0.22, 0.04]} position={[0, 0.3, 0.4]} color="#fbf1e3" radius={0.03} />
    </Fixed>
  )
}

function Cart({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <Fixed position={position} box={[0.8, 1, 1.1]}>
      <group rotation-y={rotation}>
        <SoftBox size={[0.7, 0.5, 0.95]} position={[0, 0.65, 0]} color="#d65a4f" radius={0.08} />
        <SoftBox size={[0.6, 0.4, 0.85]} position={[0, 0.72, 0]} color="#c0463c" radius={0.06} />
        <SoftBox size={[0.7, 0.06, 0.06]} position={[0, 1.08, -0.55]} color="#5b6b7d" radius={0.03} />
        <SoftBox size={[0.05, 0.5, 0.05]} position={[-0.3, 0.85, -0.52]} color="#5b6b7d" radius={0.02} />
        <SoftBox size={[0.05, 0.5, 0.05]} position={[0.3, 0.85, -0.52]} color="#5b6b7d" radius={0.02} />
        {[
          [-0.28, -0.38],
          [0.28, -0.38],
          [-0.28, 0.38],
          [0.28, 0.38],
        ].map(([x, z]) => (
          <Ball key={`${x},${z}`} position={[x, 0.1, z]} r={0.1} color="#5b6b7d" />
        ))}
        <SoftBox size={[0.05, 0.4, 0.05]} position={[-0.25, 0.25, 0]} color="#5b6b7d" radius={0.02} />
        <SoftBox size={[0.05, 0.4, 0.05]} position={[0.25, 0.25, 0]} color="#5b6b7d" radius={0.02} />
      </group>
    </Fixed>
  )
}
