import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Color, DirectionalLight, Fog, HemisphereLight, PointLight } from 'three'
import { useGame } from '../game/store'
import { createSky, glows, lampBulbMaterial, sampleSky, skyNight } from './timeOfDay'

/** 밤이 되면 켜지는 따뜻한 실내등 (내 방, 거실, 부엌, 마트) */
// 조명 하나하나가 모든 재질을 무겁게 해서, 집 하나 + 마트 하나만 (넓게 비추게)
const INDOOR_LIGHTS: [number, number, number][] = [
  [1, 2.9, 1.5],
  [0, 2.8, -24],
]

// 씬에 하나뿐이라 모듈에 둬요 (매 프레임 새로 만들지 않게)
const TITLE_MINUTES = 16 * 60 + 50
const target = createSky()
const current = sampleSky(useGame.getState().started ? useGame.getState().minutes : TITLE_MINUTES, createSky())

/**
 * 시간에 따라 바뀌는 하늘과 빛.
 * 시계가 갑자기 몇 시간 넘어가도 몇 초에 걸쳐 노을이 지듯 부드럽게 바뀌어요.
 */
export function Lights() {
  const bg = useRef<Color>(null)
  const fog = useRef<Fog>(null)
  const sun = useRef<DirectionalLight>(null)
  const hemi = useRef<HemisphereLight>(null)
  const indoor = useRef<(PointLight | null)[]>([])


  useFrame((_, delta) => {
    // 시작 화면은 창문에 불이 켜지는 해 질 녘으로
    const g = useGame.getState()
    sampleSky(g.started ? g.minutes : TITLE_MINUTES, target)
    const k = 1 - Math.exp(-1.6 * Math.min(delta, 0.1))
    current.sky.lerp(target.sky, k)
    current.sun.lerp(target.sun, k)
    current.hemiSky.lerp(target.hemiSky, k)
    current.hemiGround.lerp(target.hemiGround, k)
    current.sunPos.lerp(target.sunPos, k)
    current.sunIntensity += (target.sunIntensity - current.sunIntensity) * k
    current.hemiIntensity += (target.hemiIntensity - current.hemiIntensity) * k
    current.night += (target.night - current.night) * k

    bg.current?.copy(current.sky)
    fog.current?.color.copy(current.sky)
    if (sun.current) {
      sun.current.color.copy(current.sun)
      sun.current.intensity = current.sunIntensity
      sun.current.position.copy(current.sunPos)
    }
    if (hemi.current) {
      hemi.current.color.copy(current.hemiSky)
      hemi.current.groundColor.copy(current.hemiGround)
      hemi.current.intensity = current.hemiIntensity
    }
    lampBulbMaterial.emissiveIntensity = 0.3 + current.night * 2.7
    skyNight.value = current.night
    for (const g of glows) g.material.emissiveIntensity = g.day + (g.night - g.day) * current.night
    for (const light of indoor.current) if (light) light.intensity = current.night * 12
  })

  return (
    <>
      <color ref={bg} attach="background" args={['#dfeaf3']} />
      <fog ref={fog} attach="fog" args={['#dfeaf3', 26, 58]} />
      <hemisphereLight ref={hemi} args={['#fff6ec', '#c3d2df', 1.5]} />
      <directionalLight
        ref={sun}
        castShadow
        position={[8, 16, 10]}
        intensity={2.1}
        color="#fff0dc"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={6}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={22}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={60}
      />
      {/* 반대편에서 살짝 채워 주는 빛 → 그림자 쪽도 칙칙하지 않게 */}
      <directionalLight position={[-10, 8, -6]} intensity={0.5} color="#dfe9ff" />
      {INDOOR_LIGHTS.map((p, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            indoor.current[i] = l
          }}
          position={p}
          color="#ffc988"
          intensity={0}
          distance={15}
          decay={1.4}
        />
      ))}
    </>
  )
}
