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
    angle === 'back' ? [0.8, 1.3, -3.4] : angle === 'side' ? [3.6, 1.1, 0] : [0, 0.9, 3.5]

  return (
    <>
      <Canvas shadows="percentage" camera={{ fov: 35, position: camPos }} gl={{ preserveDrawingBuffer: true }}>
        <color attach="background" args={['#f4f4f2']} />
        <hemisphereLight args={['#fff6ec', '#c9d6e2', 1.3]} />
        <directionalLight castShadow position={[2, 5, 5]} intensity={2.4} color="#fff1dc" />
        <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#dfe9ff" />
        <Monsoong motion={motion} />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[2, 48]} />
          <ToonMaterial color="#f3f7fb" />
        </mesh>
        <OrbitControls target={[0, 0.78, 0]} />
      </Canvas>
      <button className="viewer-toggle" onClick={() => setWalking((w) => !w)}>
        {walking ? '서 있기' : '걷기'}
      </button>
    </>
  )
}
