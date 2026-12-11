/** 지붕 아래(집·마트·친구 집 안)인지 — 발소리를 고를 때 써요 */
export const INTERIOR_X = 40
export function isIndoor(x: number, z: number) {
  if (Math.abs(x) < 9 && z > -6 && z < 6) return true
  if (Math.abs(x) < 6 && z > -28 && z < -20) return true
  return x > INTERIOR_X - 8
}
