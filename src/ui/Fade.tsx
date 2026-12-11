import { useEffect, useState } from 'react'
import { onTravel } from '../world/travel'

/** 문 지날 때 깜빡 (포근한 크림색으로) */
export function Fade() {
  const [n, setN] = useState(0)
  useEffect(() => onTravel(() => setN((v) => v + 1)), [])
  if (n === 0) return null
  return <div key={n} className="travel-fade" />
}
