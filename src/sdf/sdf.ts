/**
 * SDF(부호 있는 거리 함수) 유틸.
 * 도형을 따로 붙이는 대신 수식으로 정의하고 smin으로 "녹여서" 합친 뒤,
 * polygonize로 이음새 없는 메쉬 하나를 뽑아내요.
 */

export type V3 = readonly [number, number, number]

/** 부드러운 합집합 — k가 클수록 이음새가 넓고 둥글게 녹아요 */
export function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/** Math.hypot은 V8에서 아주 느려서 직접 계산해요 */
export function len3(x: number, y: number, z: number) {
  return Math.sqrt(x * x + y * y + z * z)
}

export function sdSphere(x: number, y: number, z: number, c: V3, r: number) {
  return len3(x - c[0], y - c[1], z - c[2]) - r
}

/** 타원체 (근사, 실사용에 충분히 정확) */
export function sdEllipsoid(x: number, y: number, z: number, c: V3, r: V3) {
  const px = (x - c[0]) / r[0]
  const py = (y - c[1]) / r[1]
  const pz = (z - c[2]) / r[2]
  const k0 = len3(px, py, pz)
  const k1 = len3(px / r[0], py / r[1], pz / r[2])
  return k1 === 0 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1
}

/** 두 점 사이의 원기둥+반구 */
export function sdCapsule(x: number, y: number, z: number, a: V3, b: V3, r: number) {
  return sdRoundCone(x, y, z, a, b, r, r)
}

/** 끝 반지름이 다른 캡슐 (팔, 다리, 꼬리, 모자에 사용) */
export function sdRoundCone(
  x: number,
  y: number,
  z: number,
  a: V3,
  b: V3,
  ra: number,
  rb: number,
) {
  const bax = b[0] - a[0]
  const bay = b[1] - a[1]
  const baz = b[2] - a[2]
  const pax = x - a[0]
  const pay = y - a[1]
  const paz = z - a[2]
  const l2 = bax * bax + bay * bay + baz * baz
  const h = Math.min(Math.max((pax * bax + pay * bay + paz * baz) / l2, 0), 1)
  const dx = pax - bax * h
  const dy = pay - bay * h
  const dz = paz - baz * h
  return len3(dx, dy, dz) - (ra + (rb - ra) * h)
}

/** XZ 평면에 누운 도넛 (목도리, 모자 테두리) */
export function sdTorus(x: number, y: number, z: number, c: V3, major: number, minor: number) {
  const dx = x - c[0]
  const dz = z - c[2]
  const qx = Math.sqrt(dx * dx + dz * dz) - major
  const qy = y - c[1]
  return Math.sqrt(qx * qx + qy * qy) - minor
}

export type SdfFn = (x: number, y: number, z: number) => number

export type Bounds = { min: V3; max: V3 }

/**
 * Surface Nets 방식으로 SDF 표면을 메쉬로 추출해요.
 * - 셀마다 꼭짓점 하나 → 부드러운 메쉬
 * - 꼭짓점을 표면 위로 투영하고, 법선은 SDF 기울기로 계산 → 매끈한 음영
 */
