import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Vector3 } from 'three'
import {
  BAKE_ZONES,
  bakeGrade,
  CREAM_SLOTS,
  TOPPING_IDS,
  TOPPING_STOCK,
  type BakeGrade,
  type Topping,
  type ToppingId,
} from '../game/cake'
import { ITEMS } from '../game/items'
import { useGame } from '../game/store'
import { createFelt } from '../world/felt'
import { Felt } from '../world/soft'
import { CakeModel } from './CakeModel'
import { CAKE_TOP } from './cakeShape'
import { bowlGeometry, ovenGeometry, whiskGeometry } from './kitchenProps'

/**
 * 🍰 케이크 만들기 미니게임
 * ① 반죽 젓기 → ② 굽기 → ③ 크림 → ④ 토핑 → 식탁으로!
 */

type Stage = 'mix' | 'bake' | 'frost' | 'top'

const STEPS: { id: Stage; label: string; emoji: string }[] = [
  { id: 'mix', label: '반죽', emoji: '🥣' },
  { id: 'bake', label: '굽기', emoji: '🔥' },
  { id: 'frost', label: '크림', emoji: '🍦' },
  { id: 'top', label: '토핑', emoji: '🍓' },
]

const MIX_TURNS = 4
const BAKE_SECONDS = 7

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
  const available = useMemo(() => TOPPING_IDS.filter((id) => inventory.includes(id)), [inventory])

  const [stage, setStage] = useState<Stage>('mix')
  const [mix, setMix] = useState(0)
  const [bake, setBake] = useState(0)
  const [grade, setGrade] = useState<BakeGrade | null>(null)
  const cover = useMemo(() => ({ side: new Float32Array(CREAM_SLOTS), top: new Float32Array(CREAM_SLOTS * 2) }), [])
  const [coverPct, setCoverPct] = useState(0)
  const [toppings, setToppings] = useState<Topping[]>([])
  const [selected, setSelected] = useState<ToppingId | null>(available[0] ?? null)

  const used = (id: ToppingId) => toppings.filter((t) => t.id === id).length

  const goNext = () => {
    if (stage === 'mix') setStage('bake')
    else if (stage === 'bake') setStage(hasCream ? 'frost' : 'top')
    else if (stage === 'frost') setStage('top')
    else finish()
  }

  const finish = () => {
    finishCake({
      bake,
      grade: grade ?? bakeGrade(bake),
      cream: hasCream ? coverPct : null,
      coverSide: Array.from(cover.side),
      coverTop: Array.from(cover.top),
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

  const canNext =
    (stage === 'mix' && mix >= 1) || (stage === 'bake' && grade !== null) || stage === 'frost' || stage === 'top'

  // 키보드: Space 꺼내기, Enter 다음, Esc 닫기
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keyRef.current = (e) => {
      if (e.code === 'Escape') closeCake()
      if (stage === 'bake' && e.code === 'Space') {
        e.preventDefault()
        pullOut()
      }
      if (e.code === 'Enter' && canNext) goNext()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const steps = STEPS.filter((s) => hasCream || s.id !== 'frost')
  const stepIndex = steps.findIndex((s) => s.id === stage)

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
            <CameraRig stage={stage} />
            <Counter />
            {stage === 'mix' && <MixScene progress={mix} onStir={(d) => setMix((m) => Math.min(1, m + d / (Math.PI * 2 * MIX_TURNS)))} />}
            {stage === 'bake' && <BakeScene bake={bake} running={grade === null} onTick={setBake} onBurnt={() => setGrade('burnt')} />}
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
            {stage === 'top' && (
              <TopScene
                bake={bake}
                showCream={hasCream}
                side={cover.side}
                top={cover.top}
                toppings={toppings}
                selected={selected && used(selected) < TOPPING_STOCK[selected] ? selected : null}
                onPlace={(t) => setToppings((list) => [...list, t])}
              />
            )}
          </Canvas>

          {stage === 'bake' && grade && <div className="felt grade-bubble">{GRADE_TEXT[grade]}</div>}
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
          {stage === 'frost' && (
            <>
              <p className="cake-tip">
                케이크가 빙글빙글 돌아가. <b>누른 채 문질러서</b> 크림을 발라 줘
              </p>
              <Gauge value={coverPct} label={`${Math.round(coverPct * 100)}%`} />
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
                      <button key={id} className={`felt topping-btn${selected === id ? ' on' : ''}`} onClick={() => setSelected(id)} disabled={left <= 0}>
                        <img src={`/items/${id}.png`} alt="" />
                        <span>{ITEMS[id].name}</span>
                        <b>{left}</b>
                      </button>
                    )
                  })}
                  <button className="felt cake-btn soft" onClick={() => setToppings((l) => l.slice(0, -1))} disabled={toppings.length === 0}>
                    ↩ 되돌리기
                  </button>
                </div>
              )}
            </>
          )}
          {stage !== 'bake' || grade ? (
            <button className="felt cake-btn go" onClick={goNext} disabled={!canNext}>
              {stage === 'top' ? '완성! 🎉' : '다음 →'} <kbd>Enter</kbd>
            </button>
          ) : null}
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

const ZONE_COLOR: Record<BakeGrade, string> = { raw: '#f4dfae', good: '#e8b86c', perfect: '#7fc08e', burnt: '#8c5c3c' }
function BakeGauge({ value }: { value: number }) {
  return (
    <div className="gauge bake">
      {BAKE_ZONES.map((z) => (
        <i key={z.from} style={{ left: `${z.from * 100}%`, width: `${(z.to - z.from) * 100}%`, background: ZONE_COLOR[z.grade] }} />
      ))}
      <b className="marker" style={{ left: `${value * 100}%` }} />
    </div>
  )
}

