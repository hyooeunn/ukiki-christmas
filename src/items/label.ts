import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three'

/**
 * 펠트 위에 인쇄한 것 같은 라벨 텍스처.
 * draw로 그림(머그, 젖소 무늬 등)을 더 그릴 수 있어요.
 */
type LabelOptions = {
  text: string
  bg: string
  fg: string
  /** 캔버스 비율 (가로/세로) */
  aspect?: number
  /** 글자 크기 (세로 대비) */
  size?: number
  draw?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  /** 글자를 가로 어디에 둘지 (0~1) */
  x?: number
}

const cache = new Map<string, MeshStandardMaterial>()

export function labelMaterial(key: string, opts: LabelOptions) {
  const hit = cache.get(key)
  if (hit) return hit
  const h = 128
  const w = Math.round(h * (opts.aspect ?? 3))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = opts.bg
  ctx.fillRect(0, 0, w, h)
  // 천 느낌: 아주 옅은 점무늬
  for (let i = 0; i < w * h * 0.02; i++) {
    ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '80,50,30'},${Math.random() * 0.07})`
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2)
  }
  opts.draw?.(ctx, w, h)
  ctx.fillStyle = opts.fg
  ctx.font = `800 ${Math.round(h * (opts.size ?? 0.5))}px 'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(opts.text, w * (opts.x ?? 0.5), h / 2 + 4)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  const mat = new MeshStandardMaterial({ map: tex, roughness: 0.95 })
  cache.set(key, mat)
  return mat
}
