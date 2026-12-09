import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Color, type Group, type Mesh } from 'three'
import { useGame } from '../game/store'
import { playerPos } from '../player/playerPos'
import { sdEllipsoid, sdRoundCylinder, smin, smoothstep } from '../sdf/sdf'
import { getFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'
import { FeltSign } from '../world/FeltSign'
import { Interactable } from '../world/Interactable'
import { SoftBox } from '../world/soft'
import { GOLD_COIN, JOB_MAX, PILE_COIN, YARD, YARD_AVOID } from './job'

/**
 * ☃️ 눈 치우기 알바
 * 마당 곳곳에 몽글한 눈더미가 생겨요. 옆에 서 있으면 몽숭이가 퍽퍽 퍼내고,
 * 다 치우면 코인이 퐁! 반짝이는 눈더미엔 코인이 더 들어 있어요.
 */

const tmp = new Color()
const pileGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let d = sdEllipsoid(x, y, z, [0, 0.05, 0], [0.62, 0.34, 0.55])
      d = smin(d, sdEllipsoid(x, y, z, [0.22, 0.2, 0.1], [0.32, 0.26, 0.3]), 0.12)
      d = smin(d, sdEllipsoid(x, y, z, [-0.2, 0.16, -0.12], [0.3, 0.22, 0.28]), 0.12)
      return Math.max(d, -y)
    },
    { min: [-0.7, -0.02, -0.65], max: [0.7, 0.5, 0.65] },
    0.025,
    (_x, y, _z, _nx, ny, _nz, out) => out.set('#fbfbf8').lerp(tmp.set('#dfe8f0'), (1 - smoothstep(0.2, 0.8, ny)) * 0.6 * (1 - smoothstep(0, 0.2, y) * 0.3)),
  ),
)
const coinGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => sdRoundCylinder(x, z, y, [0, 0, 0], 0.16, 0.025, 0.02),
    { min: [-0.2, -0.2, -0.06], max: [0.2, 0.2, 0.06] },
    0.01,
    (x, y, _z, _nx, _ny, nz, out) => {
      out.set('#f2c14e')
      if (Math.abs(nz) > 0.7 && Math.hypot(x, y) < 0.1) out.set('#e0a53a')
      return out
    },
  ),
)

const snowMat = getFelt('#ffffff', { vertexColors: true, fuzz: 1 })
const coinMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.35 })
const puffMat = getFelt('#fbfbf8', { fuzz: 1 })
const markMat = getFelt('#5d8fb8', { fuzz: 0.6 })
const goldMarkMat = getFelt('#f2c14e', { fuzz: 0.6 })

const PILES = 7
const PUFFS = 24
const COINS = 6
/** 옆에 서 있을 때 다 퍼내는 데 걸리는 시간(초) */
const DIG_SECONDS = 1.1

type Pile = { x: number; z: number; t: number; gold: boolean; alive: boolean; respawn: number; born: number }

function spot(): { x: number; z: number } {
  for (let k = 0; k < 30; k++) {
    const x = YARD.x0 + Math.random() * (YARD.x1 - YARD.x0)
    const z = YARD.z0 + Math.random() * (YARD.z1 - YARD.z0)
    if (YARD_AVOID.every((a) => Math.hypot(a.x - x, a.z - z) > a.r) && Math.hypot(playerPos.x - x, playerPos.z - z) > 1.8) return { x, z }
  }
  return { x: 6, z: -10 }
}

function newPile(now: number): Pile {
  return { ...spot(), t: 0, gold: Math.random() < 0.18, alive: true, respawn: 0, born: now }
}

export function SnowJob() {
  const active = useGame((s) => s.job !== null)
  if (!active) return null
  return <SnowJobRound />
}

