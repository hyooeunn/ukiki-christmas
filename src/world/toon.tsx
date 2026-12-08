import { Outlines } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { OUTLINE_COLOR, toonGradient } from './toonStyle'

type ToonProps = { color: string; transparent?: boolean; opacity?: number }

export function ToonMaterial({ color, transparent, opacity }: ToonProps) {
  return (
    <meshToonMaterial
      color={color}
      gradientMap={toonGradient}
      transparent={transparent}
      opacity={opacity}
    />
  )
}

type ToonBoxProps = ThreeElements['mesh'] & {
  size: [number, number, number]
  color: string
  outline?: boolean
}

/** 그레이박스 단계에서 쓰는 툰 상자. 나중에 모델로 교체 */
export function ToonBox({ size, color, outline = true, ...props }: ToonBoxProps) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <ToonMaterial color={color} />
      {outline && <Outlines thickness={0.03} color={OUTLINE_COLOR} />}
    </mesh>
  )
}
