import { gomiSpec } from '../../characters/friends'
import { Felt, SoftBox } from '../soft'
import { glowMaterial } from '../timeOfDay'
import { KETTLE_BASE_TOP, kettleBaseGeometry, kettleGeometry } from '../../cocoa/cocoaShapes'
import { getFelt } from '../felt'
import { Books, Ball, Cyl, Fixed, FloorLamp, Frame, Garland, Gift, Plant, PlushToy, Window } from './kit'

const kettleMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.5 })

/**
 * 몽숭이네 집 안 소품 🏠
 * 내 방(x: -9~-3), 거실(x: -3~9), 부엌(동쪽 벽) — 동선(현관·방문·부엌 앞)은 비워 뒀어요.
 */
export function HouseDecor() {
  return (
    <group>
      <Bedroom />
      <LivingRoom />
      <Kitchen />
    </group>
  )
}

function Bedroom() {
  return (
    <group>
      <Window position={[-6, 1.75, -5.78]} />
      <Frame position={[-4.1, 2.05, -5.82]} w={0.6} h={0.75} art="#f2c7b8" />

      {/* 옷장 */}
      <Fixed position={[-8.05, 0, -5.15]} box={[1.5, 2.2, 0.9]}>
        <SoftBox size={[1.5, 2.2, 0.9]} position={[0, 1.1, 0]} color="#e9cba8" radius={0.12} />
        <SoftBox size={[0.68, 1.9, 0.06]} position={[-0.36, 1.12, 0.46]} color="#f3dcc0" radius={0.05} />
        <SoftBox size={[0.68, 1.9, 0.06]} position={[0.36, 1.12, 0.46]} color="#f3dcc0" radius={0.05} />
        <Ball position={[-0.08, 1.15, 0.51]} r={0.045} color="#a8724c" />
        <Ball position={[0.08, 1.15, 0.51]} r={0.045} color="#a8724c" />
      </Fixed>

      {/* 책상 + 의자 + 스탠드 */}
      <Fixed position={[-5.2, 0, -5.3]} box={[1.5, 0.75, 0.8]}>
        <SoftBox size={[1.5, 0.12, 0.8]} position={[0, 0.7, 0]} color="#d9a877" radius={0.05} />
        <SoftBox size={[0.12, 0.66, 0.7]} position={[-0.66, 0.33, 0]} color="#c9955f" radius={0.04} />
        <SoftBox size={[0.12, 0.66, 0.7]} position={[0.66, 0.33, 0]} color="#c9955f" radius={0.04} />
        <Books origin={[-0.6, 0.76, -0.15]} count={5} />
        <Cyl position={[0.45, 0.76, -0.1]} r={0.1} h={0.05} color="#8c5c3c" />
        <Cyl position={[0.45, 0.8, -0.1]} r={0.025} h={0.35} color="#8c5c3c" />
        <Cyl position={[0.45, 1.1, -0.1]} r={0.22} rTop={0.12} h={0.22} color="#f6d7a7" />
        <SoftBox size={[0.3, 0.02, 0.22]} position={[0.05, 0.77, 0.12]} color="#fffaf3" radius={0.01} />
      </Fixed>
      <Fixed position={[-5.2, 0, -4.35]} box={[0.6, 0.5, 0.6]}>
        <SoftBox size={[0.6, 0.14, 0.6]} position={[0, 0.48, 0]} color="#e8a3a0" radius={0.06} />
        <SoftBox size={[0.6, 0.55, 0.12]} position={[0, 0.8, 0.26]} color="#e8a3a0" radius={0.06} />
        <Cyl position={[0, 0, 0]} r={0.05} h={0.42} color="#c9955f" />
        <Cyl position={[0, 0, 0]} r={0.22} h={0.04} color="#c9955f" />
      </Fixed>

      {/* 책장 (서쪽 벽) */}
      <Fixed position={[-8.55, 0, -1.6]} box={[0.6, 1.7, 1.8]}>
        <SoftBox size={[0.6, 1.7, 1.8]} position={[0, 0.85, 0]} color="#e3b98f" radius={0.08} />
        {[0.12, 0.66, 1.2].map((y) => (
          <Books key={y} origin={[0.22, y, -0.75]} count={11} axis="z" />
        ))}
      </Fixed>

      <FloorLamp position={[-8.4, 0, 1.4]} shade="#f6c9c0" />
      <Plant position={[-3.65, 0, -5.3]} pot="#e3a07a" />

      {/* 침대 위 곰인형 & 슬리퍼 */}
      <PlushToy spec={gomiSpec} position={[-6.95, 0.72, 2.8]} scale={0.3} rotation={-0.35} />
      <SoftBox size={[0.22, 0.08, 0.36]} position={[-5.95, 0.05, 2.0]} rotation-y={0.2} color="#f2a6a0" radius={0.04} />
      <SoftBox size={[0.22, 0.08, 0.36]} position={[-5.62, 0.05, 2.05]} rotation-y={0.05} color="#f2a6a0" radius={0.04} />
    </group>
  )
}