// ───────────────────────────────── 카메라 & 조리대
const CAM: Record<Stage, { pos: [number, number, number]; look: [number, number, number] }> = {
  mix: { pos: [0, 2.3, 1.7], look: [0, 0.3, 0] },
  bake: { pos: [0, 1.15, 3.7], look: [0, 0.72, 0] },
  frost: { pos: [0, 1.5, 2.0], look: [0, 0.32, 0] },
  top: { pos: [0, 2.0, 1.25], look: [0, 0.3, 0] },
}
const lookTmp = new Vector3()
function CameraRig({ stage }: { stage: Stage }) {
  const { camera } = useThree()
  const look = useRef(new Vector3(...CAM.mix.look))
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-4 * Math.min(dt, 0.05))
    camera.position.lerp(lookTmp.set(...CAM[stage].pos), k)
    look.current.lerp(lookTmp.set(...CAM[stage].look), k)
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

/** 눌렀다 뗐는지 (캔버스 밖에서 떼도) */
function usePointerDown() {
  const downRef = useRef(false)
  useEffect(() => {
    const up = () => (downRef.current = false)
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])
  return downRef
}

// ───────────────────────────────── ① 반죽 젓기
const LUMPS = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.39
  const r = 0.08 + ((i * 7) % 10) * 0.035
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.05 + ((i * 3) % 4) * 0.012 }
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

// ───────────────────────────────── ③ 크림 바르기
function paintSlot(arr: Float32Array, base: number, idx: number, amount: number) {
  for (const [o, k] of [
    [0, 1],
    [-1, 0.55],
    [1, 0.55],
  ] as const) {
    const i = (idx + o + CREAM_SLOTS) % CREAM_SLOTS
    arr[base + i] = Math.min(1, arr[base + i] + amount * k)
  }
}

function FrostScene({ bake, side, top, onPaint }: { bake: number; side: Float32Array; top: Float32Array; onPaint: () => void }) {
  const table = useRef<Group>(null)
  const bag = useRef<Group>(null)
  const downRef = usePointerDown()
  const local = useMemo(() => new Vector3(), [])

  useFrame((_, dt) => {
    if (table.current) table.current.rotation.y += Math.min(dt, 0.05) * 0.7
  })

  const move = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    bag.current?.position.set(e.point.x, e.point.y + 0.02, e.point.z)
    if (!downRef.current || !table.current) return
    local.copy(e.point)
    table.current.worldToLocal(local)
    const a01 = (Math.atan2(local.z, local.x) + Math.PI) / (Math.PI * 2)
    const idx = Math.floor(a01 * CREAM_SLOTS) % CREAM_SLOTS
    const r = Math.hypot(local.x, local.z)
    if (local.y > 0.3 && r < 0.46) paintSlot(top, r < 0.27 ? 0 : CREAM_SLOTS, idx, 0.45)
    else paintSlot(side, 0, idx, 0.45)
    onPaint()
  }

  return (
    <group>
      {/* 돌림판 */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.66, 0.7, 0.08, 48]} />
        <Felt color="#a9cfe6" />
      </mesh>
      <group ref={table} position={[0, 0.08, 0]} onPointerMove={move} onPointerDown={(e) => ((downRef.current = true), move(e))}>
        <CakeModel bake={bake} showCream coverSide={side} coverTop={top} />
      </group>
      {/* 짤주머니 */}
      <group ref={bag} position={[0.3, 0.6, 0.3]}>
        <mesh position={[0, 0.2, 0]} rotation-z={0.3}>
          <coneGeometry args={[0.1, 0.36, 20]} />
          <Felt color="#fbf1e3" />
        </mesh>
      </group>
    </group>
  )
}

// ───────────────────────────────── ④ 토핑
function TopScene({
  bake,
  showCream,
  side,
  top,
  toppings,
  selected,
  onPlace,
}: {
  bake: number
  showCream: boolean
  side: Float32Array
  top: Float32Array
  toppings: Topping[]
  selected: ToppingId | null
  onPlace: (t: Topping) => void
}) {
  const [hover, setHover] = useState<{ x: number; z: number } | null>(null)
  const rot = useRef(0)

  const toLocal = (e: ThreeEvent<PointerEvent>) => {
    const x = e.point.x
    const z = e.point.z
    if (e.point.y < CAKE_TOP - 0.1 || Math.hypot(x, z) > 0.42) return null
    return { x, z }
  }

  return (
    <group>
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.66, 0.7, 0.08, 48]} />
        <Felt color="#a9cfe6" />
      </mesh>
      <group
        position={[0, 0.08, 0]}
        onPointerMove={(e) => {
          e.stopPropagation()
          const p = toLocal(e)
          setHover(p ? { x: p.x, z: p.z } : null)
        }}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => {
          e.stopPropagation()
          const p = toLocal(e)
          if (!p || !selected) return
          rot.current += 1.3
          onPlace({ id: selected, x: p.x, z: p.z, rot: rot.current })
        }}
      >
        <CakeModel bake={bake} showCream={showCream} coverSide={side} coverTop={top} toppings={toppings} />
      </group>
      {/* 놓을 자리 미리 보기 */}
      {hover && selected && (
        <mesh position={[hover.x, 0.08 + CAKE_TOP + 0.005, hover.z]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.035, 0.05, 24]} />
          <meshBasicMaterial color="#d65a4f" transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  )
}
