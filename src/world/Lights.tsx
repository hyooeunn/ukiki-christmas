/** 크리스마스 아침: 포근한 하늘빛 + 부드러운 햇살 (인형 디오라마 느낌) */
export function Lights() {
  return (
    <>
      <color attach="background" args={['#dfeaf3']} />
      <fog attach="fog" args={['#dfeaf3', 26, 58]} />
      <hemisphereLight args={['#fff6ec', '#c3d2df', 1.5]} />
      <directionalLight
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
    </>
  )
}
