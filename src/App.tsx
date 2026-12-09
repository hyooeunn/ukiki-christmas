import { KeyboardControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { Physics } from '@react-three/rapier'
import { Suspense, useEffect } from 'react'
import { ModelViewer } from './dev/ModelViewer'
import { keyMap } from './game/controls'
import { useGame } from './game/store'
import { Player } from './player/Player'
import { HUD } from './ui/HUD'
import { CakeGame } from './cake/CakeGame'
import { TableCake } from './cake/TableCake'
import { SnowJob } from './job/SnowJob'
import { TreeGame } from './tree/TreeGame'
import { preloadItems } from './items/preload'
import { Phone } from './ui/Phone'
import { Shop } from './ui/Shop'
import { HouseDecor } from './world/decor/HouseDecor'
import { MartDecor } from './world/decor/MartDecor'
import { OutdoorDecor } from './world/decor/OutdoorDecor'
import { Ground } from './world/Ground'
import { House } from './world/House'
import { Lights } from './world/Lights'
import { Outdoor } from './world/Outdoor'
import { Snow } from './world/Snow'

export default function App() {
  if (new URLSearchParams(location.search).has('viewer')) return <ModelViewer />
  return <Game />
}

function Game() {
  // 케이크·트리 꾸미기 화면이 열려 있으면 큰 맵은 잠깐 멈춰요 (가볍게)
  const paused = useGame((s) => s.cakeOpen || s.treeOpen)

  // 첫 화면이 뜨고 나서 상품 메쉬를 미리 만들어 둬요
  useEffect(() => {
    const t = setTimeout(preloadItems, 2500)
    return () => clearTimeout(t)
  }, [])

  return (
    <KeyboardControls map={keyMap}>
      <Canvas
        frameloop={paused ? 'never' : 'always'}
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ fov: 40, near: 0.1, far: 120, position: [-6, 11, 11] }}
        // 나중에 단체사진 캡처(toDataURL)할 때 필요
        gl={{ preserveDrawingBuffer: true }}
      >
        <Lights />
        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]}>
            <Ground />
            <House />
            <Outdoor />
            <HouseDecor />
            <OutdoorDecor />
            <MartDecor />
            <TableCake />
            <SnowJob />
            <Player />
          </Physics>
        </Suspense>
        <Snow />
        {/* 맞닿는 곳에 생기는 은은한 그늘 → 인형 디오라마 느낌 */}
        <EffectComposer multisampling={4}>
          <N8AO aoRadius={0.8} distanceFalloff={0.6} intensity={2.2} color="#4a3628" halfRes />
        </EffectComposer>
      </Canvas>
      <HUD />
      <Shop />
      <CakeGame />
      <TreeGame />
      <Phone />
    </KeyboardControls>
  )
}