function LivingRoom() {
  return (
    <group>
      <Window position={[3.8, 1.75, -5.78]} />
      <Frame position={[-2.1, 1.95, -5.82]} w={0.75} h={0.6} art="#a9cfe6" />

      {/* 전구 가랜드 (북쪽 벽) */}
      <Garland from={[1.5, 2.65, -5.7]} to={[8.7, 2.65, -5.7]} sag={0.32} bulbs={14} />

      {/* 창문 아래 장식장 */}
      <Fixed position={[3.8, 0, -5.45]} box={[2, 0.8, 0.6]}>
        <SoftBox size={[2, 0.8, 0.6]} position={[0, 0.4, 0]} color="#e3b98f" radius={0.1} />
        <SoftBox size={[0.9, 0.6, 0.05]} position={[-0.48, 0.4, 0.31]} color="#efcda6" radius={0.04} />
        <SoftBox size={[0.9, 0.6, 0.05]} position={[0.48, 0.4, 0.31]} color="#efcda6" radius={0.04} />
        <Cyl position={[-0.6, 0.8, 0]} r={0.12} h={0.3} color="#7fb3c9" />
        <Ball position={[-0.6, 1.2, 0]} r={0.16} color="#e8a3a0" />
        <Cyl position={[0.55, 0.8, 0]} r={0.07} h={0.18} color="#fbf1e3" />
        <mesh position={[0.55, 1.03, 0]} material={glowMaterial('#ffcf7a', 0.8, 2.4)}>
          <sphereGeometry args={[0.035, 10, 8]} />
        </mesh>
      </Fixed>

      {/* 안락의자 + 스탠드 */}
      <Fixed position={[-1.9, 0, 4.4]} box={[1.3, 0.9, 1.2]}>
        <SoftBox size={[1.3, 0.45, 1.15]} position={[0, 0.25, 0]} color="#e8b75a" radius={0.16} />
        <SoftBox size={[1.3, 0.85, 0.32]} position={[0, 0.65, 0.45]} color="#ddaa4c" radius={0.15} />
        <SoftBox size={[0.28, 0.55, 1.0]} position={[-0.56, 0.5, 0]} color="#ddaa4c" radius={0.13} />
        <SoftBox size={[0.28, 0.55, 1.0]} position={[0.56, 0.5, 0]} color="#ddaa4c" radius={0.13} />
      </Fixed>
      <FloorLamp position={[-2.55, 0, 2.9]} />
      <Plant position={[-2.45, 0, -5.25]} pot="#7fb3c9" />

      {/* 소파 쿠션, 담요 */}
      <SoftBox size={[0.6, 0.55, 0.22]} position={[0.95, 0.82, 4.95]} rotation-z={0.12} color="#fbf1e3" radius={0.1} />
      <SoftBox size={[0.6, 0.55, 0.22]} position={[3.05, 0.82, 4.95]} rotation-z={-0.12} color="#7fd0a0" radius={0.1} />
      <SoftBox size={[0.9, 0.06, 0.9]} position={[2.6, 0.53, 4.7]} rotation-y={0.3} color="#f6d7a7" radius={0.03} />

      {/* 테이블 위 머그컵, 쿠키 */}
      <Cyl position={[1.6, 0.45, 2.55]} r={0.09} h={0.16} color="#fbf1e3" />
      <Cyl position={[2.4, 0.45, 2.7]} r={0.09} h={0.16} color="#e8a3a0" />
      <Cyl position={[2.0, 0.45, 2.5]} r={0.22} h={0.03} color="#fbf1e3" />
      <Ball position={[1.95, 0.5, 2.5]} r={0.07} color="#c98a52" scale={[1, 0.35, 1]} />
      <Ball position={[2.08, 0.5, 2.45]} r={0.07} color="#c98a52" scale={[1, 0.35, 1]} />

      {/* 트리 밑 선물 */}
      <Gift position={[5.55, 0, -2.75]} size={0.5} rotation={0.4} />
      <Gift position={[7.55, 0, -2.85]} size={0.42} color="#5d9a6c" ribbon="#fbf1e3" rotation={-0.3} />
      <Gift position={[6.0, 0, -2.25]} size={0.34} color="#7fb6ff" ribbon="#ffd36b" rotation={0.9} />
    </group>
  )
}

