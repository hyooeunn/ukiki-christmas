import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Vector3 } from 'three'
import {
  BAKE_ZONES,
  bakeGrade,
  CREAM_SLOTS,
  creamUsed,
  PIPE_CREAM,
  TOPPING_IDS,
  TOPPING_STOCK,
  type BakeGrade,
  type Dollop,
  type Topping,
  type ToppingId,
} from '../game/cake'
import { ITEMS } from '../game/items'
import { useGame } from '../game/store'
import { createFelt } from '../world/felt'
import { Felt } from '../world/soft'
import { CakeModel } from './CakeModel'
import { FrostScene, PipeScene, TopScene, type PipeMode } from './DecorateScenes'
import { bowlGeometry, ovenGeometry, whiskGeometry } from './kitchenProps'
import { makeWashFruits, STRAWBERRY_COUNT, type CutState } from './prep'
import { CutScene, WashScene } from './PrepScene'
import { sfx } from '../audio/sound'
import { usePointerDown } from './usePointerDown'

/**
 * 🍰 케이크 만들기 미니게임
 * ① 반죽 젓기 → ② 굽기 → ③ 과일 손질(씻기·꼭지 따기·반 자르기)
 * → ④ 크림 바르기 → ⑤ 크림 짜기 → ⑥ 토핑 (돌리고 눕혀서) → 식탁으로!
 */

type Stage = 'mix' | 'bake' | 'prep' | 'frost' | 'pipe' | 'top'

const STEPS: { id: Stage; label: string; emoji: string }[] = [
  { id: 'mix', label: '반죽', emoji: '🥣' },
  { id: 'bake', label: '굽기', emoji: '🔥' },
  { id: 'prep', label: '손질', emoji: '🔪' },
  { id: 'frost', label: '바르기', emoji: '🍦' },
  { id: 'pipe', label: '짜기', emoji: '🧁' },
  { id: 'top', label: '토핑', emoji: '🍓' },
]

const MIX_TURNS = 4
const BAKE_SECONDS = 7
/** 겉면을 이만큼 덮어야 크림 짜기로 넘어가요 */
const FROST_GOAL = 0.8

const GRADE_TEXT: Record<BakeGrade, string> = {
  raw: '앗, 아직 덜 익었어…',
  good: '적당히 잘 구워졌어!',
  perfect: '노릇노릇 완벽해! ✨',
  burnt: '앗… 살짝 탔다',
}

export function CakeGame() {
  const open = useGame((s) => s.cakeOpen)
  if (!open) return null
  return <CakeSession />
}

