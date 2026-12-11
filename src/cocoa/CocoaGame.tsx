import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MeshBasicMaterial, MeshPhysicalMaterial, Vector3, type Group, type Mesh } from 'three'
import {
  FILL_GOAL,
  HEAT_SECONDS,
  HEAT_ZONE,
  MARSH_PER_MUG,
  MUG_COLORS,
  MUG_COUNT,
  pourScore,
  STIR_TURNS,
  type CocoaResult,
} from '../game/cocoa'
import { setPouring, sfx } from '../audio/sound'
import { useGame } from '../game/store'
import { getFelt } from '../world/felt'
import { Felt } from '../world/soft'
import {
  cocoaColor,
  jarGeometry,
  liquidGeometry,
  marshmallowGeometry,
  MUG,
  mugGeometry,
  KETTLE_BASE_TOP,
  KETTLE_SPOUT,
  kettleBaseGeometry,
  kettleGeometry,
  puddleGeometry,
  spoonGeometry,
  steamGeometry,
  streamGeometry,
} from './cocoaShapes'

/**
 * ☕ 코코아 만들기 — 물 끓이기 → 물 따르기 → 가루 타기(잔마다 한 스푼 + 젓기) → 마시멜로
 */

type Stage = 'heat' | 'pour' | 'powder' | 'marsh'
const STEPS: { id: Stage; label: string; emoji: string }[] = [
  { id: 'heat', label: '물 끓이기', emoji: '🔥' },
  { id: 'pour', label: '물 따르기', emoji: '🫖' },
  { id: 'powder', label: '가루 타기', emoji: '🥄' },
  { id: 'marsh', label: '마시멜로', emoji: '🍡' },
]
const CAM: Record<Stage, { pos: [number, number, number]; look: [number, number, number] }> = {
  heat: { pos: [0, 1.5, 1.75], look: [0, 0.35, 0] },
  pour: { pos: [-0.2, 1.85, 3.05], look: [-0.2, 0.4, 0.55] },
  powder: { pos: [0, 1.95, 2.25], look: [0, 0.2, 0.6] },
  marsh: { pos: [0, 1.9, 2.1], look: [0, 0.2, 0.6] },
}
/** 머그 자리 (따르기 · 마시멜로) */
const MUG_X = [-1.0, -0.5, 0, 0.5, 1.0]
const MUG_Z = 0.75
/** 따르는 포트 주둥이 높이 */
const SPOUT_Y = 0.64

export function CocoaGame() {
  const open = useGame((s) => s.cocoaOpen)
  if (!open) return null
  return <CocoaSession />
}

