import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Color, MeshBasicMaterial, MeshPhysicalMaterial, Vector3, type Group, type Mesh, type MeshStandardMaterial } from 'three'
import {
  COCOA_SCOOPS,
  FILL_GOAL,
  HEAT_SECONDS,
  HEAT_ZONE,
  MARSH_PER_MUG,
  MUG_COLORS,
  MUG_COUNT,
  pourScore,
  type CocoaResult,
} from '../game/cocoa'
import { useGame } from '../game/store'
import { getFelt } from '../world/felt'
import { Felt } from '../world/soft'
import {
  cocoaColor,
  flameGeometry,
  jarGeometry,
  liquidGeometry,
  marshmallowGeometry,
  MUG,
  mugGeometry,
  POT,
  potGeometry,
  puddleGeometry,
  spoonGeometry,
  steamGeometry,
  stoveGeometry,
  streamGeometry,
} from './cocoaShapes'

/**
 * ☕ 코코아 만들기 — 데우기 → 섞기 → 따르기 → 마시멜로
 */

type Stage = 'heat' | 'mix' | 'pour' | 'marsh'
const STEPS: { id: Stage; label: string; emoji: string }[] = [
  { id: 'heat', label: '데우기', emoji: '🔥' },
  { id: 'mix', label: '섞기', emoji: '🥄' },
  { id: 'pour', label: '따르기', emoji: '☕' },
  { id: 'marsh', label: '마시멜로', emoji: '🍡' },
]
const CAM: Record<Stage, { pos: [number, number, number]; look: [number, number, number] }> = {
  heat: { pos: [0, 1.5, 1.75], look: [0, 0.35, 0] },
  mix: { pos: [0.35, 1.9, 1.5], look: [0.35, 0.3, 0] },
  pour: { pos: [0, 1.7, 2.6], look: [0, 0.35, 0.55] },
  marsh: { pos: [0, 1.9, 2.1], look: [0, 0.2, 0.6] },
}
const MIX_TURNS = 3
/** 머그 자리 (따르기 · 마시멜로) */
const MUG_X = [-1.0, -0.5, 0, 0.5, 1.0]
const MUG_Z = 0.75
/** 따르는 냄비 주둥이 높이 */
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
  const [scoops, setScoops] = useState(0)
  const [mix, setMix] = useState(0)
  const [fills, setFills] = useState<number[]>(() => Array(MUG_COUNT).fill(0))
  const [current, setCurrent] = useState(0)
  const [marsh, setMarsh] = useState<number[]>(() => Array(MUG_COUNT).fill(0))
  const holdRef = useRef(false)

  const heatDone = heat.warm >= HEAT_SECONDS
  const mixDone = scoops >= COCOA_SCOOPS && mix >= 1
  const pourDone = current >= MUG_COUNT
  const canNext = stage === 'heat' ? heatDone : stage === 'mix' ? mixDone : stage === 'pour' ? pourDone : true

  const finish = () => {
    const result: CocoaResult = { milk, spills, mugs: fills, marshmallows: marsh }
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
    ;(window as unknown as { __cocoa?: unknown }).__cocoa = { setStage, setScoops, setMix, setHeat }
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
              mix={mix}
              fills={fills}
              current={current}
              marsh={marsh}
              onHeat={(temp, warm, spilled) => {
                setHeat({ temp, warm })
                if (spilled) setSpills((n) => n + 1)
              }}
              onScoop={() => setScoops((n) => Math.min(COCOA_SCOOPS, n + 1))}
              onStir={(d) => setMix((m) => Math.min(1, m + d / (Math.PI * 2 * MIX_TURNS)))}
              onPour={(i, f) => setFills((l) => l.map((v, j) => (j === i ? f : v)))}
              onPourEnd={() => setCurrent((c) => c + 1)}
              onMarsh={(i) => setMarsh((l) => l.map((v, j) => (j === i ? Math.min(MARSH_PER_MUG, v + 1) : v)))}
            />
          </Canvas>
          {stage === 'heat' && heatDone && <div className="felt grade-bubble">따끈따끈 딱 좋아! ✨</div>}
          {stage === 'mix' && mixDone && <div className="felt grade-bubble">진한 코코아 완성! 🍫</div>}
          {stage === 'pour' && pourDone && <div className="felt grade-bubble">{avgPour > 0.7 ? '다섯 잔 딱 맞게! ☕' : '조금 들쭉날쭉… 그래도 따뜻해 ☕'}</div>}
        </div>

        <footer className="cake-foot">
          {stage === 'heat' && (
            <>
              <p className="cake-tip">
                <b>누르고 있으면</b> 불이 세져 (<kbd>Space</kbd>). 초록 구간에서 따뜻하게 유지! 너무 뜨거우면 끓어 넘쳐
              </p>
              <HeatGauge temp={heat.temp} warm={heat.warm} />
              {spills > 0 && <span className="spill-badge">💦 {spills}번 넘침</span>}
            </>
          )}
          {stage === 'mix' && (
            <>
              <p className="cake-tip">
                {scoops < COCOA_SCOOPS ? (
                  <>
                    코코아 통을 <b>톡</b> 눌러 가루를 {COCOA_SCOOPS}스푼 넣어 줘 ({scoops}/{COCOA_SCOOPS})
                  </>
                ) : (
                  <>
                    냄비 안에서 <b>누른 채 빙글빙글</b> 저어 줘
                  </>
                )}
              </p>
              <Gauge value={scoops < COCOA_SCOOPS ? scoops / COCOA_SCOOPS : mix} label={scoops < COCOA_SCOOPS ? `${scoops}스푼` : `${Math.round(mix * 100)}%`} />
            </>
          )}
          {stage === 'pour' && (
            <>
              <p className="cake-tip">
                <b>누르고 있으면</b> 쪼르르 (<kbd>Space</kbd>). 머그 안 하얀 선까지 따르고 떼! ({Math.min(current + 1, MUG_COUNT)}/{MUG_COUNT}잔)
              </p>
              <Gauge value={(fills[Math.min(current, MUG_COUNT - 1)] ?? 0) / 1.1} goal={FILL_GOAL / 1.1} label={`${Math.round((fills[Math.min(current, MUG_COUNT - 1)] ?? 0) * 100)}%`} />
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
const liquidColor = new Color()
const flameMat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 })
const powderMat = getFelt('#b98a66', { fuzz: 1 })
const foamMat = getFelt('#fffaf2', { fuzz: 1 })
const steamMat = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false })
const STOVE_TOP = 0.2

