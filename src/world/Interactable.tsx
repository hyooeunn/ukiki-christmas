import { Html } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { isUiOpen, useGame } from '../game/store'

type Props = {
  id: string
  label: string
  position: [number, number, number]
  /** 이 거리 안에 들어오면 E 말풍선이 떠요 */
  radius?: number
  /** 말풍선 높이 */
  bubbleHeight?: number
  onInteract: () => void
}

/**
 * 가까이 가면 머리 위에 [E] 말풍선이 뜨는 상호작용 지점.
 * 실제 판정은 Player가 매 프레임 가장 가까운 것을 골라 focusId로 저장해요.
 */
export function Interactable({
  id,
  label,
  position,
  radius = 1.6,
  bubbleHeight = 2.2,
  onInteract,
}: Props) {
  const register = useGame((s) => s.register)
  const unregister = useGame((s) => s.unregister)
  // 패널을 보는 동안은 말풍선을 숨겨요
  const focused = useGame((s) => s.focusId === id && !isUiOpen(s))

  // 콜백이 바뀌어도 다시 등록하지 않도록 ref로 들고 있기
  const handler = useRef(onInteract)
  useEffect(() => {
    handler.current = onInteract
  }, [onInteract])

  const [x, y, z] = position
  useEffect(() => {
    register({ id, label, position: [x, y, z], radius, onInteract: () => handler.current() })
    return () => unregister(id)
  }, [id, label, x, y, z, radius, register, unregister])

  if (!focused) return null
  return (
    <Html position={[x, y + bubbleHeight, z]} center zIndexRange={[10, 0]}>
      <div className="felt bubble">
        <span className="key">E</span>
        {label}
      </div>
    </Html>
  )
}
