import type { ThreeElements } from '@react-three/fiber'
import { useMemo } from 'react'
import { Quaternion, Vector3 } from 'three'
import { type SnowDeco, type SnowPart, type SnowPartKind } from '../game/snowman'
import { useGeometry } from '../workers/geomClient'
import { branchGeometry, carrotGeometry, coalGeometry, partMat, snowMat } from './snowmanShapes'

/** ⛄ 눈사람 — 몸통·머리·장식이 전부 녹아 붙은 한 덩어리 (바닥 가운데가 원점) */
export function SnowmanModel({
  base,
  head,
  deco,
  cell,
  bodyProps,
}: {
  base: number
  head: number | null
  deco?: SnowDeco | null
  /** 빚는 촘촘함 (꾸미기 화면은 조금 성기게 해서 빠르게) */
  cell?: number
  /** 꾸미기 화면에서 클릭을 받으려고 몸에 붙이는 이벤트 */
  bodyProps?: Omit<ThreeElements['mesh'], 'geometry' | 'material'>
}) {
  // 한 덩어리로 다시 빚는 건 일꾼이 뒤에서 — 그동안은 직전 모양 + 새 장식을 그대로 얹어 보여 줘요
  const geometry = useGeometry('snowman', [base, head, deco ?? null, cell ?? 0.016], true)
  const shown = (geometry?.userData.geomArgs?.[2] as SnowDeco | null | undefined)?.parts ?? []
  const parts = deco?.parts ?? []
  const fresh = parts.slice(0, shown.length).every((p, i) => p === shown[i] || JSON.stringify(p) === JSON.stringify(shown[i])) ? parts.slice(shown.length) : []
  return (
    <>
      {geometry && <mesh geometry={geometry} material={snowMat} castShadow receiveShadow {...bodyProps} />}
      {fresh.map((p, i) => (
        <PartModel key={shown.length + i} part={p} />
      ))}
    </>
  )
}

const Z = new Vector3(0, 0, 1)
const GEOMETRY: Record<SnowPartKind, () => ReturnType<typeof carrotGeometry>> = {
  carrot: carrotGeometry,
  coal: coalGeometry,
  branch: branchGeometry,
}

/** 놓기 전 미리 보기용 장식 하나 — 몸 바깥 방향(dir)을 +z로 보게 */
export function PartModel({ part }: { part: Pick<SnowPart, 'kind' | 'x' | 'y' | 'z' | 'dx' | 'dy' | 'dz' | 'spin'> }) {
  const q = useMemo(() => {
    const dir = new Vector3(part.dx, part.dy, part.dz).normalize()
    const qq = new Quaternion().setFromUnitVectors(Z, dir)
    return qq.multiply(new Quaternion().setFromAxisAngle(Z, part.spin))
  }, [part.dx, part.dy, part.dz, part.spin])
  // 단추는 살짝 박히고, 가지는 깊숙이 꽂혀요
  const sink = part.kind === 'branch' ? -0.08 : part.kind === 'carrot' ? -0.01 : -0.012
  return (
    <group position={[part.x, part.y, part.z]} quaternion={q}>
      <mesh geometry={GEOMETRY[part.kind]()} material={partMat} position-z={sink} castShadow />
    </group>
  )
}
