import { Color, type BufferGeometry } from 'three'
import type { ItemId } from '../game/items'
import {
  sdEllipsoid,
  sdHeart,
  sdRoundBox,
  sdRoundCone,
  sdRoundCylinder,
  sdSphere,
  sdStar5,
  sdTorus,
  sdTorusXY,
  smax,
  smin,
  smoothstep,
  type Bounds,
  type V3,
} from '../sdf/sdf'
import { buildGeometry } from '../world/geometry'

/**
 * 🧺 상품을 SDF 한 덩어리로 빚어요.
 * 도형을 겹쳐 놓지 않고 smin으로 녹여 붙이고, 색·무늬는 표면에 칠해요.
 * 바닥 y = 0, 폭 0.5 안팎.
 */

type Paint = (x: number, y: number, z: number, out: Color) => void
const C = (hex: string) => new Color(hex)

/** 가장 가까운 부위의 색 — 경계는 부드럽게 섞어요 */
function nearest(out: Color, parts: [number, Color][]) {
  let a = parts[0]
  let b: [number, Color] | null = null
  for (const p of parts) {
    if (p[0] < a[0]) {
      b = a
      a = p
    } else if (p !== a && (!b || p[0] < b[0])) b = p
  }
  out.copy(a[1])
  if (b) out.lerp(b[1], 0.5 * (1 - Math.min((b[0] - a[0]) / EDGE, 1)))
  return out
}

/** 무늬 칠하기: d < 0 이 무늬 안쪽, 경계는 부드럽게 */
const EDGE = 0.006
const tmp = new Color()
function ink(out: Color, hex: string, d: number) {
  const t = Math.min(Math.max(0.5 - d / EDGE, 0), 1)
  if (t > 0) out.lerp(tmp.set(hex), t)
  return out
}

/** Y축 회전 후 Z축 회전한 타원체 */
function ellYZ(x: number, y: number, z: number, c: V3, r: V3, ay: number, az: number) {
  const dx = x - c[0]
  const dy = y - c[1]
  const dz = z - c[2]
  const x1 = dx * Math.cos(ay) - dz * Math.sin(ay)
  const z1 = dx * Math.sin(ay) + dz * Math.cos(ay)
  const x2 = x1 * Math.cos(az) + dy * Math.sin(az)
  const y2 = -x1 * Math.sin(az) + dy * Math.cos(az)
  return sdEllipsoid(x2, y2, z1, [0, 0, 0], r)
}

/** 원통 둘레 좌표 (앞쪽 +z가 u=0) */
function cyl(x: number, z: number, r: number) {
  return Math.atan2(x, z) * r
}

const cache = new Map<ItemId, BufferGeometry>()
function make(id: ItemId, sdf: (x: number, y: number, z: number) => number, paint: Paint, bounds: Bounds, cell = 0.0052) {
  const hit = cache.get(id)
  if (hit) return hit
  const g = buildGeometry(sdf, bounds, cell, (x, y, z, _nx, _ny, _nz, out) => paint(x, y, z, out))
  cache.set(id, g)
  return g
}

