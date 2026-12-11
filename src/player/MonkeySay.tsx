import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { useGame } from '../game/store'
import { playerPos } from './playerPos'

/**
 * 말풍선 모양 (픽셀 단위): 둥근 몸통 아래 가운데에서 꼬리가 스르르 이어져 내려와요.
 * 꼬리 높이 TAIL만큼 아래가 비어 있어요.
 */
const TAIL = 12
function bubblePath(w: number, h: number) {
  const r = 18
  const b = h - TAIL
  const c = w / 2
  return [
    `M${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${b - r} Q${w} ${b} ${w - r} ${b}`,
    // 꼬리: 몸통에서 오목하게 이어져 둥근 끝으로
    `H${c + 14} C${c + 7} ${b} ${c + 4} ${b + 4} ${c + 2.5} ${b + 8} Q${c} ${h + 1} ${c - 2.5} ${b + 8} C${c - 4} ${b + 4} ${c - 7} ${b} ${c - 14} ${b}`,
    `H${r} Q0 ${b} 0 ${b - r} V${r} Q0 0 ${r} 0 Z`,
  ].join(' ')
}

/** 💭 몽숭이 머리 위에 뜨는 혼잣말 말풍선 */
export function MonkeySay() {
  const line = useGame((s) => s.monkeyLine)
  const group = useRef<Group>(null)
  useFrame(() => group.current?.position.set(playerPos.x, 2.15, playerPos.z))
  return (
    <group ref={group}>
      {line && (
        <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <Bubble key={line.id} text={line.text} />
        </Html>
      )}
    </group>
  )
}

/** 글자 크기를 재서 그 크기에 꼭 맞는 말풍선 한 장을 그려요 (몸통·꼬리 한 덩어리) */
export function Bubble({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<[number, number] | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (el) setSize([el.offsetWidth, el.offsetHeight])
  }, [text])
  return (
    <div ref={ref} className="monkey-say">
      {size && (
        <svg className="say-bg" width={size[0]} height={size[1]} viewBox={`0 0 ${size[0]} ${size[1]}`} aria-hidden>
          <path d={bubblePath(size[0], size[1])} />
        </svg>
      )}
      <span className="say-text">{text}</span>
    </div>
  )
}

/** 🗨️ 친구·점원 머리 위 말풍선 */
export function NpcSay() {
  const line = useGame((s) => s.npcLine)
  if (!line) return null
  return (
    <group position={line.at}>
      <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        <Bubble key={line.id} text={line.text} />
      </Html>
    </group>
  )
}
