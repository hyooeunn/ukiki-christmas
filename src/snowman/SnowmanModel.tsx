import type { ThreeElements } from '@react-three/fiber'
import { useMemo } from 'react'
import { Quaternion, Vector3 } from 'three'
import { snowmanLayout, type SnowDeco, type SnowPart, type SnowPartKind } from '../game/snowman'
import { beanieGeometry, branchGeometry, carrotGeometry, coalGeometry, partMat, scarfGeometry, scarfMat, snowMat, snowmanBodyGeometry } from './snowmanShapes'

/** ⛄ 눈사람 (몸통 + 머리 + 붙인 장식) — 바닥 가운데가 원점 */
export function SnowmanModel({
  base,
  head,
  deco,
  bodyProps,
}: {
  base: number
  head: number | null
  deco?: SnowDeco | null
  /** 꾸미기 화면에서 클릭을 받으려고 몸에 붙이는 이벤트 */
  bodyProps?: Omit<ThreeElements['mesh'], 'geometry' | 'material'>
}) {
  const geometry = useMemo(() => snowmanBodyGeometry(base, head), [base, head])
  const L = snowmanLayout(base, head ?? 0)
  return (
    <group>
      <mesh geometry={geometry} material={snowMat} castShadow receiveShadow {...bodyProps} />
      {deco?.parts.map((p, i) => (
        <PartModel key={i} part={p} />
      ))}
      {head && deco?.scarf && (
        <mesh geometry={scarfGeometry()} material={scarfMat(deco.scarf)} position={[0, L.neckY, 0]} scale={[head * 0.98, head * 0.6, head * 0.98]} castShadow />
      )}
      {head && deco?.hat && (
        <mesh geometry={beanieGeometry()} material={partMat} position={[0, L.headY + head * 0.42, 0]} scale={head * 0.92} rotation-z={0.12} castShadow />
      )}
    </group>
  )
}

const Z = new Vector3(0, 0, 1)
const GEOMETRY: Record<SnowPartKind, () => ReturnType<typeof carrotGeometry>> = {
  carrot: carrotGeometry,
  coal: coalGeometry,
  branch: branchGeometry,
}

/** 장식 하나 — 몸 바깥 방향(dir)을 +z로 보게 */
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