// ───────────────────────────────── 🍓 딸기
export const SB = { y0: 0.02, h: 0.33, r: 0.155 }
export const profile = (t: number) => Math.pow(Math.sin((Math.PI / 2) * Math.pow(t, 0.6)), 0.9) * Math.sqrt(Math.max(1 - Math.pow(t, 6), 0))
export function berryBody(x: number, y: number, z: number) {
  const rxz = Math.sqrt(x * x + z * z)
  const top = SB.y0 + SB.h
  if (y < SB.y0) return Math.sqrt(rxz * rxz + (SB.y0 - y) ** 2)
  if (y > top) return Math.sqrt(rxz * rxz + (y - top) ** 2)
  return (rxz - SB.r * profile((y - SB.y0) / SB.h)) * 0.75
}
const LEAF_N = 6
export function berryLeaves(x: number, y: number, z: number) {
  let d = Infinity
  for (let i = 0; i < LEAF_N; i++) {
    const a = (i / LEAF_N) * Math.PI * 2
    const c: V3 = [0.072 * Math.cos(a), 0.34, 0.072 * Math.sin(a)]
    d = smin(d, ellYZ(x, y, z, c, [0.088, 0.017, 0.037], -a, -0.38), 0.02)
  }
  return d
}
export const berryStem = (x: number, y: number, z: number) => sdRoundCone(x, y, z, [0, 0.34, 0], [0.03, 0.43, 0.005], 0.017, 0.013)
export const SEEDS: V3[] = (() => {
  const out: V3[] = []
  for (let row = 0; row < 5; row++) {
    const y = 0.07 + row * 0.052
    const n = 6 + Math.round(Math.sin(((row + 0.5) / 5) * Math.PI) * 4)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (row % 2) * (Math.PI / n)
      let r = 0
      while (r < 0.3 && berryBody(Math.cos(a) * r, y, Math.sin(a) * r) < 0) r += 0.0015
      out.push([Math.cos(a) * r, y, Math.sin(a) * r])
    }
  }
  return out
})()
const strawberry = () =>
  make(
    'strawberry',
    (x, y, z) => {
      let s = berryBody(x, y, z)
      // 씨 자리는 살짝 오목하게
      for (const p of SEEDS) {
        if (Math.abs(y - p[1]) > 0.03) continue
        s = smax(s, -sdEllipsoid(x, y, z, p, [0.009, 0.012, 0.009]), 0.006)
      }
      s = smin(s, berryLeaves(x, y, z), 0.025)
      return smin(s, berryStem(x, y, z), 0.015)
    },
    (x, y, z, out) => {
      const leaf = berryLeaves(x, y, z)
      const stem = berryStem(x, y, z)
      const body = berryBody(x, y, z)
      out.copy(C('#d22f45')).lerp(C('#e63a4d'), smoothstep(0.03, 0.22, y))
      ink(out, '#5fae6e', leaf - body + 0.002)
      ink(out, '#4f8a63', stem - Math.min(body, leaf) + 0.002)
      if (Math.min(leaf, stem) < body - 0.004) return out
      let seed = Infinity
      for (const p of SEEDS) seed = Math.min(seed, Math.hypot(x - p[0], y - p[1], z - p[2]) - 0.012)
      return ink(out, '#ffe6a6', seed)
    },
    { min: [-0.2, -0.01, -0.2], max: [0.2, 0.45, 0.2] },
    0.0048,
  )

// ───────────────────────────────── 🍫 초콜릿
const SQUARES: V3[] = [
  [-0.16, 0.07, -0.07],
  [-0.16, 0.07, 0.07],
  [0, 0.07, -0.07],
  [0, 0.07, 0.07],
  [0.16, 0.07, -0.07],
]
const chocolate = () => {
  const slab = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [0, 0.03, 0], [0.24, 0.03, 0.15], 0.02)
  const squares = (x: number, y: number, z: number) => {
    let d = Infinity
    for (const p of SQUARES) d = Math.min(d, sdRoundBox(x, y, z, p, [0.062, 0.022, 0.056], 0.02))
    return d
  }
  const piece = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [0.31, 0.03, 0.18], [0.064, 0.026, 0.056], 0.02)
  const foil = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [-0.05, 0.062, 0], [0.1, 0.06, 0.158], 0.025)
  const wrap = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [-0.15, 0.066, 0], [0.1, 0.065, 0.162], 0.03)
  return make(
    'chocolate',
    (x, y, z) => {
      let s = smin(slab(x, y, z), squares(x, y, z), 0.015)
      s = smin(s, foil(x, y, z), 0.012)
      s = smin(s, wrap(x, y, z), 0.012)
      return Math.min(s, piece(x, y, z))
    },
    (x, y, z, out) => {
      const w = wrap(x, y, z)
      const f = foil(x, y, z)
      const choc = Math.min(slab(x, y, z), squares(x, y, z), piece(x, y, z))
      nearest(out, [
        [w, C('#d65a4f')],
        [f + 0.003, C('#e3b85a')],
        [choc + 0.004, y > 0.055 || piece(x, y, z) < 0.01 ? C('#8a5434') : C('#6f4128')],
      ])
      if (w <= Math.min(f, choc)) {
        // 포장지 금색 띠 + 하트
        ink(out, '#f5d06b', Math.min(Math.abs(x + 0.22), Math.abs(x + 0.08)) - 0.012)
        if (y > 0.12) ink(out, '#fff4e0', sdHeart((x + 0.15) / 0.06, (z + 0.03) / 0.06) * 0.06)
      }
      return out
    },
    { min: [-0.27, -0.01, -0.18], max: [0.4, 0.15, 0.26] },
  )
}

