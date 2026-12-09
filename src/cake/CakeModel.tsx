import type { ThreeElements } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Color, type MeshPhysicalMaterial } from 'three'
import { CREAM_SLOTS, type Topping } from '../game/cake'
import { CAKE_TOP, spongeColor } from './cakeShape'
import { ItemModel } from '../items/ItemModel'
import { sdEllipsoid, sdRoundBox, sdRoundCylinder, sdSphere, smax, smin, smoothstep } from '../sdf/sdf'
import { createFelt } from '../world/felt'
import { buildGeometry, lazy } from '../world/geometry'

/**
 * 🍰 케이크 — 스펀지와 크림 껍질을 각각 한 덩어리로 빚었어요.
 * 크림은 칠한 자리(coverSide/coverTop)만 보이고, 경계는 털처럼 보송하게 끊겨요.
 * 반지름 0.5, 윗면 높이 ≈ 0.37
 */

const WHITE = new Color('#ffffff')

/** 스펀지: 둥근 원기둥 + 살짝 봉긋한 윗면 */
const spongeGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smin(sdRoundCylinder(x, y, z, [0, 0.16, 0], 0.5, 0.16, 0.07), sdEllipsoid(x, y, z, [0, 0.27, 0], [0.42, 0.08, 0.42]), 0.08),
    { min: [-0.55, -0.01, -0.55], max: [0.55, 0.38, 0.55] },
    0.014,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.copy(WHITE),
  ),
)

/** 크림 껍질: 스펀지를 감싸는 두께 + 윗가장자리 짤주머니 방울 */
const creamGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => {
      let outer = smin(sdRoundCylinder(x, y, z, [0, 0.175, 0], 0.535, 0.19, 0.075), sdEllipsoid(x, y, z, [0, 0.3, 0], [0.45, 0.075, 0.45]), 0.08)
      // 윗가장자리 크림 방울
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2
        outer = smin(outer, sdSphere(x, y, z, [Math.cos(a) * 0.45, 0.37, Math.sin(a) * 0.45], 0.055), 0.03)
      }
      const inner = smin(sdRoundCylinder(x, y, z, [0, 0.16, 0], 0.5, 0.16, 0.07), sdEllipsoid(x, y, z, [0, 0.27, 0], [0.42, 0.08, 0.42]), 0.08)
      return smax(smax(outer, -(inner + 0.004), 0.01), 0.008 - y, 0.01)
    },
    { min: [-0.6, -0.01, -0.6], max: [0.6, 0.45, 0.6] },
    0.012,
    (_x, _y, _z, _nx, _ny, _nz, out) => out.copy(WHITE),
  ),
)

/** 토핑용 블루베리 한 알 */
const berryGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) => smax(sdEllipsoid(x, y, z, [0, 0.05, 0], [0.055, 0.05, 0.055]), -sdSphere(x, y, z, [0, 0.105, 0], 0.016), 0.01),
    { min: [-0.07, -0.01, -0.07], max: [0.07, 0.11, 0.07] },
    0.004,
    (x, y, z, _nx, _ny, _nz, out) => out.set('#4a58a0').lerp(new Color('#2d335f'), 1 - smoothstep(0.022, 0.03, Math.hypot(x, y - 0.1, z))),
  ),
)

/** 초콜릿 조각 — 크림에 비스듬히 꽂는 네모 판 (홈 하나) */
const chocoGeometry = lazy(() =>
  buildGeometry(
    (x, y, z) =>
      smax(
        sdRoundBox(x, y, z, [0, 0.07, 0], [0.065, 0.075, 0.016], 0.012),
        -sdRoundBox(x, y, z, [0, 0.07, 0.03], [0.002, 0.08, 0.02], 0.006),
        0.006,
      ),
    { min: [-0.09, -0.02, -0.04], max: [0.09, 0.17, 0.04] },
    0.004,
    (_x, y, _z, _nx, _ny, nz, out) =>
      out.set('#6b3d24').lerp(new Color('#4a2716'), smoothstep(0.4, 0.9, Math.abs(nz)) * 0.5 + smoothstep(0.1, 0.14, y) * 0.15),
  ),
)

