import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Color, Vector3, type DirectionalLight, type Group, type HemisphereLight, type Mesh } from 'three'
import { useGame } from '../game/store'
import { emptyTree, LIGHT_LENGTH, ORNAMENT_COLORS, ORNAMENT_STOCK, TREE_TOP, type Ornament } from '../game/tree'
import { ropeLength } from '../game/cake'
import { Felt } from '../world/soft'
import { TreeBody } from '../world/plushProps'
import { TopStar, TreeDecor } from './TreeDecor'
import { sfx } from '../audio/sound'
import { ORNAMENT_R, setTreeGlow } from './treeShapes'

/**
 * 🎄 트리 꾸미기
 * ① 전구: 누른 채 트리 위를 쓱 그으면 전구 줄이 감겨요
 * ② 오너먼트: 색을 골라 콕 달기
 * ③ 별: 꼭대기에 꽂기
 * ④ 점등: 불을 끄고 스위치 딸깍!
 */

type Stage = 'lights' | 'ornaments' | 'star' | 'lightup'

const STEPS: { id: Stage; label: string; emoji: string }[] = [
  { id: 'lights', label: '전구', emoji: '💡' },
  { id: 'ornaments', label: '오너먼트', emoji: '🔴' },
  { id: 'star', label: '별', emoji: '⭐' },
  { id: 'lightup', label: '점등', emoji: '✨' },
]

const CAM: Record<Stage, { pos: [number, number, number]; look: [number, number, number] }> = {
  lights: { pos: [0, 2.1, 5.2], look: [0, 1.75, 0] },
  ornaments: { pos: [0, 2.0, 4.6], look: [0, 1.7, 0] },
  star: { pos: [0, 3.2, 2.9], look: [0, 2.85, 0] },
  lightup: { pos: [0, 1.9, 5.9], look: [0, 1.75, 0] },
}

export function TreeGame() {
  const open = useGame((s) => s.treeOpen)
  if (!open) return null
  return <TreeSession />
}

