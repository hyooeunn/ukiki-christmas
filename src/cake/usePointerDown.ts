import { useEffect, useRef } from 'react'

/** 눌렀다 뗐는지 (캔버스 밖에서 떼도) */
export function usePointerDown() {
  const downRef = useRef(false)
  useEffect(() => {
    const up = () => (downRef.current = false)
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [])
  return downRef
}