function CocoaSession() {
  const inventory = useGame((s) => s.inventory)
  const finishCocoa = useGame((s) => s.finishCocoa)
  const close = useGame((s) => s.closeCocoa)
  const showToast = useGame((s) => s.showToast)
  const milk = inventory.includes('milk')
  const hasMarsh = inventory.includes('marshmallow')
  const steps = useMemo(() => STEPS.filter((s) => s.id !== 'marsh' || hasMarsh), [hasMarsh])

  const [stage, setStage] = useState<Stage>('heat')
  const [heat, setHeat] = useState({ temp: 0, warm: 0 })
  const [spills, setSpills] = useState(0)
  const [scoops, setScoops] = useState<number[]>(() => Array(MUG_COUNT).fill(0))
  const [mixes, setMixes] = useState<number[]>(() => Array(MUG_COUNT).fill(0))
  const [fills, setFills] = useState<number[]>(() => Array(MUG_COUNT).fill(0))
  const [current, setCurrent] = useState(0)
  const [marsh, setMarsh] = useState<number[]>(() => Array(MUG_COUNT).fill(0))
  const holdRef = useRef(false)

  const heatDone = heat.warm >= HEAT_SECONDS
  const pourDone = current >= MUG_COUNT
  const powderDone = scoops.every((n) => n > 0) && mixes.every((m) => m >= 1)
  const canNext = stage === 'heat' ? heatDone : stage === 'pour' ? pourDone : stage === 'powder' ? powderDone : true

  const finish = () => {
    const result: CocoaResult = { milk, spills, mugs: fills, marshmallows: marsh, mix: mixes }
    finishCocoa(result)
    const avg = fills.reduce((a, f) => a + pourScore(f), 0) / MUG_COUNT
    setTimeout(() => showToast(avg > 0.7 ? '☕ 따끈한 코코아 다섯 잔 완성! 식탁에 올려 뒀어' : '☕ 코코아 완성! 양이 조금 들쭉날쭉하지만… 따뜻해'), 300)
  }
  const goNext = () => {
    const i = steps.findIndex((s) => s.id === stage)
    const next = steps[i + 1]
    holdRef.current = false
    if (next) setStage(next.id)
    else finish()
  }

  const canNextRef = useRef(canNext)
  const goNextRef = useRef(goNext)
  useEffect(() => {
    canNextRef.current = canNext
    goNextRef.current = goNext
  })

  // 누르고 있기: 마우스(캔버스 위) · Space
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        holdRef.current = true
      }
      if (e.code === 'Escape') close()
      if (e.code === 'Enter' && canNextRef.current) goNextRef.current()
    }
    const up = (e: KeyboardEvent) => e.code === 'Space' && (holdRef.current = false)
    const pup = () => (holdRef.current = false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', pup)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', pup)
    }
  }, [close])

  // 다 데우면 잠깐 뒤 다음으로
  useEffect(() => {
    if (stage === 'heat' && heatDone) {
      const t = setTimeout(() => goNextRef.current(), 900)
      return () => clearTimeout(t)
    }
  }, [stage, heatDone])

  // 개발용: 테스트에서 단계 건너뛰기
  useEffect(() => {
    if (!import.meta.env.DEV) return
    ;(window as unknown as { __cocoa?: unknown }).__cocoa = { setStage, setScoops, setMixes, setHeat, setFills, setCurrent }
  }, [])

  const stepIndex = steps.findIndex((s) => s.id === stage)
  const avgPour = fills.slice(0, current).reduce((a, f) => a + pourScore(f), 0) / Math.max(current, 1)

  return (
    <div className="cake-overlay">
      <div className="felt cake-frame">
        <header className="cake-head">
          <span className="cake-title">☕ 코코아 만들기</span>
          <ol className="cake-steps">
            {steps.map((s, i) => (
              <li key={s.id} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''}>
                <span className="dot">{i < stepIndex ? '✓' : s.emoji}</span>
                {s.label}
              </li>
            ))}
          </ol>
          <button className="cake-close" onClick={close} aria-label="닫기">
            ✕
          </button>
        </header>

        <div
          className="cake-stage"
          onPointerDown={() => {
            if (stage === 'heat' || stage === 'pour') holdRef.current = true
          }}
        >
          <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ fov: 34, position: CAM.heat.pos }} resize={{ offsetSize: true }}>
            <color attach="background" args={['#f7e9da']} />
            <hemisphereLight args={['#fff6ec', '#e2cdb8', 1.4]} />
            <directionalLight castShadow position={[2, 5, 3]} intensity={2} color="#fff1dc" shadow-mapSize={[1024, 1024]} shadow-radius={5} />
            <CameraRig stage={stage} />
            <mesh rotation-x={-Math.PI / 2} receiveShadow>
              <planeGeometry args={[12, 12]} />
              <Felt color="#e9d6c0" />
            </mesh>
            <Kitchen
              stage={stage}
              milk={milk}
              holdRef={holdRef}
              scoops={scoops}
              mixes={mixes}
              fills={fills}
              current={current}
              marsh={marsh}
              onHeat={(temp, warm, spilled) => {
                setHeat({ temp, warm })
                if (spilled) setSpills((n) => n + 1)
              }}
              onScoop={(k) => setScoops((l) => l.map((v, j) => (j === k ? 1 : v)))}
              onStir={(k, d) => setMixes((l) => l.map((v, j) => (j === k ? Math.min(1, v + d / (Math.PI * 2 * STIR_TURNS)) : v)))}
              onPour={(i, f) => setFills((l) => l.map((v, j) => (j === i ? f : v)))}
              onPourEnd={() => setCurrent((c) => c + 1)}
              onMarsh={(i) => setMarsh((l) => l.map((v, j) => (j === i ? Math.min(MARSH_PER_MUG, v + 1) : v)))}
            />
          </Canvas>
          {stage === 'heat' && heatDone && <div className="felt grade-bubble">보글보글 물이 끓었다! ♨</div>}
          {stage === 'powder' && powderDone && <div className="felt grade-bubble">가루가 사르르 다 녹았어! 🍫</div>}
          {stage === 'pour' && pourDone && <div className="felt grade-bubble">{avgPour > 0.7 ? '다섯 잔 딱 맞게! ☕' : '조금 들쭉날쭉… 그래도 따뜻해 ☕'}</div>}
        </div>

        <footer className="cake-foot">
          {stage === 'heat' && (
            <>
              <p className="cake-tip">
                물을 끓이자! <b>누르고 있으면</b> 포트가 데워져 (<kbd>Space</kbd>). 초록 구간에서 보글보글 유지, 너무 오래 끓이면 넘쳐
              </p>
              <HeatGauge temp={heat.temp} warm={heat.warm} />
              {spills > 0 && <span className="spill-badge">💦 {spills}번 넘침</span>}
            </>
          )}
          {stage === 'pour' && (
            <>
              <p className="cake-tip">
                끓인 물을 <b>누르고 있으면</b> 쪼르르 (<kbd>Space</kbd>). 머그 안 하얀 선까지 따르고 떼! ({Math.min(current + 1, MUG_COUNT)}/{MUG_COUNT}잔)
              </p>
              <Gauge value={(fills[Math.min(current, MUG_COUNT - 1)] ?? 0) / 1.1} goal={FILL_GOAL / 1.1} label={`${Math.round((fills[Math.min(current, MUG_COUNT - 1)] ?? 0) * 100)}%`} />
            </>
          )}
          {stage === 'powder' && (
            <>
              <p className="cake-tip">
                머그를 <b>톡</b> 눌러 코코아 가루 한 스푼 → 그 잔 위에서 <b>누른 채 빙글빙글</b> 저어 녹여 줘
              </p>
              <Gauge
                value={mixes.reduce((a, m) => a + m, 0) / MUG_COUNT}
                label={`${mixes.filter((m) => m >= 1).length}/${MUG_COUNT}잔`}
              />
            </>
          )}
          {stage === 'marsh' && (
            <p className="cake-tip">
              머그를 <b>톡톡</b> 눌러 마시멜로를 퐁당! (한 잔에 {MARSH_PER_MUG}개까지)
            </p>
          )}
          <button className="felt cake-btn go" onClick={goNext} disabled={!canNext}>
            {stepIndex === steps.length - 1 ? '완성! ☕' : '다음 →'} <kbd>Enter</kbd>
          </button>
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