type KitchenProps = {
  stage: Stage
  milk: boolean
  holdRef: React.RefObject<boolean>
  scoops: number
  mix: number
  fills: number[]
  current: number
  marsh: number[]
  onHeat: (temp: number, warm: number, spilled: boolean) => void
  onScoop: () => void
  onStir: (d: number) => void
  onPour: (i: number, fill: number) => void
  onPourEnd: () => void
  onMarsh: (i: number) => void
}

function Kitchen(p: KitchenProps) {
  const pouring = p.stage === 'pour' || p.stage === 'marsh'
  return (
    <group>
      {!pouring && <Stovetop {...p} />}
      {pouring && <Mugs {...p} />}
    </group>
  )
}

/** 가스레인지 + 냄비 (데우기 · 섞기) */
function Stovetop({ stage, milk, holdRef, scoops, mix, onHeat, onScoop, onStir }: KitchenProps) {
  const flames = useRef<Group>(null)
  const foam = useRef<Mesh>(null)
  const liquid = useRef<Mesh>(null)
  const bubbles = useRef<Group>(null)
  const spoon = useRef<Group>(null)
  const scoopT = useRef(1)
  const temp = useRef(0)
  const warm = useRef(0)
  const foamT = useRef(0)
  const lastReport = useRef(0)
  const lastA = useRef<number | null>(null)
  const spin = useRef(0)
  const downRef = useRef(false)
  useEffect(() => {
    const up = () => (downRef.current = false)
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const time = state.clock.elapsedTime
    let spilled = false
    if (stage === 'heat') {
      const hold = holdRef.current
      temp.current = Math.max(0, Math.min(1.02, temp.current + (hold ? 0.26 : -0.11) * dt))
      if (temp.current >= HEAT_ZONE.lo && temp.current <= HEAT_ZONE.hi) warm.current += dt
      if (temp.current >= 1) {
        // 부글부글 넘침!
        spilled = true
        foamT.current = 1
        temp.current = 0.7
      }
      if (spilled || time - lastReport.current > 0.1) {
        lastReport.current = time
        onHeat(temp.current, warm.current, spilled)
      }
    }
    // 불꽃: 누르는 만큼 커져요
    if (flames.current) {
      const f = stage === 'heat' ? (holdRef.current ? 1 : 0.35) : 0.2
      flames.current.children.forEach((c, i) => {
        const s = f * (0.8 + 0.25 * Math.sin(time * 14 + i * 1.7))
        c.scale.set(0.16 * (0.6 + 0.4 * s), 0.2 * s + 0.01, 0.16 * (0.6 + 0.4 * s))
      })
    }
    // 넘친 거품
    foamT.current = Math.max(0, foamT.current - dt * 0.5)
    if (foam.current) {
      foam.current.visible = foamT.current > 0.01
      const k = foamT.current
      foam.current.scale.set(0.55 + k * 0.15, 0.12 * k + 0.01, 0.55 + k * 0.15)
    }
    // 끓는 기포
    if (bubbles.current) {
      const boil = stage === 'heat' ? Math.max(0, (temp.current - 0.45) / 0.55) : 0.3
      bubbles.current.children.forEach((c, i) => {
        const ph = (time * (1.2 + i * 0.13) + i * 0.37) % 1
        c.visible = boil > 0.05
        c.position.y = 0.002 + Math.sin(ph * Math.PI) * 0.01
        c.scale.setScalar(0.02 * boil * Math.sin(ph * Math.PI) + 0.001)
      })
    }
    // 우유 색: 가루를 넣을수록 갈색 소용돌이, 저을수록 고르게
    if (liquid.current) {
      cocoaColor(Math.min(1, scoops / COCOA_SCOOPS) * (0.55 + 0.45 * mix), milk, liquidColor)
      ;(liquid.current.material as MeshStandardMaterial).color.copy(liquidColor)
      liquid.current.rotation.y += (spin.current * 0.5 - liquid.current.rotation.y) * 0.2
    }
    // 스푼: 가루 퍼 오기 애니메이션 → 아니면 마우스 따라
    if (spoon.current) {
      scoopT.current = Math.min(1, scoopT.current + dt * 1.8)
      if (scoopT.current < 1) {
        const t = scoopT.current
        const from = [0.95, 0.6, 0.1]
        const to = [0, 0.75, 0]
        spoon.current.position.set(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * 0.3, from[2] + (to[2] - from[2]) * t)
        spoon.current.rotation.z = t > 0.8 ? (t - 0.8) * 6 : 0
      }
    }
  })

  const stir = (e: ThreeEvent<PointerEvent>) => {
    if (stage !== 'mix' || scoops < COCOA_SCOOPS) return
    const q = e.point
    const r = Math.hypot(q.x, q.z)
    const k = r > 0.34 ? 0.34 / r : 1
    if (spoon.current && scoopT.current >= 1) {
      spoon.current.position.set(q.x * k, 0.5, q.z * k)
      spoon.current.rotation.z = 0
    }
    if (!downRef.current || r < 0.05) {
      lastA.current = null
      return
    }
    const a = Math.atan2(q.z, q.x)
    if (lastA.current !== null) {
      const d = Math.atan2(Math.sin(a - lastA.current), Math.cos(a - lastA.current))
      if (Math.abs(d) < 1) {
        onStir(Math.abs(d))
        spin.current += d
      }
    }
    lastA.current = a
  }

  const level = POT.bottom + 0.22
  return (
    <group>
      <mesh geometry={stoveGeometry()} material={potMat} receiveShadow />
      <group ref={flames} position={[0, STOVE_TOP, 0]}>
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2
          return (
            <mesh key={i} geometry={flameGeometry()} position={[Math.cos(a) * 0.47, 0, Math.sin(a) * 0.47]} material={flameMat} />
          )
        })}
      </group>
      <group position={[0, STOVE_TOP + 0.02, 0]}>
        <mesh geometry={potGeometry()} material={potMat} castShadow receiveShadow />
        <mesh
          ref={liquid}
          geometry={liquidGeometry()}
          position-y={POT.bottom}
          scale={[POT.r, level - POT.bottom, POT.r]}
          onPointerMove={stir}
          onPointerDown={(e) => {
            downRef.current = true
            stir(e)
          }}
        >
          <meshPhysicalMaterial color="#fbf6ec" roughness={0.3} clearcoat={0.5} clearcoatRoughness={0.3} />
        </mesh>
        {/* 가루 덩어리 (저을수록 녹아요) */}
        {Array.from({ length: scoops }, (_, i) => (
          <mesh key={i} material={powderMat} position={[Math.cos(i * 2.1) * 0.15, level + 0.004, Math.sin(i * 2.1) * 0.15]} scale={[0.1 * (1 - mix), 0.045 * (1 - mix) + 0.001, 0.1 * (1 - mix)]}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
        ))}
        <group ref={bubbles} position-y={level}>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 2.4) * (0.08 + (i % 3) * 0.1), 0, Math.sin(i * 2.4) * (0.08 + (i % 3) * 0.1)]} material={foamMat}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          ))}
        </group>
        <mesh ref={foam} position-y={POT.top} material={foamMat} visible={false}>
          <sphereGeometry args={[1, 24, 12]} />
        </mesh>
      </group>
      {stage === 'mix' && (
        <>
          <mesh
            geometry={jarGeometry()}
            material={potMat}
            position={[0.95, 0, 0.1]}
            castShadow
            onPointerDown={(e) => {
              e.stopPropagation()
              if (scoops >= COCOA_SCOOPS || scoopT.current < 1) return
              scoopT.current = 0
              setTimeout(onScoop, 450)
            }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
          />
          <group ref={spoon} position={[0.95, 0.6, 0.1]}>
            <mesh geometry={spoonGeometry()} material={potMat} castShadow />
          </group>
        </>
      )}
    </group>
  )
}