function SnowJobRound() {
  const earnJob = useGame((s) => s.earnJob)
  const endJob = useGame((s) => s.endJob)
  const piles = useRef<Pile[] | null>(null)
  const pileRefs = useRef<(Group | null)[]>([])
  const puffRefs = useRef<(Mesh | null)[]>([])
  const puffs = useRef(Array.from({ length: PUFFS }, () => ({ t: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })))
  const nextPuff = useRef(0)
  const coinRefs = useRef<(Group | null)[]>([])
  const coins = useRef(Array.from({ length: COINS }, () => ({ t: 1, x: 0, z: 0 })))
  const nextCoin = useRef(0)

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const now = state.clock.elapsedTime
    const job = useGame.getState().job
    if (job && performance.now() >= job.endsAt) {
      endJob()
      return
    }
    if (!piles.current) {
      piles.current = Array.from({ length: PILES }, () => newPile(now))
      if (import.meta.env.DEV) (window as unknown as { __piles?: Pile[] }).__piles = piles.current
    }

    piles.current.forEach((p, i) => {
      const g = pileRefs.current[i]
      if (!p.alive) {
        p.respawn -= dt
        if (p.respawn <= 0) Object.assign(p, newPile(now))
      } else {
        const near = Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < 1.05
        if (near) {
          p.t += dt / DIG_SECONDS
          // 퍽퍽 — 눈 뭉치가 튀어요
          if (Math.random() < dt * 14) {
            const pf = puffs.current[nextPuff.current]
            nextPuff.current = (nextPuff.current + 1) % PUFFS
            const a = Math.random() * Math.PI * 2
            Object.assign(pf, { t: 0, x: p.x, y: 0.35, z: p.z, vx: Math.cos(a) * 1.6, vy: 2.4 + Math.random(), vz: Math.sin(a) * 1.6 })
          }
        }
        if (p.t >= 1) {
          p.alive = false
          p.respawn = 0.8 + Math.random() * 1.2
          earnJob(p.gold ? GOLD_COIN : PILE_COIN)
          const c = coins.current[nextCoin.current]
          nextCoin.current = (nextCoin.current + 1) % COINS
          Object.assign(c, { t: 0, x: p.x, z: p.z })
        }
      }
      if (!g) return
      const grow = Math.min(1, (now - p.born) * 3)
      const s = p.alive ? grow * (1 - p.t * 0.75) : 0
      g.visible = s > 0.01
      g.position.set(p.x, 0, p.z)
      g.scale.set(s * (1 + Math.sin(now * 30) * 0.04 * (p.t > 0 ? 1 : 0)), s, s)
      // 반짝이는 눈더미는 코인이 살짝 보이고 빙글
      const gold = g.children[1]
      if (gold) {
        gold.visible = p.gold
        gold.rotation.y = now * 2
      }
      const mark = g.children[2] as Mesh | undefined
      if (mark) {
        mark.position.y = 1.0 + Math.sin(now * 4 + i) * 0.08
        mark.rotation.y = now * 1.5
        mark.material = p.gold ? goldMarkMat : markMat
        mark.visible = p.t === 0
      }
    })

    puffs.current.forEach((pf, i) => {
      const m = puffRefs.current[i]
      if (!m) return
      pf.t = Math.min(1, pf.t + dt * 1.8)
      pf.vy -= 9 * dt
      pf.x += pf.vx * dt
      pf.y = Math.max(0.05, pf.y + pf.vy * dt)
      pf.z += pf.vz * dt
      m.visible = pf.t < 1
      m.position.set(pf.x, pf.y, pf.z)
      m.scale.setScalar(0.09 * (1 - pf.t))
    })

    coins.current.forEach((c, i) => {
      const g = coinRefs.current[i]
      if (!g) return
      c.t = Math.min(1, c.t + dt * 1.4)
      g.visible = c.t < 1
      g.position.set(c.x, 0.6 + Math.sin(c.t * Math.PI * 0.8) * 1.2, c.z)
      g.rotation.y = c.t * 14
      g.scale.setScalar((1 - Math.pow(c.t, 4)) * 1.4)
    })
  })

  return (
    <group>
      {Array.from({ length: PILES }, (_, i) => (
        <group key={i} ref={(g) => void (pileRefs.current[i] = g)} visible={false}>
          <mesh geometry={pileGeometry()} material={snowMat} castShadow receiveShadow />
          <mesh geometry={coinGeometry()} material={coinMat} position={[0.12, 0.46, 0.05]} rotation-z={0.3} />
          {/* 치울 눈더미 표시 — 동동 뜨는 털실 방울 */}
          <mesh position-y={1.0} material={markMat} scale={[0.12, 0.16, 0.12]}>
            <octahedronGeometry args={[1, 2]} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh key={i} ref={(m) => void (puffRefs.current[i] = m)} material={puffMat} visible={false}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
      {Array.from({ length: COINS }, (_, i) => (
        <group key={i} ref={(g) => void (coinRefs.current[i] = g)} visible={false}>
          <mesh geometry={coinGeometry()} material={coinMat} />
        </group>
      ))}
    </group>
  )
}

/** 마당 알바 게시판 — 여기서 E를 누르면 시작 */
export function JobBoard({ position }: { position: [number, number, number] }) {
  const [x, , z] = position
  return (
    <group>
      <group position={position}>
        <SoftBox size={[0.14, 1.3, 0.14]} position={[-0.5, 0.65, 0]} color="#b98258" />
        <SoftBox size={[0.14, 1.3, 0.14]} position={[0.5, 0.65, 0]} color="#b98258" />
        {/* 기대 놓은 삽 */}
        <SoftBox size={[0.06, 1.0, 0.06]} position={[0.8, 0.55, 0.12]} rotation-z={-0.25} color="#a8643a" />
        <SoftBox size={[0.3, 0.34, 0.05]} position={[0.92, 0.12, 0.12]} rotation-z={-0.25} color="#9fb7c9" />
      </group>
      <FeltSign text="☃️ 알바 구함" position={[x, 1.25, z]} width={1.5} color="#5d8fb8" />
      <Interactable
        id="job"
        label="눈 치우기 알바"
        position={position}
        radius={1.6}
        onInteract={() => {
          const g = useGame.getState()
          if (g.job) return g.showToast('☃️ 지금 하는 중이야! 눈더미 옆에 서 있어 봐')
          if (g.jobsDone >= JOB_MAX) return g.showToast('☃️ 오늘 알바는 끝! 마당이 반짝반짝해')
          if (g.minutes > 17 * 60) return g.showToast('⏰ 이제 파티 준비할 시간이야!')
          g.startJob()
          g.showToast(`☃️ 눈더미 옆에 서 있으면 퍼내져! 하나에 🪙${PILE_COIN}, 반짝이는 건 🪙${GOLD_COIN}`)
        }}
      />
    </group>
  )
}