/** 온도 막대 (초록 구간) + 얼마나 데웠는지 */
function HeatGauge({ temp, warm }: { temp: number; warm: number }) {
  return (
    <div className="heat-wrap">
      <div className="gauge bake">
        <i style={{ left: 0, width: `${HEAT_ZONE.lo * 100}%`, background: '#f4dfae' }} />
        <i style={{ left: `${HEAT_ZONE.lo * 100}%`, width: `${(HEAT_ZONE.hi - HEAT_ZONE.lo) * 100}%`, background: '#7fc08e' }} />
        <i style={{ left: `${HEAT_ZONE.hi * 100}%`, width: `${(1 - HEAT_ZONE.hi) * 100}%`, background: '#e8836f' }} />
        <b className="marker" style={{ left: `${Math.min(temp, 1) * 100}%` }} />
      </div>
      <span className="heat-time">♨ {Math.min(100, Math.round((warm / HEAT_SECONDS) * 100))}%</span>
    </div>
  )
}

const lookTmp = new Vector3()
function CameraRig({ stage }: { stage: Stage }) {
  const { camera } = useThree()
  const look = useRef(new Vector3(...CAM.heat.look))
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-4 * Math.min(dt, 0.05))
    camera.position.lerp(lookTmp.set(...CAM[stage].pos), k)
    look.current.lerp(lookTmp.set(...CAM[stage].look), k)
    camera.lookAt(look.current)
  })
  return null
}

