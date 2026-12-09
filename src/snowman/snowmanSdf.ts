import { Color, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import { snowmanLayout, type SnowDeco, type SnowPart, type SnowPartKind } from '../game/snowman'
import { sdEllipsoid, sdRoundCone, sdSphere, smax, smin, smoothstep } from '../sdf/sdf'
import { buildGeometry } from '../world/geometry'

/**
 * ⛄ 눈사람 한 덩어리 SDF
 * 몸통·머리·당근·단추·나뭇가지·목도리·털모자를 따로 붙이지 않고
 * 전부 부드럽게 녹여 붙인 하나의 말랑한 메쉬로 빚어요. 색은 가장 가까운 부분 색을 칠하고
 * 경계는 살짝 섞어서 바느질 자국처럼 자연스럽게.
 */

type Frame = { part: SnowPart; px: number; py: number; pz: number; m: number[]; reach: number }

const Z = new Vector3(0, 0, 1)
const REACH: Record<SnowPartKind, number> = { carrot: 0.36, coal: 0.08, branch: 0.7 }
const BLEND: Record<SnowPartKind, number> = { carrot: 0.045, coal: 0.014, branch: 0.06 }

/** 장식 하나의 좌표계 (+z가 몸 바깥) — 점을 장식 기준으로 옮기는 역회전 행렬 */
function frameOf(part: SnowPart): Frame {
  const q = new Quaternion().setFromUnitVectors(Z, new Vector3(part.dx, part.dy, part.dz).normalize())
  q.multiply(new Quaternion().setFromAxisAngle(Z, part.spin))
  const inv = new Matrix4().makeRotationFromQuaternion(q).transpose().elements
  return { part, px: part.x, py: part.y, pz: part.z, m: inv, reach: REACH[part.kind] }
}

/** 장식 모양 (장식 좌표계) */
export function partSdf(kind: SnowPartKind, x: number, y: number, z: number) {
  if (kind === 'carrot') return sdRoundCone(x, y, z, [0, 0, -0.04], [0, 0, 0.3], 0.058, 0.012)
  if (kind === 'coal') return sdEllipsoid(x, y, z, [0, 0, 0.004], [0.038, 0.038, 0.026])
  // 통통한 털실 나뭇가지 + 손가락 두 갈래
  let d = sdRoundCone(x, y, z, [0, 0, -0.08], [0, 0.04, 0.48], 0.036, 0.022)
  d = smin(d, sdRoundCone(x, y, z, [0, 0.03, 0.34], [0.07, 0.13, 0.45], 0.019, 0.013), 0.02)
  d = smin(d, sdRoundCone(x, y, z, [0, 0.04, 0.46], [-0.06, 0.12, 0.57], 0.018, 0.012), 0.018)
  d = smin(d, sdRoundCone(x, y, z, [0, 0.04, 0.46], [0.05, -0.01, 0.59], 0.018, 0.012), 0.018)
  return d
}

const local = (f: Frame, x: number, y: number, z: number): [number, number, number] => {
  const dx = x - f.px
  const dy = y - f.py
  const dz = z - f.pz
  const m = f.m
  return [m[0] * dx + m[4] * dy + m[8] * dz, m[1] * dx + m[5] * dy + m[9] * dz, m[2] * dx + m[6] * dy + m[10] * dz]
}

const tmp = new Color()
const cache = new Map<string, BufferGeometry>()

export function snowmanGeometry(base: number, head: number | null, deco: SnowDeco | null | undefined, cell = 0.016): BufferGeometry {
  const key = JSON.stringify([base.toFixed(3), head?.toFixed(3), deco, cell])
  const hit = cache.get(key)
  if (hit) return hit

  const L = snowmanLayout(base, head ?? 0)
  const frames = (deco?.parts ?? []).map(frameOf)
  const h = head ?? 0
  const scarf = head && deco?.scarf ? deco.scarf : null
  const hat = !!(head && deco?.hat)
  // 털모자는 살짝 오른쪽으로 기울여 써요
  const hc = Math.cos(-0.14)
  const hs = Math.sin(-0.14)

  const bodyD = (x: number, y: number, z: number) => {
    let d = sdEllipsoid(x, y, z, [0, L.baseY, 0], [base, base * 0.95, base])
    if (head) d = smin(d, sdSphere(x, y, z, [0, L.headY, 0], head), 0.1)
    return smax(d, -y, 0.04)
  }
  // 목도리: 링을 따로 띄우지 않고 몸 표면을 두껍게 감싼 띠 → 목 주름을 따라 착 감겨요.
  // 꼬리는 몸통 표면을 따라 흘러내리고 끝은 술(프린지)로 갈라져요.
  const SCARF_A = 0.4 // 꼬리가 늘어지는 방향 (정면에서 오른쪽으로)
  const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  const scarfParts = (x: number, y: number, z: number) => {
    const body = bodyD(x, y, z)
    const a = Math.atan2(x, z)
    // 목 둘레 띠: 앞쪽이 살짝 처지고, 뜨개 코마다 볼록
    const yc = L.neckY + h * 0.02 - h * 0.06 * Math.cos(a)
    const puff = 1 + 0.08 * Math.sin(a * 12) * Math.cos((y - yc) * 40)
    const band = smax(body - h * 0.13 * puff, Math.abs(y - yc) - h * 0.21, h * 0.07)
    // 늘어진 꼬리: 몸통 위를 따라 내려오며 살짝 살랑
    const r = Math.hypot(x, z)
    const drop = L.neckY - y
    const center = SCARF_A + 0.07 * Math.sin(drop * 7)
    const arc = Math.abs(wrapAngle(a - center)) * r
    const width = h * (0.22 + 0.03 * Math.min(drop / h, 1.5))
    const bottom = L.neckY - base * 0.62
    const arcN = wrapAngle(a - center) * r
    const fringe = h * 0.09 * (0.5 + 0.5 * Math.cos((arcN / width) * Math.PI * 4))
    const along = Math.max(y - (L.neckY - h * 0.05), bottom - fringe - y)
    const tail = smax(smax(body - h * 0.1, arc - width, h * 0.05), along, h * 0.04)
    // 매듭
    const kx = Math.sin(SCARF_A) * h * 1.05
    const kz = Math.cos(SCARF_A) * h * 1.05
    const knot = sdEllipsoid(x, y, z, [kx, L.neckY - h * 0.08, kz], [h * 0.17, h * 0.15, h * 0.13])
    return { band, tail, knot, a, bottom }
  }
  const scarfD = (x: number, y: number, z: number) => {
    const { band, tail, knot } = scarfParts(x, y, z)
    return smin(smin(band, tail, h * 0.07), knot, h * 0.06)
  }
  // 털모자: 머리 표면을 감싼 뜨개 껍질 + 접어 올린 두툼한 단 + 살짝 처진 꼭지 + 몽실한 방울
  const hatLocal = (x: number, y: number, z: number): [number, number, number] => {
    const dx = x
    const dy = y - L.headY
    return [dx * hc - dy * hs, dx * hs + dy * hc, z]
  }
  const HAT_BRIM = 0.1 // 머리 중심에서 모자 끝단 높이 (h 배)
  const pomC: [number, number, number] = [h * 0.5, h * 1.14, -h * 0.06]
  const hatParts = (x: number, y: number, z: number) => {
    const [a, b, c] = hatLocal(x, y, z)
    const ang = Math.atan2(c, a)
    const sphere = Math.hypot(a, b, c) - h
    const yb = h * HAT_BRIM
    // 뜨개 골 (세로로 오목볼록)
    const rib = 1 + 0.07 * Math.cos(ang * 18)
    const shell = sphere - h * 0.1 * rib
    let cap = smax(shell, yb + h * 0.18 - b, h * 0.05)
    // 꼭지가 옆으로 살짝 처지며 뾰족
    cap = smin(cap, sdRoundCone(a, b, c, [h * 0.05, h * 0.6, 0], [h * 0.42, h * 1.02, -h * 0.05], h * 0.5, h * 0.17), h * 0.24)
    // 접어 올린 단: 더 두툼하고 골이 촘촘
    const cuffShell = sphere - h * 0.17 * (1 + 0.06 * Math.cos(ang * 30))
    const cuff = smax(cuffShell, Math.abs(b - (yb + h * 0.1)) - h * 0.13, h * 0.05)
    // 몽실몽실 방울 (작은 털뭉치가 뭉친 느낌)
    const bump = 0.012 * h * (Math.sin(a * 34) + Math.sin(b * 31) + Math.sin(c * 37))
    const pom = sdSphere(a, b, c, pomC, h * 0.3) + bump
    return { cap, cuff, pom, b, ang }
  }
  const hatD = (x: number, y: number, z: number) => {
    const { cap, cuff, pom } = hatParts(x, y, z)
    return smin(smin(cap, cuff, h * 0.05), pom, h * 0.08)
  }
  const partD = (f: Frame, x: number, y: number, z: number) => {
    const dx = x - f.px
    const dy = y - f.py
    const dz = z - f.pz
    // 멀리 있으면 계산 생략
    if (dx * dx + dy * dy + dz * dz > f.reach * f.reach) return Math.sqrt(dx * dx + dy * dy + dz * dz) - f.reach + 0.05
    const [a, b, c] = local(f, x, y, z)
    return partSdf(f.part.kind, a, b, c)
  }

  const sdf = (x: number, y: number, z: number) => {
    let d = bodyD(x, y, z)
    for (const f of frames) d = smin(d, partD(f, x, y, z), BLEND[f.part.kind])
    if (scarf) d = smin(d, scarfD(x, y, z), 0.035)
    if (hat) d = smin(d, hatD(x, y, z), 0.035)
    return d
  }

  const top = head ? L.top + (hat ? h * 0.5 : 0.05) : base * 1.9
  const wide = base + (frames.some((f) => f.part.kind === 'branch') ? 0.75 : 0.42)
  const geometry = buildGeometry(sdf, { min: [-wide, -0.02, -wide], max: [wide, top + 0.06, wide] }, cell, (x, y, z, _nx, ny, _nz, out) => {
    // 가장 가까운 부분 두 개를 찾아서, 가까운 쪽 색 + 경계는 살짝 섞기
    let best = bodyD(x, y, z)
    let second = Infinity
    let paint: (o: Color) => Color = (o) => o.set('#fbfbf8').lerp(tmp.set('#d7e3ee'), (1 - smoothstep(-0.6, 0.3, ny)) * 0.5 + (1 - smoothstep(0, 0.12, y)) * 0.3)
    let paint2 = paint
    const consider = (d: number, p: (o: Color) => Color) => {
      if (d < best) {
        second = best
        paint2 = paint
        best = d
        paint = p
      } else if (d < second) {
        second = d
        paint2 = p
      }
    }
    for (const f of frames) {
      const d = partD(f, x, y, z)
      if (f.part.kind === 'carrot') {
        const [, , c] = local(f, x, y, z)
        consider(d - 0.004, (o) => {
          o.set('#f26b1d')
          if (Math.abs(Math.sin(c * 70)) < 0.15 && c > 0.04) o.lerp(tmp.set('#c4501a'), 0.6)
          return o
        })
      } else if (f.part.kind === 'coal') consider(d - 0.004, (o) => o.set('#2a2228'))
      else consider(d - 0.004, (o) => o.set('#8a5a3b'))
    }
    if (scarf)
      consider(scarfD(x, y, z) - 0.004, (o) => {
        o.set(scarf)
        const { band, tail, a, bottom } = scarfParts(x, y, z)
        // 띠는 세로 줄무늬, 꼬리는 가로 줄무늬, 끝 술은 살짝 연하게
        const st = band < tail ? Math.sin(a * 14) : Math.sin(y * 48)
        if (st > 0.55) o.lerp(tmp.set('#fffaf3'), 0.55)
        if (band >= tail && y < bottom + h * 0.02) o.lerp(tmp.set('#fffaf3'), 0.25)
        return o
      })
    if (hat)
      consider(hatD(x, y, z) - 0.004, (o) => {
        const { cap, cuff, pom, b, ang } = hatParts(x, y, z)
        if (pom < cap && pom < cuff) return o.set('#fffaf3')
        if (cuff < cap) {
          // 단: 크림색 + 촘촘한 골 그림자
          o.set('#f6e9dc')
          return Math.cos(ang * 30) < -0.5 ? o.lerp(tmp.set('#e3d2c0'), 0.6) : o
        }
        o.set('#d65a4f')
        // 골 그림자 + 하얀 눈꽃 줄 하나
        if (Math.cos(ang * 18) < -0.55) o.lerp(tmp.set('#b9463d'), 0.55)
        const stripe = Math.abs(b - h * 0.62) - h * 0.045
        if (stripe < 0) o.lerp(tmp.set('#fffaf3'), 0.85)
        return o
      })
    paint(out)
    if (second < Infinity) {
      // 경계 0.01 안쪽은 반반 섞여서 부드럽게
      const t = smoothstep(0, 0.012, second - best)
      if (t < 1) out.lerp(paint2(new Color()), (1 - t) * 0.5)
    }
    return out
  })
  cache.set(key, geometry)
  // 너무 쌓이지 않게
  if (cache.size > 12) {
    const first = cache.keys().next().value
    if (first !== undefined && first !== key) {
      cache.get(first)?.dispose()
      cache.delete(first)
    }
  }
  return geometry
}
