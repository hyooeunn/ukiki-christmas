import type { BufferGeometry } from 'three'
import { getCharacterGeometry, type CharacterSpec } from '../characters/chibi'
import { clerkSpec, FRIENDS } from '../characters/friends'
import { monsoongSpec } from '../characters/monsoong'
import type { SnowDeco } from '../game/snowman'
import { snowmanGeometry } from '../snowman/snowmanSdf'
import { giftGeometry } from '../world/giftShape'
import { plainPineGeometry, snowPineGeometry } from '../world/pineShape'

/**
 * 무거운 SDF 메쉬 목록 — 일꾼(Web Worker)이 뒤에서 빚고, 화면은 안 멈춰요.
 * 같은 파일을 메인 스레드도 써서, 일꾼이 없으면 그냥 바로 빚어요.
 */
export const CHAR_SPECS: Record<string, CharacterSpec> = { monsoong: monsoongSpec, ...FRIENDS, clerk: clerkSpec }

export const GEOM_JOBS = {
  char: (id: string) => getCharacterGeometry(CHAR_SPECS[id]),
  gift: (color: string, ribbon: string) => giftGeometry(color, ribbon),
  plainPine: () => plainPineGeometry(),
  snowPine: () => snowPineGeometry(),
  snowman: (base: number, head: number | null, deco: SnowDeco | null, cell: number) => snowmanGeometry(base, head, deco, cell),
} satisfies Record<string, (...args: never[]) => BufferGeometry>

export type GeomKind = keyof typeof GEOM_JOBS
export type GeomArgs<K extends GeomKind> = Parameters<(typeof GEOM_JOBS)[K]>
