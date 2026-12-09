import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { polygonize, type Bounds, type SdfFn } from '../sdf/sdf'

/** SDF 소품 지오메트리·공용 둥근 상자 (컴포넌트 파일과 분리) */

export type Painter = (x: number, y: number, z: number, nx: number, ny: number, nz: number, out: Color) => void

export function buildGeometry(sdf: SdfFn, bounds: Bounds, cell: number, paint: Painter) {
  const { positions, normals, indices } = polygonize(sdf, bounds, cell)
  const colors = new Float32Array(positions.length)
  const c = new Color()
  for (let i = 0; i < positions.length; i += 3) {
    paint(positions[i], positions[i + 1], positions[i + 2], normals[i], normals[i + 1], normals[i + 2], c)
    colors[i] = c.r
    colors[i + 1] = c.g
    colors[i + 2] = c.b
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  return geo
}

export function lazy<T>(make: () => T) {
  let value: T | undefined
  return () => (value ??= make())
}

const roundedCache = new Map<string, RoundedBoxGeometry>()
export function roundedBox(w: number, h: number, d: number, r = Math.min(w, h, d) * 0.3) {
  const key = `${w}|${h}|${d}|${r}`
  let g = roundedCache.get(key)
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 3, r)
    roundedCache.set(key, g)
  }
  return g
}