/** 머그 다섯 잔 (따르기 · 마시멜로) */
function Mugs({ stage, milk, holdRef, fills, current, marsh, onPour, onPourEnd, onMarsh }: KitchenProps) {
  const pot = useRef<Group>(null)
  const stream = useRef<Mesh>(null)
  const fillRef = useRef(0)
  const wasHolding = useRef(false)
  const lastReport = useRef(0)
  const steam = useRef<Group>(null)
  const drinkMat = useMemo(
    () => new MeshPhysicalMaterial({ color: cocoaColor(1, milk, new Color()), roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    [milk],
  )

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const time = state.clock.elapsedTime
    const i = current
    const pourOn = stage === 'pour' && i < MUG_COUNT && holdRef.current
    if (stage === 'pour' && i < MUG_COUNT) {
      if (pourOn) {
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
    // 냄비가 지금 잔 위로 와서 기울어요
    if (pot.current) {
      const x = MUG_X[Math.min(i, MUG_COUNT - 1)] - 0.32
      pot.current.position.x += (x - pot.current.position.x) * 0.15
      pot.current.visible = stage === 'pour'
      const tilt = pourOn ? 0.75 : 0.25
      pot.current.rotation.z += (-tilt - pot.current.rotation.z) * 0.2
    }
    if (stream.current) {
      stream.current.visible = pourOn
      const mi = Math.min(i, MUG_COUNT - 1)
      const surf = MUG.bottom + (MUG.top - MUG.bottom) * Math.min(fills[mi] ?? 0, 1)
      stream.current.position.x = MUG_X[mi]
      const w = 0.5 + Math.sin(time * 30) * 0.05
      stream.current.scale.set(w, SPOUT_Y - surf, w)
    }
    if (steam.current) {
      steam.current.children.forEach((c, k) => {
        const ph = (time * 0.35 + k * 0.21) % 1
        c.position.y = 0.42 + ph * 0.45
        c.scale.setScalar(0.03 * Math.sin(ph * Math.PI) * (fills[k] > 0.1 ? 1 : 0) + 0.0001)
      })
    }
  })

  return (
    <group>
      {MUG_X.map((x, k) => {
        const f = Math.min(fills[k], 1.05)
        const surfaceY = MUG.bottom + (MUG.top - MUG.bottom) * f
        return (
          <group key={k} position={[x, 0, MUG_Z]}>
            <mesh
              geometry={mugGeometry(MUG_COLORS[k])}
              material={potMat}
              castShadow
              receiveShadow
              rotation-y={-0.5}
              onPointerDown={(e) => {
                if (stage !== 'marsh') return
                e.stopPropagation()
                onMarsh(k)
              }}
              onPointerOver={() => stage === 'marsh' && (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = '')}
            />
            {/* 안쪽 선 (딱 좋은 높이) */}
            {stage === 'pour' && (
              <mesh position-y={MUG.bottom + (MUG.top - MUG.bottom) * FILL_GOAL} rotation-x={-Math.PI / 2}>
                <ringGeometry args={[MUG.r - 0.012, MUG.r, 32]} />
                <meshBasicMaterial color="#fffaf3" />
              </mesh>
            )}
            {f > 0.01 && <mesh geometry={liquidGeometry()} material={drinkMat} position-y={MUG.bottom} scale={[MUG.r, surfaceY - MUG.bottom, MUG.r]} />}
            {/* 넘친 자국 */}
            {fills[k] > 1.0 && <mesh geometry={puddleGeometry()} material={drinkMat} position={[0.04, 0, 0.06]} />}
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
      {/* 따르는 냄비 + 쪼르르 줄기 */}
      <group ref={pot} position={[MUG_X[0] - 0.32, 0.72, MUG_Z]}>
        <group position={[0.3, 0, 0]} scale={0.5}>
          <mesh geometry={potGeometry()} material={potMat} castShadow position={[-0.55, -0.25, 0]} />
        </group>
      </group>
      <mesh ref={stream} geometry={streamGeometry()} material={drinkMat} position={[MUG_X[0], SPOUT_Y, MUG_Z]} rotation-y={Math.PI} visible={false} />
    </group>
  )
}