function CakeSession() {
  const inventory = useGame((s) => s.inventory)
  const finishCake = useGame((s) => s.finishCake)
  const closeCake = useGame((s) => s.closeCake)
  const showToast = useGame((s) => s.showToast)

  const hasCream = inventory.includes('cream')
  const hasStrawberry = inventory.includes('strawberry')
  const hasBlueberry = inventory.includes('blueberry')
  const available = useMemo(() => TOPPING_IDS.filter((id) => inventory.includes(id)), [inventory])
  const steps = useMemo(
    () => STEPS.filter((s) => (s.id === 'prep' ? hasStrawberry || hasBlueberry : s.id === 'frost' || s.id === 'pipe' ? hasCream : true)),
    [hasCream, hasStrawberry, hasBlueberry],
  )

  const [stage, setStage] = useState<Stage>('mix')
  const [mix, setMix] = useState(0)
  const [bake, setBake] = useState(0)
  const [grade, setGrade] = useState<BakeGrade | null>(null)
  // 과일 손질
  const washFruits = useMemo(() => makeWashFruits(hasStrawberry, hasBlueberry), [hasStrawberry, hasBlueberry])
  const [washed, setWashed] = useState<number[]>(() => washFruits.map(() => 0))
  const [cuts, setCuts] = useState<CutState[]>(() => Array.from({ length: hasStrawberry ? STRAWBERRY_COUNT : 0 }, () => 0 as CutState))
  const washDone = washed.every((w) => w >= 1)
  const [prepPart, setPrepPart] = useState<'wash' | 'cut'>('wash')
  const cutDone = cuts.every((c) => c === 2)
  // 크림
  const cover = useMemo(
    () => ({
      side: new Float32Array(CREAM_SLOTS),
      top: new Float32Array(CREAM_SLOTS * 2),
    }),
    [],
  )
  const [coverPct, setCoverPct] = useState(0)
  const [dollops, setDollops] = useState<Dollop[]>([])
  const [strokes, setStrokes] = useState<number[][]>([])
  const [pipeMode, setPipeMode] = useState<PipeMode>('dot')
  /** 되돌리기용: 짠 순서 */
  const [pipeOrder, setPipeOrder] = useState<PipeMode[]>([])
  const creamLeft = PIPE_CREAM - creamUsed(dollops, strokes)
  const undoPipe = () => {
    const last = pipeOrder[pipeOrder.length - 1]
    if (!last) return
    setPipeOrder((o) => o.slice(0, -1))
    if (last === 'dot') setDollops((l) => l.slice(0, -1))
    else setStrokes((l) => l.slice(0, -1))
  }
  // 토핑
  const [toppings, setToppings] = useState<Topping[]>([])
  const [selected, setSelected] = useState<ToppingId | null>(available[0] ?? null)
  const [rot, setRot] = useState(0)
  const [lay, setLay] = useState(false)

  const used = (id: ToppingId) => toppings.filter((t) => t.id === id).length

  const goNext = () => {
    const i = steps.findIndex((s) => s.id === stage)
    const next = steps[i + 1]
    if (stage === 'frost') {
      // 다 바르면 스패출러로 빈틈까지 매끈하게 정리 → 짜기는 항상 크림 위에서
      cover.side.fill(1)
      cover.top.fill(1)
      setCoverPct(1)
    }
    if (next) setStage(next.id)
    else finish()
  }

  const finish = () => {
    finishCake({
      bake,
      grade: grade ?? bakeGrade(bake),
      cream: hasCream ? coverPct : null,
      coverSide: Array.from(cover.side),
      coverTop: Array.from(cover.top),
      dollops,
      strokes,
      toppings,
    })
    setTimeout(() => showToast('🍰 케이크 완성! 식탁에 올려 뒀어. 이제 트리를 꾸미자'), 300)
  }

  const pullOut = () => {
    if (grade) return
    setGrade(bakeGrade(bake))
  }

  // 반죽이 다 섞이면 잠깐 뒤 다음으로
  useEffect(() => {
    if (stage === 'mix' && mix >= 1) {
      const t = setTimeout(() => setStage('bake'), 700)
      return () => clearTimeout(t)
    }
  }, [stage, mix])

  // 다 씻으면 도마로
  useEffect(() => {
    if (stage === 'prep' && prepPart === 'wash' && washDone && cuts.length > 0) {
      const t = setTimeout(() => setPrepPart('cut'), 800)
      return () => clearTimeout(t)
    }
  }, [stage, prepPart, washDone, cuts.length])

  const prepDone = washDone && (cuts.length === 0 || cutDone)
  const canNext =
    (stage === 'mix' && mix >= 1) ||
    (stage === 'bake' && grade !== null) ||
    (stage === 'prep' && prepDone) ||
    (stage === 'frost' && coverPct >= FROST_GOAL) ||
    stage === 'pipe' ||
    stage === 'top'

  // E·휠 아래 = 위에서 봤을 때 시계 방향(오른쪽)으로
  const rotate = (d: number) => setRot((r) => r - d)

  // 키보드: Space 꺼내기, Q/E 돌리기, R 눕히기, Enter 다음, Esc 닫기
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keyRef.current = (e) => {
      if (e.code === 'Escape') closeCake()
      if (stage === 'bake' && e.code === 'Space') {
        e.preventDefault()
        pullOut()
      }
      if (stage === 'top') {
        if (e.code === 'KeyQ') rotate(-Math.PI / 8)
        if (e.code === 'KeyE') rotate(Math.PI / 8)
        if (e.code === 'KeyR') setLay((l) => !l)
      }
      if (e.code === 'Enter' && canNext) goNext()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // 개발용: 테스트에서 단계 건너뛰기
  useEffect(() => {
    if (!import.meta.env.DEV) return
    ;(window as unknown as { __cake?: unknown }).__cake = {
      setStage,
      setBake,
      setGrade,
      setMix,
      washAll: () => setWashed((w) => w.map(() => 1)),
    }
  }, [])

  const stepIndex = steps.findIndex((s) => s.id === stage)
  const view: View = stage === 'prep' ? (prepPart === 'wash' ? 'wash' : 'cut') : stage
  const washPct = washed.reduce((a, w) => a + Math.min(w, 1), 0) / Math.max(washed.length, 1)
  const cutPct = cuts.reduce<number>((a, c) => a + c, 0) / Math.max(cuts.length * 2, 1)

  return (
    <div className="cake-overlay">
      <div className="felt cake-frame">
        <header className="cake-head">
          <span className="cake-title">🍰 케이크 만들기</span>
          <ol className="cake-steps">
            {steps.map((s, i) => (
              <li key={s.id} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''}>
                <span className="dot">{i < stepIndex ? '✓' : s.emoji}</span>
                {s.label}
              </li>
            ))}
          </ol>
          <button className="cake-close" onClick={closeCake} aria-label="닫기">
            ✕
          </button>
        </header>

        <div className="cake-stage">
          <Canvas
            shadows="percentage"
            dpr={[1, 2]}
            camera={{ fov: 34, position: [0, 2.3, 1.7] }}
            // 창이 튀어나오는 애니메이션(transform) 중에도 실제 크기로 재요
            resize={{ offsetSize: true }}
          >
            <color attach="background" args={['#f7e9da']} />
            <hemisphereLight args={['#fff6ec', '#e2cdb8', 1.4]} />
            <directionalLight castShadow position={[2, 5, 3]} intensity={2} color="#fff1dc" shadow-mapSize={[1024, 1024]} shadow-radius={5} />
            <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#ffe9e0" />
            <CameraRig view={view} />
            <Counter />
            {stage === 'mix' && <MixScene progress={mix} onStir={(d) => setMix((m) => Math.min(1, m + d / (Math.PI * 2 * MIX_TURNS)))} />}
            {stage === 'bake' && <BakeScene bake={bake} running={grade === null} onTick={setBake} onBurnt={() => setGrade('burnt')} />}
            {view === 'wash' && (
              <WashScene
                fruits={washFruits}
                washed={washed}
                onWash={(i, amount) => setWashed((w) => w.map((v, j) => (j === i ? Math.min(1, v + amount) : v)))}
              />
            )}
            {view === 'cut' && (
              <CutScene cuts={cuts} onCut={(i) => setCuts((c) => c.map((v, j) => (j === i ? (Math.min(2, v + 1) as CutState) : v)))} />
            )}
            {stage === 'frost' && (
              <FrostScene
                bake={bake}
                side={cover.side}
                top={cover.top}
                onPaint={() => {
                  let sum = 0
                  cover.side.forEach((v) => (sum += v))
                  cover.top.forEach((v) => (sum += v))
                  setCoverPct(sum / (CREAM_SLOTS * 3))
                }}
              />
            )}
            {stage === 'pipe' && (
              <PipeScene
                bake={bake}
                side={cover.side}
                top={cover.top}
                dollops={dollops}
                strokes={strokes}
                mode={pipeMode}
                creamLeft={creamLeft}
                onAdd={(d) => {
                  setDollops((l) => [...l, d])
                  setPipeOrder((o) => [...o, 'dot'])
                }}
                onStroke={(pt, start) => {
                  if (start) {
                    setStrokes((l) => [...l, [...pt]])
                    setPipeOrder((o) => [...o, 'line'])
                  } else setStrokes((l) => [...l.slice(0, -1), [...l[l.length - 1], ...pt]])
                }}
                onGrow={(sz) => setDollops((l) => (l.length ? [...l.slice(0, -1), { ...l[l.length - 1], s: sz }] : l))}
              />
            )}
            {stage === 'top' && (
              <TopScene
                bake={bake}
                showCream={hasCream}
                side={cover.side}
                top={cover.top}
                dollops={dollops}
                strokes={strokes}
                toppings={toppings}
                selected={selected && used(selected) < TOPPING_STOCK[selected] ? selected : null}
                rot={rot}
                lay={lay}
                onRotate={rotate}
                onPlace={(t) => {
                  sfx.pickup()
                  setToppings((list) => [...list, t])
                }}
              />
            )}
          </Canvas>

          {stage === 'bake' && grade && <div className="felt grade-bubble">{GRADE_TEXT[grade]}</div>}
          {view === 'wash' && washDone && <div className="felt grade-bubble">뽀득뽀득 깨끗해! ✨</div>}
          {view === 'cut' && cutDone && <div className="felt grade-bubble">손질 끝! 🍓</div>}
          {stage === 'frost' && coverPct >= FROST_GOAL && <div className="felt grade-bubble">빵이 안 보이게 다 덮었어! 이제 크림을 짜 보자 🧁</div>}
        </div>

        <footer className="cake-foot">
          {stage === 'mix' && (
            <>
              <p className="cake-tip">
                마우스를 <b>누른 채</b> 그릇 안에서 <b>빙글빙글</b> 원을 그려 저어 줘!
              </p>
              <Gauge value={mix} label={`${Math.round(mix * 100)}%`} />
            </>
          )}
          {stage === 'bake' && (
            <>
              <p className="cake-tip">
                노릇노릇해지면 <b>꺼내기</b>! (<kbd>Space</kbd>) 너무 늦으면 타 버려
              </p>
              <BakeGauge value={bake} />
              <button className="felt cake-btn" onClick={pullOut} disabled={grade !== null}>
                꺼내기!
              </button>
            </>
          )}
          {view === 'wash' && (
            <>
              <p className="cake-tip">
                과일에 흙이 묻었어. <b>누른 채 문질러서</b> 뽀득뽀득 씻어 줘
              </p>
              <Gauge value={washPct} label={`${Math.round(washPct * 100)}%`} />
            </>
          )}
          {view === 'cut' && (
            <>
              <p className="cake-tip">
                딸기를 <b>톡</b> 눌러 꼭지를 따고, 한 번 더 <b>톡</b> 눌러 반으로 잘라 줘
              </p>
              <Gauge value={cutPct} label={`${cuts.filter((c) => c === 2).length * 2} / ${cuts.length * 2}조각`} />
            </>
          )}
          {stage === 'frost' && (
            <>
              <p className="cake-tip">
                먼저 <b>빵 겉면</b>을 크림으로 다 덮어 줘! 스패출러로 <b>누른 채 문질러</b>
              </p>
              <Gauge value={coverPct} goal={FROST_GOAL} label={`${Math.round(coverPct * 100)}% / ${FROST_GOAL * 100}%`} />
            </>
          )}
          {stage === 'pipe' && (
            <>
              <p className="cake-tip">
                {pipeMode === 'dot' ? (
                  <>
                    윗면을 <b>꾹 누르고 있으면</b> 크림 송이가 몽글몽글 커져
                  </>
                ) : (
                  <>
                    <b>누른 채 움직이면</b> 크림이 쭉 짜져. 테두리나 글씨를 그려 봐!
                  </>
                )}
              </p>
              <div className="pipe-modes">
                <button className={`felt cake-btn soft mini${pipeMode === 'dot' ? ' on' : ''}`} onClick={() => setPipeMode('dot')}>
                  🌸 송이
                </button>
                <button className={`felt cake-btn soft mini${pipeMode === 'line' ? ' on' : ''}`} onClick={() => setPipeMode('line')}>
                  〰 쭉 짜기
                </button>
              </div>
              <Gauge value={Math.max(0, creamLeft) / PIPE_CREAM} label={`크림 ${Math.round((Math.max(0, creamLeft) / PIPE_CREAM) * 100)}% 남음`} />
              <button className="felt cake-btn soft mini" onClick={undoPipe} disabled={pipeOrder.length === 0}>
                ↩
              </button>
            </>
          )}
          {stage === 'top' && (
            <>
              {available.length === 0 ? (
                <p className="cake-tip">올릴 토핑이 없어… 이대로 완성하자!</p>
              ) : (
                <div className="topping-tray">
                  {available.map((id) => {
                    const left = TOPPING_STOCK[id] - used(id)
                    return (
                      <button
                        key={id}
                        className={`felt topping-btn${selected === id ? ' on' : ''}`}
                        onClick={() => setSelected(id)}
                        disabled={left <= 0}
                      >
                        <img src={`/items/${id}.png`} alt="" />
                        <span>{ITEMS[id].name}</span>
                        <b>{left}</b>
                      </button>
                    )
                  })}
                  <div className="topping-tools">
                    <button className="felt cake-btn soft mini" onClick={() => rotate(-Math.PI / 8)} title="왼쪽으로 돌리기 (Q)">
                      ⟲ <kbd>Q</kbd>
                    </button>
                    <button className="felt cake-btn soft mini" onClick={() => rotate(Math.PI / 8)} title="오른쪽으로 돌리기 (E)">
                      ⟳ <kbd>E</kbd>
                    </button>
                    <button className={`felt cake-btn soft mini${lay ? ' on' : ''}`} onClick={() => setLay((l) => !l)} title="세우기/눕히기 (R)">
                      {lay ? '눕힘' : '세움'} <kbd>R</kbd>
                    </button>
                    <button className="felt cake-btn soft mini" onClick={() => setToppings((l) => l.slice(0, -1))} disabled={toppings.length === 0}>
                      ↩
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
          {stage !== 'bake' || grade ? (
            <button className="felt cake-btn go" onClick={goNext} disabled={!canNext}>
              {stepIndex === steps.length - 1 ? '완성! 🎉' : '다음 →'} <kbd>Enter</kbd>
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  )
}

function Gauge({ value, label, goal }: { value: number; label: string; goal?: number }) {
  return (
    <div className="gauge">
      <div className="gauge-fill" style={{ width: `${Math.min(value, 1) * 100}%` }} />
      {goal !== undefined && <i className="goal" style={{ left: `${goal * 100}%` }} />}
      <span>{label}</span>
    </div>
  )
}

const ZONE_COLOR: Record<BakeGrade, string> = {
  raw: '#f4dfae',
  good: '#e8b86c',
  perfect: '#7fc08e',
  burnt: '#8c5c3c',
}
function BakeGauge({ value }: { value: number }) {
  return (
    <div className="gauge bake">
      {BAKE_ZONES.map((z) => (
        <i
          key={z.from}
          style={{
            left: `${z.from * 100}%`,
            width: `${(z.to - z.from) * 100}%`,
            background: ZONE_COLOR[z.grade],
          }}
        />
      ))}
      <b className="marker" style={{ left: `${value * 100}%` }} />
    </div>
  )
}

// ───────────────────────────────── 카메라 & 조리대
type View = Exclude<Stage, 'prep'> | 'wash' | 'cut'
const CAM: Record<View, { pos: [number, number, number]; look: [number, number, number] }> = {
  mix: { pos: [0, 2.3, 1.7], look: [0, 0.3, 0] },
  bake: { pos: [0, 1.15, 3.7], look: [0, 0.72, 0] },
  wash: { pos: [0, 2.2, 1.55], look: [0, 0.4, 0] },
  cut: { pos: [0, 1.45, 1.25], look: [0, 0.08, 0] },
  frost: { pos: [0, 1.5, 2.0], look: [0, 0.32, 0] },
  pipe: { pos: [0, 1.85, 1.45], look: [0, 0.32, 0] },
  top: { pos: [0, 1.85, 1.3], look: [0, 0.32, 0] },
}
const lookTmp = new Vector3()
function CameraRig({ view }: { view: View }) {
  const { camera } = useThree()
  const look = useRef(new Vector3(...CAM.mix.look))
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-4 * Math.min(dt, 0.05))
    camera.position.lerp(lookTmp.set(...CAM[view].pos), k)
    look.current.lerp(lookTmp.set(...CAM[view].look), k)
    camera.lookAt(look.current)
  })
  return null
}

function Counter() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[12, 12]} />
      <Felt color="#e9d6c0" />
    </mesh>
  )
}

