import type { RefObject } from 'react'
import { Character, type MotionState } from '../characters/Character'
import { monsoongSpec } from '../characters/monsoong'

export type { MotionState }

/** 🐵 주인공 몽숭이 */
export function Monsoong({ motion }: { motion: RefObject<MotionState> }) {
  return <Character spec={monsoongSpec} motion={motion} />
}