// ───────────────────────────────── 🥛 생크림
const cream = () => {
  const tub = (x: number, y: number, z: number) => sdRoundCylinder(x, y, z, [0, 0.12, 0], 0.155, 0.12, 0.022)
  const lid = (x: number, y: number, z: number) =>
    smin(sdRoundCylinder(x, y, z, [0, 0.248, 0], 0.172, 0.018, 0.012), sdRoundBox(x, y, z, [0, 0.244, 0.18], [0.03, 0.008, 0.03], 0.007), 0.012)
  const swirl = (x: number, y: number, z: number) => {
    let d = sdTorus(x, y, z, [0, 0.29, 0], 0.085, 0.032)
    d = smin(d, sdTorus(x, y, z, [0, 0.326, 0], 0.06, 0.028), 0.02)
    d = smin(d, sdTorus(x, y, z, [0, 0.356, 0], 0.037, 0.024), 0.02)
    return smin(d, sdEllipsoid(x, y, z, [0, 0.39, 0], [0.03, 0.045, 0.03]), 0.02)
  }
  return make(
    'cream',
    (x, y, z) => smin(smin(tub(x, y, z), lid(x, y, z), 0.01), swirl(x, y, z), 0.025),
    (x, y, z, out) => {
      const t = tub(x, y, z)
      const l = lid(x, y, z)
      const s = swirl(x, y, z)
      nearest(out, [
        [t, C('#fbf8f2')],
        [l + 0.002, C('#f2a6a0')],
        [s, C('#fffaf2')],
      ])
      if (t < Math.min(l, s)) {
        ink(out, '#a9cfe6', Math.abs(y - 0.117) - 0.047)
        // 물방울 무늬
        const u = cyl(x, z, 0.155)
        for (const cu of [-0.075, 0, 0.075]) {
          const dx = u - cu
          const dy = y - 0.11
          ink(out, '#fffaf2', Math.min(Math.hypot(dx, dy) - 0.02, Math.max(Math.abs(dx) * 1.6 + dy - 0.035, -dy)))
        }
      }
      return out
    },
    { min: [-0.2, -0.01, -0.2], max: [0.2, 0.45, 0.24] },
  )
}