// ───────────────────────────────── 부엌 장면 (단계마다 소품이 바뀌어요)
const potMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.5 })
const lampMat = new MeshBasicMaterial({ color: '#ffb347' })
const powderMat = getFelt('#7d4c2e', { fuzz: 1.4 })
const foamMat = getFelt('#fffaf2', { fuzz: 1 })
const steamMat = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false })
const KETTLE_SCALE = 1.25

type KitchenProps = {
  stage: Stage
  milk: boolean
  holdRef: React.RefObject<boolean>
  scoops: number[]
  mixes: number[]
  fills: number[]
  current: number
  marsh: number[]
  onHeat: (temp: number, warm: number, spilled: boolean) => void
  onScoop: (k: number) => void
  onStir: (k: number, d: number) => void
  onPour: (i: number, fill: number) => void
  onPourEnd: () => void
  onMarsh: (i: number) => void
}

function Kitchen(p: KitchenProps) {
  return <group>{p.stage === 'heat' ? <Stovetop {...p} /> : <Mugs {...p} />}</group>
}

/** 전기 포트에 물 끓이기 */
function Stovetop({ stage, holdRef, onHeat }: KitchenProps) {
  const kettle = useRef<Group>(null)
  const lamp = useRef<Mesh>(null)
  const foam = useRef<Mesh>(null)
  const puddle = useRef<Mesh>(null)
  const steam = useRef<Group>(null)
  const temp = useRef(0)
  const warm = useRef(0)
  const foamT = useRef(0)
  const puddleT = useRef(0)
  const lastReport = useRef(0)

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const time = state.clock.elapsedTime
    let spilled = false
    if (stage === 'heat') {
      const hold = holdRef.current
      temp.current = Math.max(0, Math.min(1.02, temp.current + (hold ? 0.26 : -0.11) * dt))
      if (temp.current >= HEAT_ZONE.lo && temp.current <= HEAT_ZONE.hi) warm.current += dt
      if (temp.current >= 1) {
        // 부글부글 주둥이로 넘침!
        spilled = true
        foamT.current = 1
        puddleT.current = 1
        temp.current = 0.72
      }
      if (spilled || time - lastReport.current > 0.1) {
        lastReport.current = time
        onHeat(temp.current, warm.current, spilled)
      }
    }
    const boil = Math.max(0, (temp.current - 0.45) / 0.55)
    // 보글보글: 끓을수록 자주
    if (stage === 'heat' && Math.random() < boil * boil * dt * 14) sfx.bubble()
    // 스위치 불빛: 누르는 동안 주황
    if (lamp.current) lampMat.color.set(holdRef.current ? '#ff9a3c' : '#e8ddd0')
    // 끓을수록 포트가 달달달
    if (kettle.current) {
      kettle.current.rotation.z = Math.sin(time * 40) * 0.012 * boil
      kettle.current.position.x = Math.sin(time * 33) * 0.004 * boil
    }
    // 주둥이에서 모락모락 김
    if (steam.current) {
      steam.current.children.forEach((c, i) => {
        const ph = (time * 0.6 + i / 6) % 1
        c.position.set(ph * 0.12, ph * 0.5, Math.sin(i * 2.1 + time) * 0.03)
        c.scale.setScalar((0.05 + ph * 0.05) * Math.sin(ph * Math.PI) * boil + 0.0001)
      })
    }
    foamT.current = Math.max(0, foamT.current - dt * 0.6)
    puddleT.current = Math.max(0, puddleT.current - dt * 0.15)
    if (foam.current) {
      foam.current.visible = foamT.current > 0.01
      foam.current.scale.setScalar(0.09 * foamT.current + 0.01)
    }
    if (puddle.current) {
      puddle.current.visible = puddleT.current > 0.01
      puddle.current.scale.setScalar(1.6 * Math.min(1, puddleT.current * 2))
    }
  })

  const tip: [number, number, number] = [KETTLE_SPOUT[0] * KETTLE_SCALE, KETTLE_BASE_TOP + KETTLE_SPOUT[1] * KETTLE_SCALE, 0]
  return (
    <group>
      <group scale={KETTLE_SCALE}>
        <mesh geometry={kettleBaseGeometry()} material={potMat} receiveShadow castShadow />
        <mesh ref={lamp} material={lampMat} position={[0, 0.09, 0.37]}>
          <sphereGeometry args={[0.018, 12, 8]} />
        </mesh>
      </group>
      <group ref={kettle} position-y={KETTLE_BASE_TOP} scale={KETTLE_SCALE} rotation-y={-0.35}>
        <mesh geometry={kettleGeometry()} material={potMat} castShadow receiveShadow />
      </group>
      <group ref={steam} position={tip}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} geometry={steamGeometry()} material={steamMat} />
        ))}
      </group>
      <mesh ref={foam} position={tip} material={foamMat} visible={false}>
        <sphereGeometry args={[1, 20, 12]} />
      </mesh>
      <mesh ref={puddle} geometry={puddleGeometry()} material={waterMat} position={[tip[0] + 0.1, 0.002, 0.1]} visible={false} />
    </group>
  )
}

