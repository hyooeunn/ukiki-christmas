import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferAttribute, CanvasTexture, Points } from 'three'

const COUNT = 1800
const AREA = { x: 50, y: 16, zMin: -45, zMax: 20 }

function makeFlakeTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.5, 'rgba(255,255,255,0.9)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

function createFlakes() {
  const positions = new Float32Array(COUNT * 3)
  const speeds = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * AREA.x
    positions[i * 3 + 1] = Math.random() * AREA.y
    positions[i * 3 + 2] = AREA.zMin + Math.random() * (AREA.zMax - AREA.zMin)
    speeds[i] = 0.6 + Math.random() * 0.8
  }
  return { positions, speeds }
}

/** 화이트 크리스마스 ❄️ 계속 내리는 눈 */
export function Snow() {
  const points = useRef<Points>(null)
  const texture = useMemo(() => makeFlakeTexture(), [])

  const { positions, speeds } = useMemo(() => createFlakes(), [])

  useFrame((state, delta) => {
    const geo = points.current?.geometry
    if (!geo) return
    const attr = geo.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    const t = state.clock.elapsedTime
    const dt = Math.min(delta, 0.05)
    for (let i = 0; i < COUNT; i++) {
      const iy = i * 3 + 1
      arr[iy] -= speeds[i] * dt
      arr[i * 3] += Math.sin(t * 0.8 + i) * 0.15 * dt
      if (arr[iy] < 0) arr[iy] = AREA.y
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.18}
        sizeAttenuation
        transparent
        depthWrite={false}
        color="#ffffff"
      />
    </points>
  )
}
