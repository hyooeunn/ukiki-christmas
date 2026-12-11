import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Vector3, type Group } from 'three'
import { useGame } from '../game/store'
import {
  emptyDeco,
  FIND_INFO,
  PART_FROM,
  PART_STOCK,
  SCARF_COLORS,
  snowmanLayout,
  type SnowPart,
  type SnowPartKind,
} from '../game/snowman'
import { Felt } from '../world/soft'
import { sfx } from '../audio/sound'
import { PartModel, SnowmanModel } from './SnowmanModel'

/**
 * ⛄ 눈사람 꾸미기
 * 찾아 온 장식을 골라서 몸을 콕 — 당근 코, 단추 눈·입·배, 나뭇가지 팔.
 * 목도리·털모자는 눌러서 씌우기.
 */

const PART_LABEL: Record<SnowPartKind, { name: string; emoji: string }> = {
  carrot: { name: '당근', emoji: '🥕' },
  coal: { name: '단추', emoji: '⚫' },
  branch: { name: '가지', emoji: '🌿' },
}

export function SnowmanGame() {
  const open = useGame((s) => s.snowmanOpen)
  if (!open) return null
  return <SnowmanSession />
}

function SnowmanSession() {
  const snowman = useGame((s) => s.snowman)
  const finds = useGame((s) => s.snowFinds)
  const close = useGame((s) => s.closeSnowman)
  const finish = useGame((s) => s.finishSnowman)
  const showToast = useGame((s) => s.showToast)
  const base = snowman.base ?? 0.6
  const head = snowman.head ?? 0.4

  const start = snowman.deco ?? emptyDeco()
  const [parts, setParts] = useState<SnowPart[]>(start.parts)
  const [scarf, setScarf] = useState<string | null>(start.scarf)
  const [hat, setHat] = useState(start.hat)
  const kinds = (Object.keys(PART_FROM) as SnowPartKind[]).filter((k) => finds.includes(PART_FROM[k]))
  const [selected, setSelected] = useState<SnowPartKind | null>(kinds[0] ?? null)
  const [angle, setAngle] = useState(0)

  const used = (k: SnowPartKind) => parts.filter((p) => p.kind === k).length
  const canPlace = selected !== null && used(selected) < PART_STOCK[selected]

  const done = () => {
    finish({ parts, scarf, hat })
    setTimeout(() => showToast('⛄ 귀여운 눈사람 완성! 친구들이 보면 좋아하겠다'), 300)
  }

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keyRef.current = (e) => {
      if (e.code === 'Escape') close()
      if (e.code === 'KeyQ') setAngle((a) => a + Math.PI / 4)
      if (e.code === 'KeyE') setAngle((a) => a - Math.PI / 4)
      if (e.code === 'Enter') done()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="cake-overlay">
      <div className="felt cake-frame">
        <header className="cake-head">
          <span className="cake-title">⛄ 눈사람 꾸미기</span>
          <span className="snow-finds">
            {finds.map((f) => (
              <span key={f} className="felt find-chip">
                {FIND_INFO[f].emoji} {FIND_INFO[f].name}
              </span>
            ))}
          </span>
          <button className="cake-close" onClick={close} aria-label="닫기">
            ✕
          </button>
        </header>

        <div className="cake-stage">
          <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ fov: 34, position: [0, 1.4, 3.6] }} resize={{ offsetSize: true }}>
            <SnowScene
              base={base}
              head={head}
              parts={parts}
              scarf={scarf}
              hat={hat}
              angle={angle}
              selected={canPlace ? selected : null}
              onPlace={(p) => {
                sfx.pickup()
                setParts((l) => [...l, p])
              }}
            />
          </Canvas>
        </div>

        <footer className="cake-foot">
          <div className="topping-tray snow-tray">
            {kinds.map((k) => (
              <button key={k} className={`felt topping-btn${selected === k ? ' on' : ''}`} onClick={() => setSelected(k)} disabled={used(k) >= PART_STOCK[k]}>
                <span className="emoji-icon">{PART_LABEL[k].emoji}</span>
                <span>{PART_LABEL[k].name}</span>
                <b>{PART_STOCK[k] - used(k)}</b>
              </button>
            ))}
            {finds.includes('scarf') && (
              <div className="ornament-palette">
                {SCARF_COLORS.map((c) => (
                  <button key={c} className={`ornament-swatch${scarf === c ? ' on' : ''}`} style={{ background: c }} onClick={() => setScarf(scarf === c ? null : c)} aria-label="목도리 색" />
                ))}
              </div>
            )}
            {finds.includes('hat') && (
              <button className={`felt cake-btn soft mini${hat ? ' on' : ''}`} onClick={() => setHat((h) => !h)}>
                🧶 {hat ? '모자 벗기' : '모자 씌우기'}
              </button>
            )}
            <div className="topping-tools">
              <button className="felt cake-btn soft mini" onClick={() => setAngle((a) => a + Math.PI / 4)}>
                ⟲ <kbd>Q</kbd>
              </button>
              <button className="felt cake-btn soft mini" onClick={() => setAngle((a) => a - Math.PI / 4)}>
                ⟳ <kbd>E</kbd>
              </button>
              <button className="felt cake-btn soft mini" onClick={() => setParts((l) => l.slice(0, -1))} disabled={parts.length === 0}>
                ↩
              </button>
            </div>
          </div>
          <button className="felt cake-btn go" onClick={done}>
            완성! ⛄ <kbd>Enter</kbd>
          </button>
        </footer>
      </div>
    </div>
  )
}

