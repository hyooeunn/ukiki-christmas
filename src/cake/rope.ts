import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'

/**
 * 〰 짤주머니로 쭉 짠 크림 줄
 * 지나간 점들을 부드러운 곡선으로 잇고, 별깍지 톱니가 빙글 꼬인 단면을 둘러요.
 * 시작·끝은 동그랗게 오므려요.
 */

export const ROPE_R = 0.03
const RIDGES = 7
const SIDES = 28

export function buildRope(pts: number[]): BufferGeometry | null {
  const n = pts.length / 3
  if (n < 2) return null
  const points: Vector3[] = []
  for (let i = 0; i < n; i++) points.push(new Vector3(pts[i * 3], pts[i * 3 + 1] + ROPE_R * 0.7, pts[i * 3 + 2]))
  const curve = new CatmullRomCurve3(points, false, 'centripetal')
  const length = Math.max(curve.getLength(), 0.001)
  const segs = Math.max(6, Math.ceil(length / 0.006))
  const frames = curve.computeFrenetFrames(segs, false)

  const pos: number[] = []
  const nor: number[] = []
  const idx: number[] = []
  const p = new Vector3()
  const end = Math.min(0.035, length / 2)

  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    curve.getPointAt(t, p)
    const d = t * length
    // 끝으로 갈수록 동그랗게 오므리기
    const e = Math.min(d, length - d) / end
    const taper = e >= 1 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e)))
    const N = frames.normals[i]
    const B = frames.binormals[i]
    for (let j = 0; j <= SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2
      const ridge = 1 + 0.2 * Math.cos(a * RIDGES + d * 70)
      const r = ROPE_R * Math.max(taper, 0.08) * ridge
      const cx = Math.cos(a)
      const sy = Math.sin(a)
      const nx = cx * N.x + sy * B.x
      const ny = cx * N.y + sy * B.y
      const nz = cx * N.z + sy * B.z
      pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r)
      nor.push(nx, ny, nz)
    }
  }
  const row = SIDES + 1
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < SIDES; j++) {
      const a = i * row + j
      const b = a + row
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }

  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setIndex(idx)
  return g
}