// ───────────────────────────────── ① 반죽 젓기
const LUMPS = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.39
  const r = 0.08 + ((i * 7) % 10) * 0.035
  return {
    x: Math.cos(a) * r,
    z: Math.sin(a) * r,
    s: 0.05 + ((i * 3) % 4) * 0.012,
  }
})
function MixScene({ progress, onStir }: { progress: number; onStir: (delta: number) => void }) {
  const whisk = useRef<Group>(null)
  const batter = useRef<Group>(null)
  const downRef = usePointerDown()
  const lastA = useRef<number | null>(null)
  const spin = useRef(0)

  const move = (e: ThreeEvent<PointerEvent>) => {
    const p = e.point
    const r = Math.hypot(p.x, p.z)
    const k = r > 0.42 ? 0.42 / r : 1
    whisk.current?.position.set(p.x * k, 0.2, p.z * k)
    if (!downRef.current || r < 0.06) {
      lastA.current = null
      return
    }
    const a = Math.atan2(p.z, p.x)
    if (lastA.current !== null) {
      const d = Math.atan2(Math.sin(a - lastA.current), Math.cos(a - lastA.current))
      if (Math.abs(d) < 1) {
        onStir(Math.abs(d))
        spin.current += d
      }
    }
    lastA.current = a
  }

  useFrame((state) => {
    if (batter.current) batter.current.rotation.y += (spin.current * 0.6 - batter.current.rotation.y) * 0.2
    if (whisk.current) {
      whisk.current.rotation.z = Math.sin(state.clock.elapsedTime * 9) * (downRef.current ? 0.18 : 0.04)
      whisk.current.rotation.x = 0.25
    }
  })

  return (
    <group>
      <mesh geometry={bowlGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors fuzz={0.6} />
      </mesh>
      <group ref={batter}>
        <mesh position={[0, 0.3, 0]} scale={[0.5, 0.09, 0.5]} receiveShadow>
          <sphereGeometry args={[1, 40, 20]} />
          <Felt color={progress >= 1 ? '#f5d995' : '#f3dca6'} fuzz={0.4} />
        </mesh>
        {/* 덜 섞인 밀가루 덩어리 — 저을수록 사라져요 */}
        {LUMPS.map((l, i) => {
          const s = Math.max(0, 1 - progress * 1.15 - (i / LUMPS.length) * 0.15) * l.s
          return (
            <mesh key={i} position={[l.x, 0.37, l.z]} scale={[s, s * 0.6, s]}>
              <sphereGeometry args={[1, 14, 10]} />
              <Felt color="#fffaf2" fuzz={0.8} />
            </mesh>
          )
        })}
        <mesh position={[0, 0.385, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.22, 0.012, 8, 48, Math.PI * 1.3]} />
          <Felt color="#e8c47e" />
        </mesh>
      </group>
      <group ref={whisk} position={[0.2, 0.2, 0.1]}>
        <mesh geometry={whiskGeometry()} castShadow>
          <Felt color="#ffffff" vertexColors fuzz={0.5} />
        </mesh>
      </group>
      {/* 마우스 위치를 읽는 보이지 않는 판 */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.36, 0]}
        onPointerMove={move}
        onPointerDown={(e) => {
          downRef.current = true
          move(e)
        }}
      >
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

// ───────────────────────────────── ② 굽기
function BakeScene({ bake, running, onTick, onBurnt }: { bake: number; running: boolean; onTick: (t: number) => void; onBurnt: () => void }) {
  const t = useRef(bake)
  const glass = useMemo(() => {
    const m = createFelt('#ffcf9a', { fuzz: 0.2 })
    m.transparent = true
    m.opacity = 0.28
    m.emissive.set('#ff9a4a')
    m.emissiveIntensity = 0.25
    return m
  }, [])
  useEffect(() => () => glass.dispose(), [glass])

  useFrame((_, dt) => {
    if (!running) return
    // 실제 시간대로 (프레임이 느려도 7초면 다 구워져요)
    t.current = Math.min(1, t.current + Math.min(dt, 0.25) / BAKE_SECONDS)
    onTick(t.current)
    if (t.current >= 1) onBurnt()
  })
  const rise = Math.min(1, bake / 0.5)

  return (
    <group>
      <mesh geometry={ovenGeometry()} castShadow receiveShadow>
        <Felt color="#ffffff" vertexColors fuzz={0.6} />
      </mesh>
      <CakeModel bake={bake} rise={rise} position={[0, 0.25, 0.05]} scale={0.7} />
      <mesh position={[0, 0.72, 0.62]} material={glass}>
        <planeGeometry args={[1.25, 0.78]} />
      </mesh>
      <pointLight position={[0, 1.05, 0.25]} color="#ff9c55" intensity={running ? 3 + bake * 4 : 1} distance={2.5} decay={1.5} />
    </group>
  )
}
