import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Character, type MotionState } from '../characters/Character'
import type { CharacterSpec } from '../characters/chibi'
import { clerkSpec, FRIENDS } from '../characters/friends'
import { monsoongSpec } from '../characters/monsoong'
import { Felt } from '../world/soft'
import type { ItemId } from '../game/items'
import { ItemModel } from '../items/ItemModel'
import { ITEM_HEIGHT } from '../items/itemShapes'

const ALL: Record<string, CharacterSpec> = { monsoong: monsoongSpec, ...FRIENDS, clerk: clerkSpec }
const LINEUP = ['momo', 'gomi', 'monsoong', 'ppiyak', 'peng']

/**
 * 캐릭터 뷰어 — 주소 뒤에 ?viewer 를 붙이면 열려요.
 * ?viewer&char=momo (monsoong | momo | gomi | ppiyak | peng | all)
 * ?viewer&walk&angle=back 처럼 초기값도 줄 수 있어요.
 */
export function ModelViewer() {
  const params = new URLSearchParams(location.search)
  const char = params.get('char') ?? 'monsoong'
  if (params.has('portrait')) return <Portrait spec={ALL[char] ?? monsoongSpec} />
  const item = params.get('item')
  if (item) return <ItemIcon id={item as ItemId} />
  return <Viewer char={char} params={params} />
}

/**
 * 프로필 사진용 초상화 — ?viewer&portrait&char=momo
 * 배경이 투명해서 그대로 캡처하면 public/avatars/*.png 가 돼요.
 */
function Portrait({ spec }: { spec: CharacterSpec }) {
  const motion = useRef<MotionState>({ speed: 0 })
  return (
    <Canvas
      camera={{ fov: 26, position: [0, 1.05, 4.4] }}
      gl={{ alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ camera }) => camera.lookAt(0, 1.0, 0)}
      style={{ background: 'transparent' }}
    >
      <hemisphereLight args={['#fff6ec', '#d9c9b8', 1.5]} />
      <directionalLight position={[1.5, 3, 5]} intensity={2.3} color="#fff1dc" />
      <directionalLight position={[-4, 3, -3]} intensity={0.9} color="#ffe9e0" />
      <Character spec={spec} motion={motion} />
    </Canvas>
  )
}

/**
 * 상품 아이콘 — ?viewer&item=strawberry
 * 배경이 투명해서 캡처하면 public/items/*.png 가 돼요.
 */
function ItemIcon({ id }: { id: ItemId }) {
  const h = ITEM_HEIGHT[id] ?? 0.3
  return (
    <Canvas
      camera={{ fov: 28, position: [0, 0.75, 1.25] }}
      gl={{ alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ camera }) => camera.lookAt(0, h * 0.42, 0)}
      style={{ background: 'transparent' }}
    >
      <hemisphereLight args={['#fff6ec', '#d9c9b8', 1.6]} />
      <directionalLight position={[1.5, 3, 3]} intensity={2.2} color="#fff1dc" />
      <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#ffe9e0" />
      <group rotation-y={-0.35}>
        <ItemModel id={id} />
      </group>
    </Canvas>
  )
}

function Viewer({ char, params }: { char: string; params: URLSearchParams }) {
  const [walking, setWalking] = useState(params.has('walk'))
  const motion = useRef<MotionState>({ speed: 0 })
  useEffect(() => {
    motion.current.speed = walking ? 1 : 0
  }, [walking])

  const angle = params.get('angle')
  const all = char === 'all'
  const camPos: [number, number, number] = all
    ? [0, 1.6, 8.2]
    : angle === 'back'
      ? [0.8, 1.3, -3.4]
      : angle === 'side'
        ? [3.6, 1.1, 0]
        : [0, 0.9, 3.5]

  return (
    <>
      <Canvas shadows="percentage" camera={{ fov: 35, position: camPos }} gl={{ preserveDrawingBuffer: true }}>
        <color attach="background" args={['#f4f4f2']} />
        <hemisphereLight args={['#fff6ec', '#c9d6e2', 1.3]} />
        <directionalLight castShadow position={[2, 5, 5]} intensity={2.4} color="#fff1dc" />
        <directionalLight position={[-4, 3, -3]} intensity={0.8} color="#dfe9ff" />
        {all ? (
          LINEUP.map((id, i) => (
            <group key={id} position={[(i - 2) * 1.45, 0, i === 2 ? 0.3 : 0]}>
              <Character spec={ALL[id]} motion={motion} timeOffset={i * 0.7} />
            </group>
          ))
        ) : (
          <Character spec={ALL[char] ?? monsoongSpec} motion={motion} />
        )}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[all ? 6 : 2, 48]} />
          <Felt color="#f3f7fb" />
        </mesh>
        <OrbitControls target={[0, all ? 0.8 : 0.78, 0]} />
      </Canvas>
      <button className="felt viewer-toggle" onClick={() => setWalking((w) => !w)}>
        {walking ? '서 있기' : '걷기'}
      </button>
    </>
  )
}