function Kitchen() {
  return (
    <group>
      {/* 냉장고 */}
      <Fixed position={[8.25, 0, -1.25]} box={[1.1, 2.2, 1.0]}>
        <SoftBox size={[1.1, 2.2, 1.0]} position={[0, 1.1, 0]} color="#d7ecf2" radius={0.16} />
        <SoftBox size={[0.06, 0.04, 1.0]} position={[-0.56, 1.4, 0]} color="#b9d4de" radius={0.02} />
        <SoftBox size={[0.06, 0.5, 0.08]} position={[-0.58, 1.1, 0.36]} color="#a8c3cf" radius={0.03} />
        <SoftBox size={[0.06, 0.35, 0.08]} position={[-0.58, 1.72, 0.36]} color="#a8c3cf" radius={0.03} />
        {/* 냉장고 자석 */}
        <Ball position={[-0.57, 1.95, -0.2]} r={0.06} color="#d65a4f" scale={[0.4, 1, 1]} />
        <Ball position={[-0.57, 1.8, -0.05]} r={0.05} color="#f5d06b" scale={[0.4, 1, 1]} />
      </Fixed>

      {/* 벽 선반 + 병 */}
      <SoftBox size={[0.4, 0.08, 3.2]} position={[8.68, 2.05, 3.4]} color="#d9a877" radius={0.03} />
      {[
        ['#f5d06b', 2.1],
        ['#e8a3a0', 2.55],
        ['#7fb3c9', 3.0],
        ['#c98a52', 3.45],
        ['#7fd0a0', 3.9],
        ['#fbf1e3', 4.35],
      ].map(([c, z]) => (
        <group key={z as number}>
          <Cyl position={[8.65, 2.09, z as number]} r={0.12} h={0.3} color={c as string} />
          <Cyl position={[8.65, 2.39, z as number]} r={0.09} h={0.05} color="#a8724c" />
        </group>
      ))}

      {/* 조리대 위: 전기 포트, 볼, 도마, 주걱 통 */}
      <group position={[8.2, 1.1, 0.6]} rotation-y={Math.PI * 0.75} scale={0.62}>
        <mesh geometry={kettleBaseGeometry()} material={kettleMat} receiveShadow />
        <mesh geometry={kettleGeometry()} material={kettleMat} position-y={KETTLE_BASE_TOP} castShadow />
      </group>
      <Ball position={[8.05, 1.1, 2.6]} r={0.28} color="#fbf1e3" scale={[1, 0.55, 1]} />
      <SoftBox size={[0.55, 0.05, 0.8]} position={[8.1, 1.11, 4.0]} color="#d9a877" radius={0.02} />
      <Cyl position={[8.4, 1.08, 4.9]} r={0.12} h={0.25} color="#7fb3c9" />
      <Cyl position={[8.35, 1.33, 4.88]} r={0.02} h={0.25} color="#a8724c" />
      <Cyl position={[8.45, 1.33, 4.93]} r={0.02} h={0.22} color="#c98a52" />

      {/* 식탁 + 의자 */}
      <Fixed position={[4.6, 0, 1.0]} cyl={[0.75, 0.78]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.75, 0.75, 0.1, 32]} />
          <Felt color="#e3b98f" />
        </mesh>
        <Cyl position={[0, 0, 0]} r={0.1} h={0.68} color="#c9955f" />
        <Cyl position={[0, 0, 0]} r={0.4} h={0.05} color="#c9955f" />
        <Cyl position={[0, 0.77, 0]} r={0.33} h={0.02} color="#f6d7a7" />
      </Fixed>
      {[3.6, 5.6].map((x) => (
        <Fixed key={x} position={[x, 0, 1.0]} cyl={[0.25, 0.5]}>
          <mesh position={[0, 0.46, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.12, 24]} />
            <Felt color="#e8a3a0" />
          </mesh>
          <Cyl position={[0, 0, 0]} r={0.05} h={0.42} color="#c9955f" />
        </Fixed>
      ))}
    </group>
  )
}