const waterMat = new MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.2, transparent: true, opacity: 0.85 })
const JAR: [number, number, number] = [0, 0, 0.12]
/** 따를 때 포트 위치 — 0.75rad 기울이면 주둥이 끝이 머그 위(SPOUT_Y)에 와요 */
const POUR_SCALE = 0.6
const POUR_TILT = 0.75
/** 물줄기는 윗부분이 0.25×폭만큼 옆으로 휘어 있어서, 그만큼 비켜서 기울이면 줄기 끝이 잔 한가운데 */
const STREAM_W = 0.5
const POUR_DX = 0.25 * STREAM_W + POUR_SCALE * (KETTLE_SPOUT[0] * Math.cos(POUR_TILT) + KETTLE_SPOUT[1] * Math.sin(POUR_TILT))
const POUR_Y = SPOUT_Y - POUR_SCALE * (-KETTLE_SPOUT[0] * Math.sin(POUR_TILT) + KETTLE_SPOUT[1] * Math.cos(POUR_TILT))
/** 물 위에 동동 뜬 코코아 가루 덩이 (x, z, 반지름) */
const POWDER_LUMPS: [number, number, number][] = [
  [0, 0, 0.05],
  [0.035, 0.02, 0.032],
  [-0.03, 0.028, 0.028],
  [0.01, -0.038, 0.026],
]

