import { useEffect, useMemo, useState } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { SoftBox } from './soft'

type Props = {
  text: string
  position: [number, number, number]
  width?: number
  color?: string
}

/** fontsReady는 웹폰트 로드 후 다시 그리기 위한 신호예요 */
function drawText(text: string, bg: string, fontsReady: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#fffaf3'
  if (!fontsReady) ctx.globalAlpha = 0.98
  ctx.font = "800 120px 'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** 펠트 간판 — 3D 공간 안에 있어서 다른 물체에 자연스럽게 가려져요 */
export function FeltSign({ text, position, width = 4, color = '#3f8f62' }: Props) {
  // 웹폰트가 늦게 로드되면 한 번 더 그려요
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && setFontsReady(true))
    return () => {
      alive = false
    }
  }, [])
  const texture = useMemo(() => drawText(text, color, fontsReady), [text, color, fontsReady])
  useEffect(() => () => texture.dispose(), [texture])

  const height = width / 4
  return (
    <group position={position}>
      <SoftBox size={[width + 0.25, height + 0.25, 0.22]} color="#f4e6d4" radius={0.1} />
      <mesh position={[0, 0, 0.115]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.95} />
      </mesh>
    </group>
  )
}
