import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Vector3, type Mesh } from 'three'

/**
 * 그림자 다이어트 — 작은 소품(반지름 0.3 미만)은 그림자를 안 드리우게.
 * 그림자 지도는 매 프레임 그림자 드리우는 물건을 한 번 더 그려서, 수백 개면 무거워요.
 * 캐릭터(뼈대가 있는 메쉬)는 그대로 둬요.
 */
export function ShadowTrim() {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const scale = new Vector3()
    const trim = () =>
      scene.traverse((o) => {
        const m = o as Mesh
        if (!m.isMesh || !m.castShadow || (m as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh) return
        const g = m.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        m.getWorldScale(scale)
        if ((g.boundingSphere?.radius ?? 1) * Math.max(scale.x, scale.y, scale.z) < 0.3) m.castShadow = false
      })
    // 모델이 늦게 올라오거나 새로 생겨도 (케이크·트리 장식) 2초마다 한 번씩 훑어요 — 수백 개라 금방
    const t = setInterval(trim, 2000)
    return () => clearInterval(t)
  }, [scene])
  return null
}
