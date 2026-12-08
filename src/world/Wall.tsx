import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { ToonBox } from './toon'

export const WALL_HEIGHT = 3
export const WALL_THICK = 0.3
const CUTAWAY_HEIGHT = 0.6

type Props = {
  /** 바닥 기준 중심 [x, z] */
  at: [number, number]
  /** 가로(x) 길이, 세로(z) 길이 */
  size: [number, number]
  color?: string
  /**
   * 카메라 쪽 벽은 낮게 잘라서 보여줘요 (심즈 방식).
   * 충돌은 원래 높이 그대로라 밖으로 빠져나가진 않아요.
   */
  cutaway?: boolean
}

export function Wall({ at, size, color = '#f4e6d4', cutaway = false }: Props) {
  const [x, z] = at
  const [w, d] = size
  const visibleH = cutaway ? CUTAWAY_HEIGHT : WALL_HEIGHT
  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider args={[w / 2, WALL_HEIGHT / 2, d / 2]} position={[0, WALL_HEIGHT / 2, 0]} />
      <ToonBox size={[w, visibleH, d]} position={[0, visibleH / 2, 0]} color={color} />
    </RigidBody>
  )
}

type SolidProps = {
  position: [number, number, number]
  size: [number, number, number]
  color: string
  outline?: boolean
}

/** 충돌이 있는 가구용 상자. position은 바닥 중심 기준 */
export function Solid({ position, size, color, outline }: SolidProps) {
  const [x, y, z] = position
  return (
    <RigidBody type="fixed" colliders={false} position={[x, y, z]}>
      <CuboidCollider args={[size[0] / 2, size[1] / 2, size[2] / 2]} position={[0, size[1] / 2, 0]} />
      <ToonBox size={size} position={[0, size[1] / 2, 0]} color={color} outline={outline} />
    </RigidBody>
  )
}
