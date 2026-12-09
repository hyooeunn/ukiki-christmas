import { RoundedBox } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { getFelt, type FeltOptions } from './felt'

type FeltProps = { color: string } & FeltOptions

/** 메쉬 안에 넣는 펠트 재질: <mesh><planeGeometry /><Felt color="#fff" /></mesh> */
export function Felt({ color, ...options }: FeltProps) {
  return <primitive object={getFelt(color, options)} attach="material" />
}

type SoftBoxProps = Omit<ThreeElements['group'], 'children'> & {
  size: [number, number, number]
  color: string
  /** 모서리 둥글기 (기본: 가장 짧은 변의 30%) */
  radius?: number
  fuzz?: number
}

/** 모서리가 둥근 쿠션 상자 — 벽, 가구, 진열대 */
export function SoftBox({ size, color, radius, fuzz, ...props }: SoftBoxProps) {
  const r = radius ?? Math.min(...size) * 0.3
  return (
    <group {...props}>
      <RoundedBox args={size} radius={Math.min(r, Math.min(...size) / 2 - 0.001)} smoothness={4} castShadow receiveShadow>
        <Felt color={color} fuzz={fuzz} />
      </RoundedBox>
    </group>
  )
}
