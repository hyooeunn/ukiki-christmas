import { Color, MeshPhysicalMaterial } from 'three'

/**
 * 펠트/털 재질 — 몽숭이와 같은 봉제 인형 느낌을 맵 전체에 입혀요.
 * sheen(천 광택) + 월드 좌표 노이즈로 색 얼룩과 털 결을 만들어요.
 * 같은 색·옵션이면 재질을 공유해요.
 */

export type FeltOptions = {
  /** 털 결 세기 (0 = 매끈, 1 = 보송) */
  fuzz?: number
  /** 노이즈 크기 배율 (클수록 촘촘) */
  grain?: number
  vertexColors?: boolean
}

const NOISE_GLSL = /* glsl */ `
varying vec3 vFeltPos;
float feltHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float feltNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(feltHash(i), feltHash(i + vec3(1, 0, 0)), f.x), mix(feltHash(i + vec3(0, 1, 0)), feltHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(feltHash(i + vec3(0, 0, 1)), feltHash(i + vec3(1, 0, 1)), f.x), mix(feltHash(i + vec3(0, 1, 1)), feltHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}
`

const cache = new Map<string, MeshPhysicalMaterial>()

export function getFelt(color: string, options: FeltOptions = {}) {
  const { fuzz = 1, grain = 1, vertexColors = false } = options
  const key = `${color}|${fuzz}|${grain}|${vertexColors}`
  const hit = cache.get(key)
  if (hit) return hit
  const material = createFelt(color, options)
  cache.set(key, material)
  return material
}

/** 공유하지 않는 새 펠트 재질 (투명도처럼 따로 바꿀 게 있을 때) */
export function createFelt(color: string, { fuzz = 1, grain = 1, vertexColors = false }: FeltOptions = {}) {
  const base = new Color(color)
  const sheen = base.clone().lerp(new Color('#ffffff'), 0.55)
  const material = new MeshPhysicalMaterial({
    color: vertexColors ? '#ffffff' : base,
    vertexColors,
    roughness: 0.95,
    sheen: 0.9,
    sheenRoughness: 0.6,
    sheenColor: sheen,
  })

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFeltPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvFeltPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE_GLSL}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float big = feltNoise(vFeltPos * ${(4 * grain).toFixed(2)});
          float fine = feltNoise(vFeltPos * ${(70 * grain).toFixed(2)});
          diffuseColor.rgb *= 0.95 + big * 0.07 + (fine - 0.5) * ${(0.06 * fuzz).toFixed(3)};
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 q = vFeltPos * ${(55 * grain).toFixed(2)};
          vec3 jitter = vec3(feltNoise(q), feltNoise(q + 17.3), feltNoise(q + 41.7)) - 0.5;
          normal = normalize(normal + jitter * ${(0.18 * fuzz).toFixed(3)});
        }`,
      )
  }
  material.customProgramCacheKey = () => `felt-${fuzz}-${grain}-${vertexColors}`
  return material
}
