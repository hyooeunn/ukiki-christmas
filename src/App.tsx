import { KeyboardControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { Physics } from '@react-three/rapier'
import { Suspense } from 'react'
import { ModelViewer } from './dev/ModelViewer'
import { keyMap } from './game/controls'
import { Player } from './player/Player'
import { HUD } from './ui/HUD'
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

  return (
    <KeyboardControls map={keyMap}>
      <Canvas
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
      <Phone />
    </KeyboardControls>
  )
}