const local = new Vector3()
const look = new Vector3()

function SnowScene({
  base,
  head,
  parts,
  scarf,
  hat,
  angle,
  selected,
  onPlace,
}: {
  base: number
  head: number
  parts: SnowPart[]
  scarf: string | null
  hat: boolean
  angle: number
  selected: SnowPartKind | null
  onPlace: (p: SnowPart) => void
}) {
  const spin = useRef<Group>(null)
  const { camera } = useThree()
  const [hover, setHover] = useState<SnowPart | null>(null)
  const L = snowmanLayout(base, head)

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-5 * Math.min(dt, 0.1))
    camera.position.lerp(local.set(0, L.top * 0.62 + 0.25, L.top * 1.15 + 1.4), k)
    look.lerp(local.set(0, L.top * 0.55, 0), k)
    camera.lookAt(look)
    if (spin.current) spin.current.rotation.y += (angle - spin.current.rotation.y) * k * 1.4
  })

  /** 찍은 자리 → 몸에서 바깥 방향 (머리·몸통 중 가까운 쪽 중심 기준) */
  const toPart = (e: ThreeEvent<PointerEvent>): SnowPart | null => {
    if (!selected || !spin.current) return null
    local.copy(e.point)
    spin.current.worldToLocal(local)
    const cy = Math.abs(local.y - L.headY) < Math.abs(local.y - L.baseY) ? L.headY : L.baseY
    const dir = new Vector3(local.x, local.y - cy, local.z).normalize()
    // 팔은 살짝 위로 뻗게
    if (selected === 'branch') dir.y += 0.45
    dir.normalize()
    return { kind: selected, x: local.x, y: local.y, z: local.z, dx: dir.x, dy: dir.y, dz: dir.z, spin: selected === 'coal' ? Math.random() * Math.PI : 0 }
  }

  return (
    <>
      <color attach="background" args={['#dfeaf3']} />
      <hemisphereLight args={['#ffffff', '#c9d6e2', 1.4]} />
      <directionalLight castShadow position={[2, 5, 4]} intensity={2} color="#fff6ec" shadow-mapSize={[1024, 1024]} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <Felt color="#f4f7fa" fuzz={1} />
      </mesh>
      <group ref={spin}>
        <SnowmanModel
          cell={0.02}
          base={base}
          head={head}
          deco={{ parts, scarf, hat }}
          bodyProps={{
            onPointerMove: (e) => {
              e.stopPropagation()
              setHover(toPart(e))
            },
            onPointerLeave: () => setHover(null),
            onPointerDown: (e) => {
              e.stopPropagation()
              const p = toPart(e)
              if (p) onPlace(p)
            },
          }}
        />
        {/* 놓기 전에 미리 보기 */}
        {hover && <PartModel part={hover} />}
      </group>
    </>
  )
}
