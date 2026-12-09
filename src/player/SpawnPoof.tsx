import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import { Color, Group } from 'three'
import { sdSphere, smin, smoothstep } from '../sdf/sdf'
import { createFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'
import { useGame } from '../game/store'
import { intro } from './introState'

/**
 * 💨 등장 연출: 연기 7개가 펑! 퍼지고, 한가운데서 몽숭이가 통 튀어나와요.
 * 연기는 다 퍼진 뒤 0.3초에 걸쳐 작아지며 사라져요.
 */

const PUFFS = 7
const T = {
  delay: 0.25, // 화면이 뜨고 잠깐 뒤에 시작
  spread: 0.38, // 연기가 퍼지는 시간
  popStart: 0.1, // 몽숭이가 튀어나오기 시작
  popDur: 0.42,
  fadeStart: 0.45, // 연기 사라지기 시작
  fadeDur: 0.3, // 0.3초에 걸쳐 사라짐
}
const INTRO_DURATION = T.delay + T.fadeStart + T.fadeDur

const CREAM = new Color('#fffaf2')
const SHADE = new Color('#e9e2d8')

/** 몽글몽글 구름 한 덩이 */
const puffGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let s = sdSphere(x, y, z, [0, 0, 0], 0.3)
      s = smin(s, sdSphere(x, y, z, [0.22, 0.04, 0.05], 0.22), 0.1)
      s = smin(s, sdSphere(x, y, z, [-0.2, 0.03, -0.04], 0.23), 0.1)
      s = smin(s, sdSphere(x, y, z, [0.02, 0.16, 0.1], 0.19), 0.1)
      s = smin(s, sdSphere(x, y, z, [-0.08, 0.14, -0.14], 0.17), 0.08)
      s = smin(s, sdSphere(x, y, z, [0.14, -0.1, -0.12], 0.16), 0.08)
      return s
    },
    { min: [-0.5, -0.35, -0.4], max: [0.5, 0.42, 0.42] },
    0.03,
    (_x, _y, _z, _nx, ny, _nz, out) => out.copy(SHADE).lerp(CREAM, smoothstep(-0.4, 0.6, ny)),
  ),
)

/** 연기 재질 — 맵과 같은 털뭉치 질감, 다 같이 흐려지니까 하나만 써요 */
const material = createFelt('#ffffff', { vertexColors: true, fuzz: 1.6, grain: 1.4 })
material.transparent = true
material.depthWrite = false

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t: number) => {
  const c1 = 1.9
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)

/** children(몽숭이)을 감싸서 통 튀어나오게 해요 */
export function SpawnPoof({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null)
  const target = useRef<Group>(null)
  const time = useRef(0)
  const version = useRef(intro.version)
  const puffs = useMemo(
    () =>
      Array.from({ length: PUFFS }, (_, i) => {
        const a = (i / PUFFS) * Math.PI * 2 + 0.35
        return {
          dir: [Math.cos(a), Math.sin(a)] as const,
          dist: 1.35 + (i % 3) * 0.15,
          lift: 0.55 + ((i * 5) % 3) * 0.2,
          size: 1.15 + ((i * 3) % 4) * 0.1,
          spin: (i % 2 ? 1 : -1) * (0.6 + i * 0.1),
        }
      }),
    [],
  )

  useFrame((_, delta) => {
    // 시작 화면에선 몽숭이가 아직 안 나와 있어요
    if (!useGame.getState().started) {
      target.current?.scale.setScalar(0.0001)
      if (group.current) group.current.visible = false
      return
    }
    if (version.current !== intro.version) {
      version.current = intro.version
      time.current = 0
    }
    if (!intro.playing && time.current > INTRO_DURATION) return
    // 로딩 직후 긴 프레임에도 연출이 건너뛰어지지 않게 한 프레임 최대 1/30초
    time.current += Math.min(delta, 1 / 30)
    const t = time.current - T.delay

    // 몽숭이: 0 → 살짝 커졌다가 → 1 (통!)
    const v = target.current
    if (v) {
      const p = clamp01((t - T.popStart) / T.popDur)
      const s = p <= 0 ? 0.0001 : easeOutBack(p)
      // 처음엔 납작했다가 늘어나는 말랑함
      v.scale.set(s * (1 + (1 - p) * 0.25), s * (1 - (1 - p) * 0.2), s * (1 + (1 - p) * 0.25))
      v.position.y = Math.sin(p * Math.PI) * 0.35
    }

    // 연기 7개
    const spread = easeOutCubic(clamp01(t / T.spread))
    const fade = clamp01((t - T.fadeStart) / T.fadeDur)
    const g = group.current
    if (g) {
      g.children.forEach((child, i) => {
        const pf = puffs[i]
        const r = 0.15 + pf.dist * spread
        child.position.set(pf.dir[0] * r, pf.lift * spread + 0.45, pf.dir[1] * r)
        const grow = 0.35 + 0.65 * spread
        const s = pf.size * grow * (1 - easeOutCubic(fade))
        child.scale.setScalar(Math.max(s, 0.0001))
        child.rotation.y = pf.spin * spread
      })
      material.opacity = 1 - fade * 0.6
      g.visible = fade < 1
    }

    if (time.current >= INTRO_DURATION) {
      intro.playing = false
      if (v) {
        v.scale.set(1, 1, 1)
        v.position.y = 0
      }
    }
  })

  return (
    <>
      <group ref={target} scale={0.0001}>
        {children}
      </group>
      <group ref={group}>
        {puffs.map((_, i) => (
          <mesh key={i} geometry={puffGeometry()} material={material} scale={0.0001} />
        ))}
      </group>
    </>
  )
}
