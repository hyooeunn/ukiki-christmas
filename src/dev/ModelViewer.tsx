import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Monsoong, type MotionState } from '../player/Monsoong'
import { ToonMaterial } from '../world/toon'

/**
 * 캐릭터 뷰어 — 주소 뒤에 ?viewer 를 붙이면 열려요.
 * 드래그로 돌려 보고, 버튼으로 걷기/서기 전환.
 * ?viewer&walk&angle=back 처럼 초기값도 줄 수 있어요.
 */
export function ModelViewer() {
  const params = new URLSearchParams(location.search)
  const [walking, setWalking] = useState(params.has('walk'))
  const motion = useRef<MotionState>({ speed: 0 })
  useEffect(() => {
    motion.current.speed = walking ? 1 : 0
  }, [walking])

  const angle = params.get('angle')
  const camPos: [number, number, number] =
    angle === 'back' ? [0.6, 1.6, -3.2] : angle === 'side' ? [3.3, 1.4, 0] : [1.2, 1.5, 3.1]

  return (
    <>
      <Canvas shadows="percentage" camera={{ fov: 35, position: camPos }} gl={{ preserveDrawingBuffer: true }}>
        <color attach="background" args={['#cfe4f3']} />
        <hemisphereLight args={['#fff4e6', '#9fb6cc', 1.1]} />
        <directionalLight castShadow position={[3, 5, 4]} intensity={2.8} color="#fff1dc" />
        <Monsoong motion={motion} />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[2, 48]} />
          <ToonMaterial color="#f3f7fb" />
        </mesh>
        <OrbitControls target={[0, 1, 0]} />
      </Canvas>
      <button className="viewer-toggle" onClick={() => setWalking((w) => !w)}>
        {walking ? '서 있기' : '걷기'}
      </button>
    </>
  )
}