/** 칠한 자리만 보이는 크림 재질 */
function createCreamMaterial(side: Float32Array, top: Float32Array) {
  const m = createFelt('#fffaf2', { fuzz: 0.6 })
  const prev = m.onBeforeCompile
  m.onBeforeCompile = (shader, renderer) => {
    prev.call(m, shader, renderer)
    shader.uniforms.uSide = { value: side }
    shader.uniforms.uTop = { value: top }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCakePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCakePos = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uSide[${CREAM_SLOTS}];
uniform float uTop[${CREAM_SLOTS * 2}];
varying vec3 vCakePos;
float slotCover(float a01, int ring) {
  float f = a01 * ${CREAM_SLOTS}.0;
  int i0 = int(floor(f)) % ${CREAM_SLOTS};
  int i1 = (i0 + 1) % ${CREAM_SLOTS};
  float t = fract(f);
  if (ring < 0) return mix(uSide[i0], uSide[i1], t);
  return mix(uTop[ring * ${CREAM_SLOTS} + i0], uTop[ring * ${CREAM_SLOTS} + i1], t);
}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        {
          float a01 = (atan(vCakePos.z, vCakePos.x) + PI) / (2.0 * PI) - 0.5 / ${CREAM_SLOTS}.0;
          a01 = fract(a01);
          float r = length(vCakePos.xz);
          int ring = vCakePos.y > 0.33 && r < 0.46 ? (r < 0.27 ? 0 : 1) : -1;
          float c = slotCover(a01, ring);
          // 칠하지 않은 곳은 비우고, 경계는 털처럼 보송하게
          float n = feltNoise(vCakePos * 38.0) * 0.6 + feltNoise(vCakePos * 90.0) * 0.4;
          if (c < 0.42 + (n - 0.5) * 0.5) discard;
        }`,
      )
  }
  m.customProgramCacheKey = () => 'cake-cream'
  return m
}

type Props = Omit<ThreeElements['group'], 'children'> & {
  /** 굽기 진행도 0~1 */
  bake: number
  /** 부풂 0~1 (오븐 안에서) */
  rise?: number
  /** 크림을 그릴지 */
  showCream?: boolean
  coverSide?: Float32Array
  coverTop?: Float32Array
  toppings?: Topping[]
}

export function CakeModel({ bake, rise = 1, showCream = false, coverSide, coverTop, toppings = [], ...group }: Props) {
  const sponge = useMemo(() => createFelt('#f4dfae', { fuzz: 0.8, grain: 1.6 }), [])
  const side = useMemo(() => coverSide ?? new Float32Array(CREAM_SLOTS), [coverSide])
  const top = useMemo(() => coverTop ?? new Float32Array(CREAM_SLOTS * 2), [coverTop])
  const cream = useMemo(() => createCreamMaterial(side, top), [side, top])

  useEffect(() => {
    spongeColor(bake, (sponge as MeshPhysicalMaterial).color)
  }, [bake, sponge])
  useEffect(
    () => () => {
      sponge.dispose()
      cream.dispose()
    },
    [sponge, cream],
  )

  return (
    <group {...group}>
      <mesh geometry={spongeGeometry()} material={sponge} scale={[1, 0.5 + 0.5 * rise, 1]} castShadow receiveShadow />
      {showCream && <mesh geometry={creamGeometry()} material={cream} castShadow receiveShadow />}
      {toppings.map((t, i) => (
        <group key={i} position={[t.x, CAKE_TOP - 0.03, t.z]} rotation-y={t.rot}>
          {t.id === 'blueberry' ? (
            <mesh geometry={berryGeometry()} castShadow>
              <meshPhysicalMaterial vertexColors roughness={0.9} sheen={0.6} sheenColor="#b9c3ff" />
            </mesh>
          ) : t.id === 'chocolate' ? (
            <mesh geometry={chocoGeometry()} rotation-x={-0.35} position-y={-0.01} castShadow>
              <meshPhysicalMaterial vertexColors roughness={0.55} sheen={0.3} sheenColor="#c08a63" />
            </mesh>
          ) : (
            <group scale={0.3}>
              <ItemModel id={t.id} />
            </group>
          )}
        </group>
      ))}
    </group>
  )
}
