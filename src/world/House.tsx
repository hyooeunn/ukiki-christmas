import { useGame } from '../game/store'
import { TREE_DECO_ITEMS } from '../game/tree'
import { Interactable } from './Interactable'
import { LivingTree } from './plushProps'
import { Felt, SoftBox } from './soft'
import { Solid, Wall } from './Wall'

/**
 * 몽숭이네 집 (x: -9~9, z: -6~6)
 *  - 서쪽: 내 방 (시작 지점)
 *  - 동쪽: 거실 + 부엌
 *  - 북쪽 벽 가운데가 현관 → 마당 → 길 → 마트
 */
let lastDoorAsk = 0

export function House() {
  const toast = useGame((s) => s.showToast)
  const openPhone = useGame((s) => s.openPhone)

  return (
    <group>
      {/* 바닥 (보기용, 충돌은 Ground) */}
      <mesh rotation-x={-Math.PI / 2} position={[-6, 0.02, 0]} receiveShadow>
        <planeGeometry args={[6, 12]} />
        <Felt color="#f1d9c9" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[3, 0.02, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <Felt color="#d8a878" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[7, 0.03, 3]} receiveShadow>
        <planeGeometry args={[4, 6]} />
        <Felt color="#e9e4da" />
      </mesh>

      {/* 벽 */}
      <Wall at={[-5.1, -6]} size={[7.8, 0.3]} />
      <Wall at={[5.1, -6]} size={[7.8, 0.3]} />
      <FrontDoor />
      <Interactable
        id="door"
        label="7시까지 친구들 기다리기"
        position={[0, 0, -4.9]}
        radius={1.1}
        onInteract={() => {
          const g = useGame.getState()
          // 실수로 누르지 않게 한 번 더 눌러야 시작
          if (Date.now() - lastDoorAsk < 3000) return g.startParty()
          lastDoorAsk = Date.now()
          const ready = [g.cake, g.tree, g.inventory.includes('cocoa')].filter(Boolean).length
          toast(ready < 3 ? '🚪 아직 준비가 덜 된 것 같은데… 그래도 기다릴래? (한 번 더 [E])' : '🚪 준비 끝! 친구들을 기다릴까? (한 번 더 [E])')
        }}
      />
      <Wall at={[0, 6]} size={[18.3, 0.3]} cutaway />
      <Wall at={[-9, 0]} size={[0.3, 12]} />
      <Wall at={[9, 0]} size={[0.3, 12]} />
      <Wall at={[-3, -3]} size={[0.3, 6]} color="#f6dfe0" />
      <Wall at={[-3, 4]} size={[0.3, 4]} color="#f6dfe0" cutaway />

      {/* ── 내 방 ── */}
      <Solid position={[-7.4, 0, 3.6]} size={[2, 0.6, 3]} color="#ffffff" />
      <SoftBox size={[2.02, 0.15, 2]} position={[-7.4, 0.65, 4.1]} color="#7fb8e6" />
      <SoftBox size={[1.2, 0.2, 0.6]} position={[-7.4, 0.7, 2.5]} color="#fff6e8" />
      <Solid position={[-5.8, 0, 5.2]} size={[0.8, 0.7, 0.8]} color="#c48d5c" />
      <SoftBox size={[0.22, 0.04, 0.38]} position={[-5.8, 0.73, 5.2]} color="#2b2b3a" />
      <mesh rotation-x={-Math.PI / 2} position={[-6, 0.04, 0]}>
        <circleGeometry args={[1.3, 32]} />
        <Felt color="#ffd3a1" />
      </mesh>
      <Interactable
        id="phone"
        label="폰 확인하기"
        position={[-5.8, 0, 5.2]}
        radius={2}
        onInteract={openPhone}
      />

      {/* ── 거실 ── */}
      <LivingTree position={[6.6, 0, -3.8]} />
      <Interactable
        id="tree"
        label="트리 꾸미기"
        position={[6.6, 0, -3.8]}
        radius={2.4}
        bubbleHeight={4}
        onInteract={() => {
          const g = useGame.getState()
          const has = TREE_DECO_ITEMS.some((id) => g.inventory.includes(id))
          if (has) return g.openTree()
          if (g.tree) return toast(g.treeLit ? '🎄 반짝반짝! 스위치로 끌 수도 있어' : '🎄 다 꾸몄어! 스위치를 켜 볼까?')
          toast('🎄 아직 장식이 없어! 마트에서 사 오자')
        }}
      />
      {/* 소파 */}
      <Solid position={[2, 0, 4.8]} size={[3.2, 0.5, 1.1]} color="#d9534f" />
      <SoftBox size={[3.2, 0.8, 0.3]} position={[2, 0.9, 5.25]} color="#c9443f" />
      {/* 테이블 */}
      <Solid position={[2, 0, 2.6]} size={[1.8, 0.45, 1]} color="#a46a3f" />
      {/* 러그 */}
      <mesh rotation-x={-Math.PI / 2} position={[2, 0.04, 2.8]}>
        <planeGeometry args={[4.4, 3.2]} />
        <Felt color="#f5efe2" />
      </mesh>
      {/* 전구 스위치 */}
      <SoftBox size={[0.3, 0.4, 0.1]} position={[2.5, 1.4, -5.8]} color="#ffffff" />
      <Interactable
        id="switch"
        label="전구 스위치"
        position={[2.5, 0, -5.4]}
        radius={1.3}
        bubbleHeight={2.4}
        onInteract={() => {
          const g = useGame.getState()
          if (!g.tree) return toast('💡 트리를 다 꾸미고 켜자!')
          g.toggleTreeLit()
          toast(g.treeLit ? '💡 딸깍! 트리를 껐어' : '✨ 딸깍! 트리에 불이 켜졌어')
        }}
      />

      {/* ── 부엌 ── */}
      <Interactable
        id="stove"
        label="코코아 만들기"
        position={[7.25, 0, 0.6]}
        radius={1.05}
        onInteract={() => {
          const g = useGame.getState()
          if (g.cocoa) return toast('☕ 코코아는 식탁 위에 있어! 김이 모락모락')
          if (!g.inventory.includes('cocoa')) return toast('☕ 코코아 가루가 없어! 마트 음료 칸에서 사 오자')
          g.openCocoa()
        }}
      />
      <Solid position={[8.2, 0, 3.4]} size={[1.2, 1, 4]} color="#f7f2ea" />
      <SoftBox size={[1.25, 0.08, 4.05]} position={[8.2, 1.04, 3.4]} color="#9fb7c9" />
      <Solid position={[8.2, 0, 0.6]} size={[1.2, 1.1, 1.3]} color="#5c6670" />
      <SoftBox size={[0.05, 0.5, 0.8]} position={[7.58, 0.55, 0.6]} color="#ffb347" />
      <Interactable
        id="kitchen"
        label="케이크 만들기"
        position={[7.25, 0, 2.6]}
        radius={1.2}
        onInteract={() => {
          const g = useGame.getState()
          if (g.cake) return toast('🍰 케이크는 식탁 위에 있어! 이제 트리를 꾸미자')
          if (!g.shoppingDone) return toast('🛒 재료가 없어! 먼저 마트에서 장을 보자')
          g.openCake()
        }}
      />
    </group>
  )
}

/** 현관 (x: -1.2~1.2) — 문틀 + 매트로 문인 걸 알아보게 */
function FrontDoor() {
  return (
    <group position={[0, 0, -6]}>
      <SoftBox size={[0.25, 2.6, 0.45]} position={[-1.3, 1.3, 0]} color="#a8643a" />
      <SoftBox size={[0.25, 2.6, 0.45]} position={[1.3, 1.3, 0]} color="#a8643a" />
      <SoftBox size={[2.85, 0.4, 0.45]} position={[0, 2.8, 0]} color="#a8643a" />
      {/* 리스 */}
      <mesh position={[0, 2.8, 0.26]}>
        <torusGeometry args={[0.28, 0.09, 10, 24]} />
        <Felt color="#2f8f5b" />
      </mesh>
      <mesh position={[0, 2.55, 0.3]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <Felt color="#e0393e" />
      </mesh>
      {/* 바깥 매트 */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, -1]}>
        <planeGeometry args={[2, 1.1]} />
        <Felt color="#c0392b" />
      </mesh>
    </group>
  )
}
