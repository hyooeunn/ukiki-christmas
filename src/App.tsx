import { KeyboardControls, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { Physics } from '@react-three/rapier'
import { Suspense, useEffect, useState } from 'react'
import { ModelViewer } from './dev/ModelViewer'
import { keyMap } from './game/controls'
import { useGame } from './game/store'
import { Player } from './player/Player'
import { MonkeySay, NpcSay } from './player/MonkeySay'
import { HUD } from './ui/HUD'
import { CakeGame } from './cake/CakeGame'
import { TableCake } from './cake/TableCake'
import { SnowJob } from './job/SnowJob'
import { TreeGame } from './tree/TreeGame'
import { CocoaGame } from './cocoa/CocoaGame'
import { TableCocoa } from './cocoa/TableCocoa'
import { SnowmanGame } from './snowman/SnowmanGame'
import { SnowmanYard } from './snowman/SnowmanYard'
import { Title } from './ui/Title'
import { Loading } from './ui/Loading'
import { Fade } from './ui/Fade'
import { markWorldReady } from './ui/loadingState'
import { GuideWorld } from './ui/Guide'
import { PartyWorld } from './party/PartyWorld'
import { PartyTrigger, PartyUI } from './party/PartyUI'
import { ShadowTrim } from './world/ShadowTrim'
import { preloadItems } from './items/preload'
import { Phone } from './ui/Phone'
import { Inventory } from './ui/Inventory'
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
  const paused = useGame((s) => s.cakeOpen || s.treeOpen || s.snowmanOpen || s.cocoaOpen)
  const started = useGame((s) => s.started)
  const inParty = useGame((s) => s.party !== null)
  // 프레임이 버거우면 해상도 → 은은한 그늘(AO) 순서로 낮춰요
  const [dpr, setDpr] = useState(1.5)
  const [ao, setAo] = useState(true)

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
        dpr={dpr}
        camera={{ fov: 40, near: 0.1, far: 120, position: [-6, 11, 11] }}
        // 나중에 단체사진 캡처(toDataURL)할 때 필요
        gl={{ preserveDrawingBuffer: true }}
        onCreated={(state) => {
          if (import.meta.env.DEV) (window as unknown as { __r3f?: unknown }).__r3f = state
        }}
      >
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => (dpr > 1 ? setDpr(1) : setAo(false))}
          onIncline={() => setDpr(1.5)}
          onFallback={() => {
            setDpr(1)
            setAo(false)
          }}
        />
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
            <TableCocoa />
            <SnowJob />
            <SnowmanYard />
            <GuideWorld />
            <PartyWorld />
            <Player />
            <WorldReady />
          </Physics>
        </Suspense>
        <Snow />
        {started && <MonkeySay />}
        {started && <NpcSay />}
        <ShadowTrim />
        {/* 맞닿는 곳에 생기는 은은한 그늘 → 인형 디오라마 느낌 */}
        {ao && (
          <EffectComposer multisampling={2}>
            <N8AO aoRadius={0.8} distanceFalloff={0.6} intensity={2.2} color="#4a3628" halfRes quality="performance" />
          </EffectComposer>
        )}
      </Canvas>
      {started && (
        <>
          <PartyTrigger />
          <PartyUI />
          {!inParty && <HUD />}
          <Shop />
          <CakeGame />
          <TreeGame />
          <CocoaGame />
          <SnowmanGame />
          {!inParty && <Phone />}
          {!inParty && <Inventory />}
        </>
      )}
      <Title />
      <Loading />
      <Fade />
    </KeyboardControls>
  )
}

/** Suspense가 풀려서 맵이 실제로 놓이면 알려 줘요 */
function WorldReady() {
  useEffect(() => {
    markWorldReady()
  }, [])
  return null
}