// ───────────────────────────────── 🫐 블루베리
const BERRIES: V3[] = [
  [-0.1, 0.15, -0.06],
  [0.0, 0.15, -0.07],
  [0.1, 0.15, -0.06],
  [-0.06, 0.15, 0.05],
  [0.05, 0.15, 0.06],
  [0.0, 0.222, -0.005],
  [-0.1, 0.218, 0.0],
]
const blueberry = () => {
  const box = (x: number, y: number, z: number) => {
    let d = sdRoundBox(x, y, z, [0, 0.065, 0], [0.18, 0.065, 0.135], 0.035)
    for (const gx of [-0.12, -0.04, 0.04, 0.12]) {
      for (const gz of [-0.137, 0.137]) d = smax(d, -sdRoundBox(x, y, z, [gx, 0.07, gz], [0.008, 0.045, 0.012], 0.006), 0.008)
    }
    return d
  }
  const berries = (x: number, y: number, z: number) => {
    let d = Infinity
    for (const p of BERRIES) d = smin(d, sdEllipsoid(x, y, z, p, [0.056, 0.052, 0.056]), 0.012)
    for (const p of BERRIES) d = smax(d, -sdSphere(x, y, z, [p[0], p[1] + 0.058, p[2]], 0.016), 0.01)
    return d
  }
  const leaf = (x: number, y: number, z: number) => ellYZ(x, y, z, [0.11, 0.25, 0.04], [0.065, 0.013, 0.03], 0.6, 0.3)
  const tag = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [0.1, 0.07, 0.137], [0.055, 0.03, 0.006], 0.006)
  return make(
    'blueberry',
    (x, y, z) => {
      let s = smin(box(x, y, z), berries(x, y, z), 0.02)
      s = smin(s, leaf(x, y, z), 0.012)
      return smin(s, tag(x, y, z), 0.005)
    },
    (x, y, z, out) => {
      const b = berries(x, y, z)
      nearest(out, [
        [box(x, y, z), C('#e8f0f6')],
        [b, C('#4a58a0')],
        [leaf(x, y, z), C('#6aa57a')],
        [tag(x, y, z) - 0.001, C('#f5d06b')],
      ])
      if (b < box(x, y, z)) {
        let crown = Infinity
        for (const p of BERRIES) crown = Math.min(crown, Math.hypot(x - p[0], y - p[1] - 0.05, z - p[2]) - 0.028)
        ink(out, '#2d335f', crown)
      }
      return out
    },
    { min: [-0.22, -0.01, -0.18], max: [0.22, 0.3, 0.18] },
  )
}

// ───────────────────────────────── 💡 반짝 전구
const BULB_COLORS = ['#ff7b6b', '#ffd36b', '#7fd0a0', '#7fb6ff', '#ffa3d1'].map(C)
const BULB_POS: V3[] = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 9) * Math.PI * 2
  return [Math.cos(a) * 0.205, 0.07 + (i % 3) * 0.025, Math.sin(a) * 0.205] as V3
})
const lights = () => {
  const coil = (x: number, y: number, z: number) => {
    let d = Infinity
    ;[0.04, 0.075, 0.11].forEach((cy, k) => (d = smin(d, sdTorus(x, y, z, [0, cy, 0], 0.165 - k * 0.005, 0.017), 0.012)))
    d = smin(d, sdRoundCone(x, y, z, [0.17, 0.07, 0.04], [0.24, 0.05, 0.12], 0.012, 0.012), 0.01)
    d = smin(d, sdRoundCone(x, y, z, [0.24, 0.05, 0.12], [0.2, 0.03, 0.22], 0.012, 0.012), 0.01)
    return d
  }
  const bulbs = (x: number, y: number, z: number) => {
    let d = Infinity
    for (const p of BULB_POS) d = Math.min(d, sdEllipsoid(x, y, z, p, [0.032, 0.042, 0.032]))
    return d
  }
  const plug = (x: number, y: number, z: number) =>
    smin(sdRoundBox(x, y, z, [0.17, 0.03, 0.24], [0.036, 0.024, 0.028], 0.012), sdRoundBox(x, y, z, [0.125, 0.03, 0.24], [0.022, 0.004, 0.016], 0.003), 0.004)
  return make(
    'lights',
    (x, y, z) => smin(smin(coil(x, y, z), bulbs(x, y, z), 0.025), plug(x, y, z), 0.012),
    (x, y, z, out) => {
      const b = bulbs(x, y, z)
      const p = plug(x, y, z)
      nearest(out, [
        [coil(x, y, z), C('#3f6b4c')],
        [b - 0.004, C('#fff')],
        [p, x < 0.14 ? C('#c9a64a') : C('#fbf1e3')],
      ])
      if (b - 0.004 < Math.min(coil(x, y, z), p)) {
        let k = 0
        let best = Infinity
        BULB_POS.forEach((q, i) => {
          const d = Math.hypot(x - q[0], y - q[1], z - q[2])
          if (d < best) {
            best = d
            k = i
          }
        })
        out.copy(BULB_COLORS[k % BULB_COLORS.length])
      }
      return out
    },
    { min: [-0.26, -0.01, -0.26], max: [0.28, 0.17, 0.3] },
  )
}

