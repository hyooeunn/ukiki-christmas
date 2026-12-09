import type { ItemId } from '../game/items'
import { Felt } from '../world/soft'
import { ITEM_GEOMETRY } from './sdfItems'

/**
 * 🧺 상품 펠트 모델 — 카드 아이콘, 몽숭이 머리 위, 케이크·트리에 같이 써요.
 * 상품마다 SDF 한 덩어리로 빚은 메쉬 하나 (sdfItems.ts). 바닥 y = 0, 폭 0.5 안팎.
 */
export function ItemModel({ id }: { id: ItemId }) {
  return (
    <mesh geometry={ITEM_GEOMETRY[id]()} castShadow receiveShadow>
      <Felt color="#ffffff" vertexColors fuzz={0.45} />
    </mesh>
  )
}
