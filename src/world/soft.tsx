import type { ThreeElements } from '@react-three/fiber'
import { getFelt, type FeltOptions } from './felt'
import { roundedBox } from './geometry'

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
      {/* 같은 크기끼리는 모양을 나눠 써요. 작은 상자는 그림자를 안 드리워서 가볍게 */}
      <mesh geometry={roundedBox(size[0], size[1], size[2], Math.min(r, Math.min(...size) / 2 - 0.001))} castShadow={Math.max(...size) > 0.5} receiveShadow>
        <Felt color={color} fuzz={fuzz} />
      </mesh>
    </group>
  )
}