// ───────────────────────────────── ⭐ 커다란 별 (폭신한 별 쿠션)
const star = () => {
  const s2 = (x: number, z: number) => sdStar5(x, -z, 0.25, 0.48) - 0.03
  const sdf = (x: number, y: number, z: number) => {
    const d2 = s2(x, z)
    // 가운데가 두툼한 쿠션
    const half = 0.035 + Math.max(-d2, 0) * 0.35
    const dy = Math.abs(y - 0.075) - half
    return (Math.min(Math.max(d2, dy), 0) + Math.hypot(Math.max(d2, 0), Math.max(dy, 0))) * 0.8 - 0.012
  }
  const loop = (x: number, y: number, z: number) => sdTorusXY(x, y, z, [0, 0.075, -0.3], 0.035, 0.009)
  return make(
    'star',
    (x, y, z) => smin(sdf(x, y, z), loop(x, y, z), 0.01),
    (x, y, z, out) => {
      out.set('#f7d35a')
      ink(out, '#e9ad3c', -(s2(x, z) + 0.05))
      return ink(out, '#d65a4f', loop(x, y, z) - sdf(x, y, z))
    },
    { min: [-0.3, -0.01, -0.36], max: [0.3, 0.2, 0.3] },
  )
}

// ───────────────────────────────── 🔴 오너먼트 상자
const ORN = [
  { x: -0.14, c: C('#d65a4f'), band: C('#fbf1e3') },
  { x: 0, c: C('#f5d06b'), band: C('#d65a4f') },
  { x: 0.14, c: C('#7fb6ff'), band: C('#fbf1e3') },
]
const ornaments = () => {
  const box = (x: number, y: number, z: number) => {
    let d = sdRoundBox(x, y, z, [0, 0.05, 0], [0.23, 0.05, 0.11], 0.025)
    for (const o of ORN) d = smax(d, -sdRoundBox(x, y, z, [o.x, 0.09, 0], [0.058, 0.045, 0.085], 0.025), 0.01)
    return d
  }
  const lid = (x: number, y: number, z: number) => {
    // 뒤쪽 경첩에서 뒤로 젖혀진 뚜껑
    const dy = y - 0.09
    const dz = z + 0.11
    const a = 1.25
    const ly = dy * Math.cos(a) - dz * Math.sin(a)
    const lz = dy * Math.sin(a) + dz * Math.cos(a)
    return sdRoundBox(x, ly, lz, [0, 0, -0.115], [0.235, 0.017, 0.115], 0.015)
  }
  const balls = (x: number, y: number, z: number) => {
    let d = Infinity
    for (const o of ORN) {
      d = Math.min(d, sdSphere(x, y, z, [o.x, 0.155, 0.01], 0.068))
      d = smin(d, sdRoundCylinder(x, y, z, [o.x, 0.228, 0.01], 0.02, 0.012, 0.005), 0.008)
      d = smin(d, sdTorusXY(x, y, z, [o.x, 0.256, 0.01], 0.013, 0.004), 0.004)
    }
    return d
  }
  return make(
    'ornaments',
    (x, y, z) => smin(smin(box(x, y, z), lid(x, y, z), 0.015), balls(x, y, z), 0.015),
    (x, y, z, out) => {
      const b = balls(x, y, z)
      const l = lid(x, y, z)
      const bx = box(x, y, z)
      if (l < Math.min(b, bx)) return out.set(Math.abs(x) < 0.03 ? '#5d9a6c' : '#d65a4f')
      if (bx < b) return out.set('#fbf1e3')
      const o = ORN.reduce((p, q) => (Math.abs(q.x - x) < Math.abs(p.x - x) ? q : p))
      out.copy(o.c)
      ink(out, '#' + o.band.getHexString(), Math.abs(y - 0.155) - 0.011)
      return ink(out, '#c9a64a', 0.215 - y)
    },
    { min: [-0.27, -0.01, -0.36], max: [0.27, 0.3, 0.15] },
  )
}

