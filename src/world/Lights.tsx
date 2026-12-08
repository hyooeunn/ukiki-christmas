/** 크리스마스 아침: 차가운 하늘빛 + 따뜻한 햇살 */
export function Lights() {
  return (
    <>
      <color attach="background" args={['#cfe4f3']} />
      <fog attach="fog" args={['#cfe4f3', 28, 60]} />
      <hemisphereLight args={['#fff4e6', '#9fb6cc', 1.1]} />
      <directionalLight
        castShadow
        position={[10, 18, 8]}
        intensity={2.8}
        color="#fff1dc"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={22}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={60}
      />
    </>
  )
}