/** 머그 다섯 잔 (물 따르기 · 가루 타기 · 마시멜로) */
function Mugs({ stage, milk, holdRef, fills, current, marsh, scoops, mixes, onPour, onPourEnd, onScoop, onStir, onMarsh }: KitchenProps) {
  const pot = useRef<Group>(null)
  const stream = useRef<Mesh>(null)
  const spoon = useRef<Group>(null)
  const fillRef = useRef(0)
  const wasHolding = useRef(false)
  const lastReport = useRef(0)
  const steam = useRef<Group>(null)
  const scoopAnim = useRef<{ k: number; t: number } | null>(null)
  const stirring = useRef<{ k: number; a: number | null } | null>(null)
  const downRef = useRef(false)
  useEffect(() => () => setPouring(false), [])
  useEffect(() => {
    const up = () => {
      downRef.current = false
      stirring.current = null
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])
  // 잔마다 물 → 코코아 색 (가루를 넣고 저을수록 진해져요)
  const drinkMats = useMemo(
    () => MUG_X.map(() => new MeshPhysicalMaterial({ color: '#cfe6f2', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.25 })),
    [],
  )
  useEffect(() => {
    drinkMats.forEach((m, k) => {
      const t = scoops[k] > 0 ? 0.35 + 0.65 * mixes[k] : 0
      cocoaColor(t, milk && t > 0, m.color)
      if (t === 0) m.color.set('#cfe6f2')
    })
  }, [drinkMats, scoops, mixes, milk])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const time = state.clock.elapsedTime
    const i = current
    const pourOn = stage === 'pour' && i < MUG_COUNT && holdRef.current
    // 포트가 잔 위에 와서 다 기울어졌을 때만 물이 나와요
    const kp = pot.current
    const mi = Math.min(i, MUG_COUNT - 1)
    const targetX = MUG_X[mi] - POUR_DX
    const flowing = !!kp && pourOn && Math.abs(kp.position.x - targetX) < 0.04 && Math.abs(kp.rotation.z + POUR_TILT) < 0.08
    if (stage === 'pour' && i < MUG_COUNT) {
      if (flowing) {
        fillRef.current = Math.min(1.15, fillRef.current + dt * 0.42)
        if (time - lastReport.current > 0.08) {
          lastReport.current = time
          onPour(i, fillRef.current)
        }
      }
      // 손을 떼면 이 잔은 끝, 다음 잔으로
      if (wasHolding.current && !pourOn && fillRef.current > 0.12) {
        onPour(i, fillRef.current)
        fillRef.current = 0
        onPourEnd()
      }
      wasHolding.current = pourOn
    }
    if (kp) {
      kp.position.x += (targetX - kp.position.x) * (1 - Math.exp(-9 * dt))
      kp.visible = stage === 'pour'
      const tilt = pourOn ? POUR_TILT : 0.2
      kp.rotation.z += (-tilt - kp.rotation.z) * (1 - Math.exp(-8 * dt))
    }
    if (stream.current && kp) {
      stream.current.visible = flowing
      setPouring(flowing)
      // 주둥이 끝(포트가 지금 기운 대로)에서 잔 물높이까지 쪼르르
      const c = Math.cos(kp.rotation.z)
      const sn = Math.sin(kp.rotation.z)
      const lx = KETTLE_SPOUT[0] * POUR_SCALE
      const ly = KETTLE_SPOUT[1] * POUR_SCALE
      const tipX = kp.position.x + lx * c - ly * sn
      const tipY = kp.position.y + lx * sn + ly * c
      const surf = MUG.bottom + (MUG.top - MUG.bottom) * Math.min(fills[mi] ?? 0, 1)
      stream.current.position.set(tipX + 0.25 * STREAM_W, tipY, MUG_Z)
      stream.current.scale.set(STREAM_W, Math.max(0.05, tipY - surf), STREAM_W + Math.sin(time * 30) * 0.05)
    }
    // 스푼: 가루 퍼 가기 애니메이션
    const sp = spoon.current
    if (sp && scoopAnim.current) {
      const a = scoopAnim.current
      a.t = Math.min(1, a.t + dt * 1.8)
      const tx = MUG_X[a.k]
      sp.position.set(JAR[0] + (tx - JAR[0]) * a.t, 0.55 + Math.sin(a.t * Math.PI) * 0.35, JAR[2] + (MUG_Z - JAR[2]) * a.t)
      sp.rotation.z = a.t > 0.8 ? (a.t - 0.8) * 6 : 0
      if (a.t >= 1) {
        onScoop(a.k)
        sfx.thump()
        scoopAnim.current = null
      }
    }
    if (steam.current) {
      steam.current.children.forEach((c, k) => {
        const ph = (time * 0.35 + k * 0.21) % 1
        c.position.y = 0.42 + ph * 0.45
        c.scale.setScalar(0.03 * Math.sin(ph * Math.PI) * (fills[k] > 0.1 ? 1 : 0) + 0.0001)
      })
    }
  })

  /** 가루 타기: 잔을 톡 → 한 스푼, 그 잔 위에서 빙글빙글 → 녹이기 */
  const onMugDown = (k: number, e: ThreeEvent<PointerEvent>) => {
    if (stage === 'marsh') {
      e.stopPropagation()
      sfx.pickup()
      return onMarsh(k)
    }
    if (stage !== 'powder') return
    e.stopPropagation()
    if (scoops[k] === 0) {
      if (!scoopAnim.current) scoopAnim.current = { k, t: 0 }
      return
    }
    downRef.current = true
    stirring.current = { k, a: null }
  }
  const onMugMove = (k: number, e: ThreeEvent<PointerEvent>) => {
    if (stage !== 'powder') return
    const cx = MUG_X[k]
    const dx = e.point.x - cx
    const dz = e.point.z - MUG_Z
    const r = Math.hypot(dx, dz)
    if (spoon.current && !scoopAnim.current && scoops[k] > 0) {
      const kk = r > MUG.r * 0.7 ? (MUG.r * 0.7) / r : 1
      spoon.current.position.set(cx + dx * kk, 0.22, MUG_Z + dz * kk)
      spoon.current.rotation.z = 0
    }
    const st = stirring.current
    if (!downRef.current || !st || st.k !== k || scoops[k] === 0) return
    const a = Math.atan2(dz, dx)
    if (st.a !== null) {
      const d = Math.atan2(Math.sin(a - st.a), Math.cos(a - st.a))
      if (Math.abs(d) < 1.2) onStir(k, Math.abs(d))
    }
    st.a = a
  }

  return (
    <group>
      {MUG_X.map((x, k) => {
        const f = Math.min(fills[k], 1)
        const surfaceY = MUG.bottom + (MUG.top - MUG.bottom) * f
        const powder = scoops[k] > 0 ? 1 - mixes[k] : 0
        return (
          <group key={k} position={[x, 0, MUG_Z]}>
            <mesh
              geometry={mugGeometry(MUG_COLORS[k])}
              material={potMat}
              castShadow
              receiveShadow
              rotation-y={-0.5}
              onPointerDown={(e) => onMugDown(k, e)}
              onPointerMove={(e) => onMugMove(k, e)}
              onPointerOver={() => (stage === 'marsh' || stage === 'powder') && (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = '')}
            />
            {/* 안쪽 선 (딱 좋은 높이) */}
            {stage === 'pour' && (
              <mesh position-y={MUG.bottom + (MUG.top - MUG.bottom) * FILL_GOAL} rotation-x={-Math.PI / 2}>
                <ringGeometry args={[MUG.r - 0.012, MUG.r, 32]} />
                <meshBasicMaterial color="#fffaf3" />
              </mesh>
            )}
            {f > 0.01 && (
              <mesh
                geometry={liquidGeometry()}
                material={drinkMats[k]}
                position-y={MUG.bottom}
                scale={[MUG.r, surfaceY - MUG.bottom, MUG.r]}
                onPointerDown={(e) => onMugDown(k, e)}
                onPointerMove={(e) => onMugMove(k, e)}
              />
            )}
            {/* 아직 안 녹은 코코아 가루 — 저을수록 스르르 */}
            {powder > 0.01 && (
              <group position-y={surfaceY} scale={[powder * 0.85 + 0.15, powder * 0.85 + 0.15, powder * 0.85 + 0.15]}>
                {POWDER_LUMPS.map(([x, z, r], m) => (
                  <mesh key={m} material={powderMat} position={[x, r * 0.25, z]} scale={[r, r * 0.55, r]}>
                    <sphereGeometry args={[1, 14, 10]} />
                  </mesh>
                ))}
              </group>
            )}
            {fills[k] > 1.0 && <mesh geometry={puddleGeometry()} material={drinkMats[k]} position={[0.04, 0, 0.06]} />}
            {Array.from({ length: marsh[k] }, (_, m) => (
              <mesh
                key={m}
                geometry={marshmallowGeometry()}
                material={potMat}
                position={[Math.cos(m * 2.2 + k) * 0.06, surfaceY - 0.022, Math.sin(m * 2.2 + k) * 0.06]}
                rotation={[0.3 * Math.sin(m), m, 0.2]}
                castShadow
              />
            ))}
          </group>
        )
      })}
      <group ref={steam}>
        {MUG_X.map((x, k) => (
          <mesh key={k} geometry={steamGeometry()} material={steamMat} position={[x, 0.5, MUG_Z]} />
        ))}
      </group>
      {stage === 'powder' && (
        <>
          <mesh geometry={jarGeometry()} material={potMat} position={JAR} scale={0.8} castShadow />
          <group ref={spoon} position={[JAR[0] + 0.2, 0.45, JAR[2]]}>
            <mesh geometry={spoonGeometry()} material={potMat} castShadow />
          </group>
        </>
      )}
      {/* 끓인 물 포트 + 쪼르르 줄기 */}
      <group ref={pot} position={[MUG_X[0] - POUR_DX, POUR_Y, MUG_Z]}>
        <mesh geometry={kettleGeometry()} material={potMat} castShadow scale={POUR_SCALE} />
      </group>
      <mesh ref={stream} geometry={streamGeometry()} material={waterMat} position={[MUG_X[0], SPOUT_Y, MUG_Z]} rotation-y={Math.PI} visible={false} />
    </group>
  )
}