// ───────────────────────────────── ☕ 코코아
const cocoa = () => {
  const tin = (x: number, y: number, z: number) => sdRoundCylinder(x, y, z, [0, 0.15, 0], 0.15, 0.15, 0.018)
  const lid = (x: number, y: number, z: number) =>
    smin(sdRoundCylinder(x, y, z, [0, 0.318, 0], 0.158, 0.018, 0.01), sdTorus(x, y, z, [0, 0.336, 0], 0.15, 0.009), 0.006)
  const spoon = (x: number, y: number, z: number) =>
    smin(sdRoundCone(x, y, z, [-0.1, 0.348, -0.05], [0.035, 0.352, 0.04], 0.011, 0.01), sdEllipsoid(x, y, z, [0.07, 0.354, 0.065], [0.04, 0.015, 0.034]), 0.012)
  return make(
    'cocoa',
    (x, y, z) => smin(smin(tin(x, y, z), lid(x, y, z), 0.008), spoon(x, y, z), 0.006),
    (x, y, z, out) => {
      const t = tin(x, y, z)
      const l = lid(x, y, z)
      const s = spoon(x, y, z)
      nearest(out, [
        [t, C('#8a5434')],
        [l, y > 0.33 ? C('#5a331f') : C('#6b3e26')],
        [s, C('#c9955f')],
      ])
      if (t < Math.min(l, s)) {
        ink(out, '#f3d2b3', Math.abs(y - 0.155) - 0.065)
        const u = cyl(x, z, 0.15)
        for (const cu of [-0.06, 0, 0.06]) ink(out, '#d65a4f', sdHeart((u - cu) / 0.04, (y - 0.13) / 0.04) * 0.04)
      }
      return out
    },
    { min: [-0.19, -0.01, -0.19], max: [0.19, 0.4, 0.19] },
  )
}

// ───────────────────────────────── 🥛 우유팩
const SPOTS: [number, number, number][] = [
  [-0.06, 0.2, 0.035],
  [0.05, 0.14, 0.045],
  [-0.04, 0.09, 0.025],
  [0.07, 0.24, 0.022],
]
const milk = () => {
  const body = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [0, 0.15, 0], [0.12, 0.15, 0.12], 0.03)
  const roof = (x: number, y: number, z: number) => {
    // 박공 지붕: 2D 삼각형을 z 방향으로 늘이기
    const e1 = 0.29 - y
    const n = Math.hypot(0.1, 0.12)
    const e2 = (0.1 * (x - 0.12) + 0.12 * (y - 0.29)) / n
    const e3 = (-0.1 * (x + 0.12) + 0.12 * (y - 0.29)) / n
    const d2 = Math.max(e1, e2, e3)
    const dz = Math.abs(z) - 0.11
    return Math.min(Math.max(d2, dz), 0) + Math.hypot(Math.max(d2, 0), Math.max(dz, 0)) - 0.012
  }
  const fin = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [0, 0.405, 0], [0.012, 0.025, 0.115], 0.008)
  const cap = (x: number, y: number, z: number) => sdRoundCylinder(x, y, z, [0.055, 0.355, 0.05], 0.028, 0.012, 0.008)
  return make(
    'milk',
    (x, y, z) => {
      let s = smin(body(x, y, z), roof(x, y, z), 0.02)
      s = smin(s, fin(x, y, z), 0.012)
      return smin(s, cap(x, y, z), 0.01)
    },
    (x, y, z, out) => {
      if (cap(x, y, z) < Math.min(body(x, y, z), roof(x, y, z)) - 0.001) return out.set('#7fb6ff')
      out.set('#fbfbf8')
      // 젖소 무늬 (앞·옆면)
      const u = z > Math.abs(x) ? x : Math.abs(x) > Math.abs(z) ? z * Math.sign(x) + 0.03 : x
      let spot = Infinity
      for (const [sx, sy, r] of SPOTS) spot = Math.min(spot, Math.hypot((u - sx) * 0.8, y - sy) - r)
      if (y < 0.29) ink(out, '#33333b', spot)
      ink(out, '#7fb6ff', y - 0.06)
      return ink(out, '#eef3f7', 0.29 - y)
    },
    { min: [-0.16, -0.01, -0.16], max: [0.16, 0.45, 0.16] },
  )
}

