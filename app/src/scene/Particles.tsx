import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { env, seededRandom, state } from '../lib/env'
import { particleFragment, particleVertex } from '../shaders/particles'
import { ecoMaterial } from './materials'

export type ParticleKind = 0 | 1 | 2 | 3

type Props = {
  kind: ParticleKind
  count: number
  boxMin: [number, number, number]
  boxSize: [number, number, number]
  size: number
  /** maps the current environment to particle density 0..1 */
  amount: (e: typeof env) => number
  swirl?: number
  pull?: number
  additive?: boolean
  seed?: number
}

export function Particles({ kind, count, boxMin, boxSize, size, amount, swirl = 0, pull = 0, additive, seed = 1 }: Props) {
  const n = Math.max(8, Math.round(count * state.quality))
  const { geometry, material } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1)
    const g = new THREE.InstancedBufferGeometry()
    g.index = quad.index
    g.setAttribute('position', quad.getAttribute('position'))
    g.setAttribute('uv', quad.getAttribute('uv'))
    const rnd = seededRandom(seed * 7919 + kind)
    const s = new Float32Array(n * 4)
    for (let i = 0; i < s.length; i++) s[i] = rnd()
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4))
    g.instanceCount = n
    const m = ecoMaterial(
      particleVertex(kind),
      particleFragment(kind),
      {
        uBoxMin: { value: new THREE.Vector3(...boxMin) },
        uBoxSize: { value: new THREE.Vector3(...boxSize) },
        uAmount: { value: 0 },
        uSize: { value: size },
        uSwirl: { value: swirl },
        uPull: { value: pull },
      },
      {
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      },
    )
    return { geometry: g, material: m }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, kind])

  useFrame(() => {
    const a = Math.min(1, Math.max(0, amount(env)))
    material.uniforms.uAmount.value = a
  })

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={kind === 2 ? 2 : 3} />
}

/** All ecological particle layers, densities keyed to the phase engine. */
export function ParticleLayers() {
  return (
    <>
      {/* Phase 1 / 5 — pollen & spores in the shafts of light */}
      <Particles kind={0} count={1400} boxMin={[-30, 0.5, -40]} boxSize={[60, 14, 62]} size={0.11}
        amount={(e) => e.pollen * 0.95} pull={-0.25} swirl={0.6} />
      {/* Phase 3 — embers & sparks; the cursor becomes an updraft vortex */}
      <Particles kind={1} count={2600} boxMin={[-45, 0, -70]} boxSize={[90, 32, 80]} size={0.16}
        amount={(e) => e.fire + e.smolder * 0.25} swirl={2.4} pull={0.9} additive seed={2} />
      {/* Phase 3–4 — rolling pyro-convective smoke */}
      <Particles kind={2} count={340} boxMin={[-60, -2, -95]} boxSize={[110, 45, 100]} size={11}
        amount={(e) => e.smoke * 0.95} swirl={1.6} pull={0.5} seed={3} />
      {/* Phase 4 — drifting ash fallout; repelled by the cursor */}
      <Particles kind={3} count={1800} boxMin={[-30, 0, -45]} boxSize={[60, 22, 66]} size={0.16}
        amount={(e) => e.ash} swirl={0.4} pull={-1.2} seed={4} />
    </>
  )
}