export function polygonize(sdf: SdfFn, bounds: Bounds, cell: number) {
  const [x0, y0, z0] = bounds.min
  const nx = Math.ceil((bounds.max[0] - x0) / cell) + 1
  const ny = Math.ceil((bounds.max[1] - y0) / cell) + 1
  const nz = Math.ceil((bounds.max[2] - z0) / cell) + 1
  const idx = (i: number, j: number, k: number) => i + nx * (j + ny * k)

  // 거친 격자(4칸 간격)로 먼저 재고, 표면 근처만 촘촘하게 계산 → 훨씬 빨라요.
  // SDF는 거리라서 |f(c)| > 거리(p, c)면 p의 부호는 c와 같다는 성질을 이용해요.
  const S = 4
  const cnx = Math.ceil(nx / S) + 1
  const cny = Math.ceil(ny / S) + 1
  const cnz = Math.ceil(nz / S) + 1
  const coarse = new Float32Array(cnx * cny * cnz)
  for (let k = 0; k < cnz; k++)
    for (let j = 0; j < cny; j++)
      for (let i = 0; i < cnx; i++)
        coarse[i + cnx * (j + cny * k)] = sdf(x0 + i * S * cell, y0 + j * S * cell, z0 + k * S * cell)

  const band = S * cell * 1.8
  const values = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const c = coarse[Math.round(i / S) + cnx * (Math.round(j / S) + cny * Math.round(k / S))]
        values[idx(i, j, k)] = Math.abs(c) > band ? c : sdf(x0 + i * cell, y0 + j * cell, z0 + k * cell)
      }

  const cellVertex = new Int32Array(nx * ny * nz).fill(-1)
  const positions: number[] = []

  // 셀 8개 꼭짓점 오프셋과 12개 모서리
  const corners = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ]
  const edges = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ]
  const cv = new Float32Array(8)

  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let mask = 0
        for (let c = 0; c < 8; c++) {
          const [ci, cj, ck] = corners[c]
          cv[c] = values[idx(i + ci, j + cj, k + ck)]
          if (cv[c] < 0) mask |= 1 << c
        }
        if (mask === 0 || mask === 255) continue

        let sx = 0
        let sy = 0
        let sz = 0
        let n = 0
        for (const [a, b] of edges) {
          const va = cv[a]
          const vb = cv[b]
          if (va < 0 === vb < 0) continue
          const t = va / (va - vb)
          const [ai, aj, ak] = corners[a]
          const [bi, bj, bk] = corners[b]
          sx += ai + (bi - ai) * t
          sy += aj + (bj - aj) * t
          sz += ak + (bk - ak) * t
          n++
        }
        let px = x0 + (i + sx / n) * cell
        let py = y0 + (j + sy / n) * cell
        let pz = z0 + (k + sz / n) * cell

        // 표면 위로 살짝 끌어당기기
        for (let it = 0; it < 2; it++) {
          const d = sdf(px, py, pz)
          const [gx, gy, gz] = gradient(sdf, px, py, pz, cell * 0.5)
          px -= d * gx
          py -= d * gy
          pz -= d * gz
        }

        cellVertex[idx(i, j, k)] = positions.length / 3
        positions.push(px, py, pz)
      }

  const indices: number[] = []
  const tri = (a: number, b: number, c: number) => {
    // 삼각형 방향이 바깥(SDF 기울기 방향)을 보도록 맞추기 — 외곽선(뒷면 렌더)에 필요
    const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2]
    const bx = positions[b * 3], by = positions[b * 3 + 1], bz = positions[b * 3 + 2]
    const cx = positions[c * 3], cy = positions[c * 3 + 1], cz = positions[c * 3 + 2]
    const ux = bx - ax, uy = by - ay, uz = bz - az
    const vx = cx - ax, vy = cy - ay, vz = cz - az
    const fx = uy * vz - uz * vy
    const fy = uz * vx - ux * vz
    const fz = ux * vy - uy * vx
    const [gx, gy, gz] = gradient(sdf, (ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3, cell * 0.5)
    if (fx * gx + fy * gy + fz * gz >= 0) indices.push(a, b, c)
    else indices.push(a, c, b)
  }
  const quad = (a: number, b: number, c: number, d: number) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    tri(a, b, c)
    tri(a, c, d)
  }

  // 부호가 바뀌는 격자 모서리마다, 그 모서리를 공유하는 셀 4개로 사각형 만들기
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const v = values[idx(i, j, k)] < 0
        if (i < nx - 1 && j > 0 && k > 0 && v !== values[idx(i + 1, j, k)] < 0)
          quad(
            cellVertex[idx(i, j - 1, k - 1)],
            cellVertex[idx(i, j, k - 1)],
            cellVertex[idx(i, j, k)],
            cellVertex[idx(i, j - 1, k)],
          )
        if (j < ny - 1 && i > 0 && k > 0 && v !== values[idx(i, j + 1, k)] < 0)
          quad(
            cellVertex[idx(i - 1, j, k - 1)],
            cellVertex[idx(i, j, k - 1)],
            cellVertex[idx(i, j, k)],
            cellVertex[idx(i - 1, j, k)],
          )
        if (k < nz - 1 && i > 0 && j > 0 && v !== values[idx(i, j, k + 1)] < 0)
          quad(
            cellVertex[idx(i - 1, j - 1, k)],
            cellVertex[idx(i, j - 1, k)],
            cellVertex[idx(i, j, k)],
            cellVertex[idx(i - 1, j, k)],
          )
      }

  // 법선 = SDF 기울기 (면 평균보다 훨씬 매끈해요)
  const normals = new Float32Array(positions.length)
  for (let v = 0; v < positions.length; v += 3) {
    const [gx, gy, gz] = gradient(sdf, positions[v], positions[v + 1], positions[v + 2], cell * 0.25)
    normals[v] = gx
    normals[v + 1] = gy
    normals[v + 2] = gz
  }

  return { positions: new Float32Array(positions), normals, indices }
}