// ───────────────────────────────── ☁️ 마시멜로
const MALLOWS: { p: V3; c: Color }[] = [
  { p: [-0.1, 0.1, 0.07], c: C('#fffaf2') },
  { p: [0.0, 0.085, 0.075], c: C('#ffd1dc') },
  { p: [0.1, 0.1, 0.07], c: C('#fffaf2') },
  { p: [-0.05, 0.155, 0.07], c: C('#ffe6a8') },
  { p: [0.055, 0.16, 0.07], c: C('#ffd1dc') },
]
const marshmallow = () => {
  const bag = (x: number, y: number, z: number) => sdRoundBox(x, y, z, [0, 0.14, 0], [0.2, 0.14, 0.08], 0.07)
  const crimp = (x: number, y: number, z: number) => {
    // 지그재그로 봉한 윗부분
    const zig = Math.abs(Math.sin(x * 70)) * 0.012
    return sdRoundBox(x, y - zig, z, [0, 0.29, 0], [0.18, 0.022, 0.025], 0.01)
  }
  const mallows = (x: number, y: number, z: number) => {
    let d = Infinity
    for (const m of MALLOWS) d = Math.min(d, sdRoundCylinder(x, z, y, [m.p[0], m.p[2], m.p[1]], 0.032, 0.02, 0.012))
    return d
  }
  return make(
    'marshmallow',
    (x, y, z) => smin(smin(bag(x, y, z), crimp(x, y, z), 0.025), mallows(x, y, z), 0.014),
    (x, y, z, out) => {
      const m = mallows(x, y, z)
      const b = bag(x, y, z)
      if (crimp(x, y, z) < b - 0.002) return out.set('#f2a6b8')
      if (m < b) {
        const k = MALLOWS.reduce((p, q) => (Math.hypot(q.p[0] - x, q.p[1] - y) < Math.hypot(p.p[0] - x, p.p[1] - y) ? q : p))
        return out.copy(k.c)
      }
      out.set('#ffd1dc')
      if (z > 0.04) {
        ink(out, '#fff0f3', Math.max(Math.abs(x) - 0.16, Math.abs(y - 0.125) - 0.075))
        ink(out, '#f2a6b8', Math.abs(y - 0.235) - 0.02)
        ink(out, '#fffaf2', Math.hypot(((x + 0.2) % 0.05) - 0.025, y - 0.235) - 0.012)
      }
      return out
    },
    { min: [-0.24, -0.01, -0.12], max: [0.24, 0.34, 0.14] },
  )
}

export const ITEM_GEOMETRY: Record<ItemId, () => BufferGeometry> = {
  strawberry,
  chocolate,
  cream,
  blueberry,
  lights,
  star,
  ornaments,
  cocoa,
  milk,
  marshmallow,
}
