import { DataTexture, NearestFilter, RedFormat } from 'three'

/** 3단 명암 → 그림자가 딱 끊기는 툰 느낌 */
const tones = new Uint8Array([90, 175, 255])
export const toonGradient = new DataTexture(tones, tones.length, 1, RedFormat)
toonGradient.minFilter = NearestFilter
toonGradient.magFilter = NearestFilter
toonGradient.generateMipmaps = false
toonGradient.needsUpdate = true

export const OUTLINE_COLOR = '#3d2a20'
