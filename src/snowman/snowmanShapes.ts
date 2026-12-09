import { Color } from 'three'
import { sdSphere, smin, smoothstep } from '../sdf/sdf'
import { getFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'
import { partSdf } from './snowmanSdf'

/** ⛄ 눈사람 몸·장식 모양 — 마당과 꾸미기 화면이 같이 써요 */

const tmp = new Color()
/** 굴리는 눈덩이 (반지름 1, 크기는 scale로) */
export const snowballGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdSphere(x, y, z, [0, 0, 0], 1), sdSphere(x, y, z, [0.35, 0.3, 0.2], 0.72), 0.3),
    { min: [-1.1, -1.1, -1.1], max: [1.2, 1.2, 1.2] },
    0.06,
    (_x, y, _z, _nx, _ny, _nz, out) => out.set('#fbfbf8').lerp(tmp.set('#d7e3ee'), (1 - smoothstep(-1, 0.2, y)) * 0.5),
  ),
)

/** 🥕 당근 코 — +z로 뾰족 (바닥이 z=0) */
export const carrotGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => partSdf('carrot', x, y, z),
    { min: [-0.08, -0.08, -0.11], max: [0.08, 0.08, 0.33] },
    0.004,
    (_x, _y, z, _nx, _ny, _nz, out) => {
      out.set('#f26b1d')
      // 가로 주름
      if (Math.abs(Math.sin(z * 70)) < 0.15 && z > 0.04) out.lerp(tmp.set('#c4501a'), 0.6)
      return out
    },
  ),
)
/** ⚫ 단추 (눈·입·배 단추) — 납작한 알, 앞이 +z */
export const coalGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => partSdf('coal', x, y, z),
    { min: [-0.05, -0.05, -0.03], max: [0.05, 0.05, 0.05] },
    0.004,
    (x, y, _z, _nx, _ny, nz, out) => {
      out.set('#2a2228')
      // 단추 구멍 두 개
      if (nz > 0.6 && Math.min(Math.hypot(x - 0.011, y), Math.hypot(x + 0.011, y)) < 0.006) out.set('#4a3d44')
      return out
    },
  ),
)
/** 🌿 나뭇가지 팔 — +z로 뻗고 끝에 손가락 두 갈래 */
export const branchGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => partSdf('branch', x, y, z),
    { min: [-0.1, -0.06, -0.13], max: [0.12, 0.17, 0.63] },
    0.006,
    (_x, _y, z, _nx, _ny, _nz, out) => out.set('#8a5a3b').lerp(tmp.set('#6e4429'), smoothstep(0.2, 0.6, z) * 0.5),
  ),
)

export const snowMat = getFelt('#ffffff', { vertexColors: true, fuzz: 1 })
export const partMat = getFelt('#ffffff', { vertexColors: true, fuzz: 0.5 })
