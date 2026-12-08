import type { KeyboardControlsEntry } from '@react-three/drei'

export const Controls = {
  forward: 'forward',
  back: 'back',
  left: 'left',
  right: 'right',
  run: 'run',
  interact: 'interact',
} as const

export type ControlName = (typeof Controls)[keyof typeof Controls]

// event.code 기준이라 한글 입력 상태에서도 WASD가 그대로 동작해요.
export const keyMap: KeyboardControlsEntry<ControlName>[] = [
  { name: Controls.forward, keys: ['KeyW', 'ArrowUp'] },
  { name: Controls.back, keys: ['KeyS', 'ArrowDown'] },
  { name: Controls.left, keys: ['KeyA', 'ArrowLeft'] },
  { name: Controls.right, keys: ['KeyD', 'ArrowRight'] },
  { name: Controls.run, keys: ['ShiftLeft', 'ShiftRight'] },
  { name: Controls.interact, keys: ['KeyE'] },
]