function TreeSession() {
  const inventory = useGame((s) => s.inventory)
  const base = useGame((s) => s.tree) ?? emptyTree()
  const closeTree = useGame((s) => s.closeTree)
  const finishTree = useGame((s) => s.finishTree)
  const showToast = useGame((s) => s.showToast)

  const hasLights = inventory.includes('lights')
  const hasOrnaments = inventory.includes('ornaments')
  const hasStar = inventory.includes('star')
  const steps = useMemo(
    () =>
      STEPS.filter((s) =>
        s.id === 'lights'
          ? hasLights
          : s.id === 'ornaments'
            ? hasOrnaments
            : s.id === 'star'
              ? hasStar
              : hasLights || hasStar || base.strands.length > 0 || base.star,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hasLights, hasOrnaments, hasStar],
  )

  const [stage, setStage] = useState<Stage>(steps[0]?.id ?? 'lightup')
  const [strands, setStrands] = useState<number[][]>(base.strands)
  const [ornaments, setOrnaments] = useState<Ornament[]>(base.ornaments)
  const [star, setStar] = useState(base.star)
  const [color, setColor] = useState<string>(ORNAMENT_COLORS[0])
  const [angle, setAngle] = useState(0)
  const [lit, setLit] = useState(false)

  const baseStrands = base.strands.length
  const baseOrnaments = base.ornaments.length
  const usedLength = strands.slice(baseStrands).reduce((a, s) => a + ropeLength(s), 0)
  const lengthLeft = Math.max(0, LIGHT_LENGTH - usedLength)
  const ornamentsLeft = ORNAMENT_STOCK - (ornaments.length - baseOrnaments)

  const goNext = () => {
    const i = steps.findIndex((s) => s.id === stage)
    const next = steps[i + 1]
    if (next) setStage(next.id)
    else finish()
  }
  const finish = () => {
    finishTree({ strands, ornaments, star })
    setTimeout(() => showToast('🎄 트리 완성! 스위치로 켜고 끌 수 있어. 7시에 친구들이 와!'), 300)
  }
  const undo = () => {
    if (stage === 'lights' && strands.length > baseStrands) setStrands((l) => l.slice(0, -1))
    if (stage === 'ornaments' && ornaments.length > baseOrnaments) setOrnaments((l) => l.slice(0, -1))
  }
  const placeStar = () => {
    if (stage === 'star' && !star) {
      sfx.sparkle()
      setStar(true)
    }
  }

  const canNext = stage === 'star' ? star : stage === 'lightup' ? lit : true
  // E = 오른쪽(위에서 봤을 때 시계 방향)으로 돌기
  const rotate = (d: number) => setAngle((a) => a - d)

  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keyRef.current = (e) => {
      if (e.code === 'Escape') closeTree()
      if (e.code === 'KeyQ') rotate(-Math.PI / 4)
      if (e.code === 'KeyE') rotate(Math.PI / 4)
      if (e.code === 'Space') {
        e.preventDefault()
        if (stage === 'star') placeStar()
        if (stage === 'lightup') setLit((l) => !l)
      }
      if (e.code === 'Enter' && canNext) goNext()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const stepIndex = steps.findIndex((s) => s.id === stage)

  return (
    <div className="cake-overlay">
      <div className="felt cake-frame">
        <header className="cake-head">
          <span className="cake-title">🎄 트리 꾸미기</span>
          <ol className="cake-steps">
            {steps.map((s, i) => (
              <li key={s.id} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''}>
                <span className="dot">{i < stepIndex ? '✓' : s.emoji}</span>
                {s.label}
              </li>
            ))}
          </ol>
          <button className="cake-close" onClick={closeTree} aria-label="닫기">
            ✕
          </button>
        </header>

        <div className="cake-stage">
          <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 34, position: CAM.lights.pos }} resize={{ offsetSize: true }}>
            <TreeScene
              stage={stage}
              angle={angle}
              lit={lit}
              tree={{ strands, ornaments, star }}
              color={color}
              canDraw={lengthLeft > 0}
              canHang={ornamentsLeft > 0}
              onStrand={(pt, start) =>
                setStrands((l) => (start ? [...l, [...pt]] : [...l.slice(0, -1), [...l[l.length - 1], ...pt]]))
              }
              onHang={(o) => {
                sfx.pickup()
                setOrnaments((l) => [...l, o])
              }}
              onStar={placeStar}
            />
          </Canvas>
          {stage === 'star' && star && <div className="felt grade-bubble">꼭대기에 별 반짝! ⭐</div>}
          {stage === 'lightup' && lit && <div className="felt grade-bubble">우와… 반짝반짝해 ✨</div>}
        </div>

        <footer className="cake-foot">
          {stage === 'lights' && (
            <>
              <p className="cake-tip">
                <b>누른 채 트리 위를 쓱 그어서</b> 전구 줄을 감아 줘. 뒤쪽은 <kbd>Q</kbd>
                <kbd>E</kbd>로 돌려서!
              </p>
              <Gauge value={lengthLeft / LIGHT_LENGTH} label={`전구 줄 ${Math.round((lengthLeft / LIGHT_LENGTH) * 100)}%`} />
            </>
          )}
          {stage === 'ornaments' && (
            <>
              <div className="ornament-palette">
                {ORNAMENT_COLORS.map((c) => (
                  <button key={c} className={`ornament-swatch${color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label="색 고르기" />
                ))}
              </div>
              <p className="cake-tip">
                트리를 <b>콕</b> 눌러서 달아 줘 · 남은 공 <b>{ornamentsLeft}</b>개
              </p>
            </>
          )}
          {stage === 'star' && (
            <p className="cake-tip">
              🐥 “별 없는 트리는 트리가 아니야 삐약!” — <b>꼭대기를 눌러서</b> 별을 꽂아 줘 (<kbd>Space</kbd>)
            </p>
          )}
          {stage === 'lightup' && (
            <>
              <p className="cake-tip">방 불을 껐어. 이제 트리 스위치를 켜 볼까?</p>
              <button className={`felt cake-btn${lit ? ' soft' : ''}`} onClick={() => setLit((l) => !l)}>
                💡 {lit ? '끄기' : '스위치 켜기'} <kbd>Space</kbd>
              </button>
            </>
          )}
          {(stage === 'lights' || stage === 'ornaments' || stage === 'star') && (
            <div className="topping-tools">
              <button className="felt cake-btn soft mini" onClick={() => rotate(-Math.PI / 4)}>
                ⟲ <kbd>Q</kbd>
              </button>
              <button className="felt cake-btn soft mini" onClick={() => rotate(Math.PI / 4)}>
                ⟳ <kbd>E</kbd>
              </button>
              {stage !== 'star' && (
                <button
                  className="felt cake-btn soft mini"
                  onClick={undo}
                  disabled={stage === 'lights' ? strands.length <= baseStrands : ornaments.length <= baseOrnaments}
                >
                  ↩
                </button>
              )}
            </div>
          )}
          <button className="felt cake-btn go" onClick={goNext} disabled={!canNext}>
            {stepIndex === steps.length - 1 ? '완성! 🎄' : '다음 →'} <kbd>Enter</kbd>
          </button>
        </footer>
      </div>
    </div>
  )
}

function Gauge({ value, label }: { value: number; label: string }) {
  return (
    <div className="gauge">
      <div className="gauge-fill" style={{ width: `${Math.min(value, 1) * 100}%` }} />
      <span>{label}</span>
    </div>
  )
}

// ───────────────────────────────── 장면
const DAY_BG = new Color('#f7e9da')
const NIGHT_BG = new Color('#1f2540')
const local = new Vector3()
/** 장면 배경 (점등 때 밤하늘색으로) */
const bgColor = new Color(DAY_BG)

function TreeScene({
  stage,
  angle,
  lit,
  tree,
  color,
  canDraw,
  canHang,
  onStrand,
  onHang,
  onStar,
}: {
  stage: Stage
  angle: number
  lit: boolean
  tree: { strands: number[][]; ornaments: Ornament[]; star: boolean }
  color: string
  canDraw: boolean
  canHang: boolean
  onStrand: (pt: [number, number, number], start: boolean) => void
  onHang: (o: Ornament) => void
  onStar: () => void
}) {
  const { camera } = useThree()
  const spin = useRef<Group>(null)
  const look = useRef(new Vector3(...CAM.lights.look))
  const hemi = useRef<HemisphereLight>(null)
  const sun = useRef<DirectionalLight>(null)
  const night = useRef(0)
  const glow = useRef(0)
  const drawing = useRef<[number, number, number] | null>(null)
  const ghost = useRef<Group>(null)
  const target = useRef<Mesh>(null)
  const dropT = useRef(tree.star ? 1 : 0)
  const starGroup = useRef<Group>(null)

  // 손 떼면 줄 끝
  useEffect(() => {
    const up = () => (drawing.current = null)
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const k = 1 - Math.exp(-4 * dt)
    camera.position.lerp(local.set(...CAM[stage].pos), k)
    look.current.lerp(local.set(...CAM[stage].look), k)
    camera.lookAt(look.current)
    if (spin.current) spin.current.rotation.y += (angle - spin.current.rotation.y) * (1 - Math.exp(-6 * dt))

    // 점등 단계: 방이 어두워지고, 켜면 반짝
    night.current += ((stage === 'lightup' ? 1 : 0) - night.current) * k
    glow.current += ((stage === 'lightup' ? (lit ? 1.4 : 0) : 0.35) - glow.current) * (1 - Math.exp(-5 * dt))
    bgColor.copy(DAY_BG).lerp(NIGHT_BG, night.current)
    if (hemi.current) hemi.current.intensity = 1.4 - night.current * 1.15
    if (sun.current) sun.current.intensity = 2 - night.current * 1.8
    setTreeGlow(glow.current, state.clock.elapsedTime)

    if (ghost.current) {
      ghost.current.visible = stage === 'star' && !tree.star
      ghost.current.position.y = TREE_TOP + 0.55 + Math.sin(state.clock.elapsedTime * 3) * 0.06
    }
    if (target.current) {
      target.current.visible = stage === 'star' && !tree.star
      target.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 4) * 0.08)
    }
    if (tree.star) dropT.current = Math.min(1, dropT.current + dt * 2.5)
    // 별이 위에서 쏙 내려와 꽂혀요
    if (starGroup.current) starGroup.current.position.y = (1 - easeOutBack(dropT.current)) * 0.6
  })

  const toLocal = (e: ThreeEvent<PointerEvent>) => {
    local.copy(e.point)
    spin.current?.worldToLocal(local)
    // 가지 바깥으로 살짝 띄워요
    const r = Math.hypot(local.x, local.z) || 1
    return { x: local.x, y: local.y, z: local.z, ox: local.x / r, oz: local.z / r }
  }

  const pine = {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      const p = toLocal(e)
      if (stage === 'lights' && canDraw) {
        const pt: [number, number, number] = [p.x + p.ox * 0.03, p.y, p.z + p.oz * 0.03]
        drawing.current = pt
        onStrand(pt, true)
      }
      if (stage === 'ornaments' && canHang) {
        onHang({ x: p.x + p.ox * ORNAMENT_R * 0.9, y: p.y - 0.05, z: p.z + p.oz * ORNAMENT_R * 0.9, color })
      }
      if (stage === 'star' && p.y > TREE_TOP - 0.7) onStar()
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      const last = drawing.current
      if (stage !== 'lights' || !last || !canDraw) return
      e.stopPropagation()
      const p = toLocal(e)
      const pt: [number, number, number] = [p.x + p.ox * 0.03, p.y, p.z + p.oz * 0.03]
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1], pt[2] - last[2]) < 0.06) return
      drawing.current = pt
      onStrand(pt, false)
    },
  }

  return (
    <>
      <primitive object={bgColor} attach="background" />
      <hemisphereLight ref={hemi} args={['#fff6ec', '#e2cdb8', 1.4]} />
      <directionalLight ref={sun} castShadow position={[2, 5, 4]} intensity={2} color="#fff1dc" shadow-mapSize={[1024, 1024]} shadow-radius={5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} color="#ffe9e0" />
      <pointLight position={[0, 1.8, 1.4]} color="#ffcf8a" intensity={lit && stage === 'lightup' ? 5 : 0} distance={5} decay={1.4} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <Felt color="#d8a878" />
      </mesh>
      <group ref={spin}>
        <TreeBody pine={pine} />
        <TreeDecor tree={{ ...tree, star: false }} />
        {tree.star && (
          <group ref={starGroup}>
            <TopStar />
          </group>
        )}
      </group>
      {/* 별 꽂을 자리 */}
      <group ref={ghost} position={[0, TREE_TOP + 0.55, 0]}>
        <TopStar y={0} />
      </group>
      <mesh ref={target} position={[0, TREE_TOP - 0.1, 0.35]} onPointerDown={onStar}>
        <ringGeometry args={[0.22, 0.28, 32]} />
        <meshBasicMaterial color="#f2c14e" transparent opacity={0.8} depthWrite={false} />
      </mesh>
    </>
  )
}

function easeOutBack(t: number) {
  const c = 1.7
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2)
}
