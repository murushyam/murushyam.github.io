import { useMemo } from 'react'
import * as THREE from 'three'
import { heightAt, isMobile, seededRandom } from '../lib/env'
import { grassFragment, grassVertex } from '../shaders/grass'
import { ecoMaterial } from './materials'

/** Tapered 4-segment blade, y ∈ [0,1]. */
function bladeGeometry() {
  const segs = 4
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const w = 0.06 * (1 - t * 0.9)
    pos.push(-w, t, 0, w, t, 0)
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}

export function Grass() {
  const { geometry, material } = useMemo(() => {
    const grassN = isMobile ? 2600 : 14000
    const sproutN = isMobile ? 700 : 3200
    const n = grassN + sproutN
    const g = bladeGeometry()
    const off = new Float32Array(n * 3)
    const par = new Float32Array(n * 4)
    const rnd = seededRandom(99)
    for (let i = 0; i < n; i++) {
      const sprout = i >= grassN
      // denser near the camera corridor
      const z = 22 - Math.pow(rnd(), 1.4) * 70
      const x = (rnd() - 0.5) * (40 + (22 - z) * 0.9)
      off[i * 3] = x
      off[i * 3 + 1] = heightAt(x, z) - 0.05
      off[i * 3 + 2] = z
      par[i * 4] = sprout ? 0.35 + rnd() * 0.5 : 0.45 + rnd() * 1.0
      par[i * 4 + 1] = rnd() * Math.PI * 2
      par[i * 4 + 2] = rnd()
      par[i * 4 + 3] = sprout ? 1 : 0
    }
    g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 3))
    g.setAttribute('aParams', new THREE.InstancedBufferAttribute(par, 4))
    g.instanceCount = n
    const m = ecoMaterial(grassVertex, grassFragment, {}, { side: THREE.DoubleSide })
    return { geometry: g, material: m }
  }, [])
  return <mesh geometry={geometry} material={material} frustumCulled={false} />
}