export function gradient(sdf: SdfFn, x: number, y: number, z: number, e: number): [number, number, number] {
  const gx = sdf(x + e, y, z) - sdf(x - e, y, z)
  const gy = sdf(x, y + e, z) - sdf(x, y - e, z)
  const gz = sdf(x, y, z + e) - sdf(x, y, z - e)
  const len = len3(gx, gy, gz) || 1
  return [gx / len, gy / len, gz / len]
}

export function smoothstep(e0: number, e1: number, x: number) {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1)
  return t * t * (3 - 2 * t)
}

/** 모서리가 둥근 상자 (c: 중심, half: 반 크기, r: 둥글기) */
export function sdRoundBox(x: number, y: number, z: number, c: V3, half: V3, r: number) {
  const qx = Math.abs(x - c[0]) - half[0] + r
  const qy = Math.abs(y - c[1]) - half[1] + r
  const qz = Math.abs(z - c[2]) - half[2] + r
  const ox = Math.max(qx, 0)
  const oy = Math.max(qy, 0)
  const oz = Math.max(qz, 0)
  return len3(ox, oy, oz) + Math.min(Math.max(qx, qy, qz), 0) - r
}

/** 세워진(Y축) 원기둥, 모서리 둥글게 (cy: 중심 높이, halfH: 반 높이) */
export function sdRoundCylinder(x: number, y: number, z: number, c: V3, r: number, halfH: number, round: number) {
  const dx = Math.sqrt((x - c[0]) ** 2 + (z - c[2]) ** 2) - r + round
  const dy = Math.abs(y - c[1]) - halfH + round
  return Math.min(Math.max(dx, dy), 0) + Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) - round
}

/** XY 평면에 세운 도넛 (고리) */
export function sdTorusXY(x: number, y: number, z: number, c: V3, major: number, minor: number) {
  const qx = Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2) - major
  const qz = z - c[2]
  return Math.sqrt(qx * qx + qz * qz) - minor
}

/** 2D 오각별 (r: 바깥 반지름, rf: 안쪽 비율) — Inigo Quilez */
export function sdStar5(px: number, py: number, r: number, rf: number) {
  const k1x = 0.809016994375
  const k1y = -0.587785252292
  const k2x = -k1x
  const k2y = k1y
  px = Math.abs(px)
  let d = Math.max(k1x * px + k1y * py, 0)
  px -= 2 * d * k1x
  py -= 2 * d * k1y
  d = Math.max(k2x * px + k2y * py, 0)
  px -= 2 * d * k2x
  py -= 2 * d * k2y
  px = Math.abs(px)
  py -= r
  const bax = rf * -k1y - 0
  const bay = rf * k1x - 1
  const h = Math.min(Math.max((px * bax + py * bay) / (bax * bax + bay * bay), 0), r)
  const ex = px - bax * h
  const ey = py - bay * h
  return Math.sqrt(ex * ex + ey * ey) * Math.sign(py * bax - px * bay)
}

/** 2D 하트 (크기 1 기준, 아래 꼭짓점이 원점) — Inigo Quilez */
export function sdHeart(px: number, py: number) {
  px = Math.abs(px)
  if (py + px > 1) return Math.sqrt((px - 0.25) ** 2 + (py - 0.75) ** 2) - Math.SQRT2 / 4
  const a = (px - 0) ** 2 + (py - 1) ** 2
  const m = 0.5 * Math.max(px + py, 0)
  const b = (px - m) ** 2 + (py - m) ** 2
  return Math.sqrt(Math.min(a, b)) * Math.sign(px - py)
}

/** 부드러운 차집합/교집합용 */
export function smax(a: number, b: number, k: number) {
  return -smin(-a, -b, k)
}
