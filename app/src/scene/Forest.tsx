import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { heightAt, isMobile, seededRandom } from '../lib/env'
import { foliageFragment, foliageVertex, trunkFragment, trunkVertex } from '../shaders/foliage'
import { ecoMaterial } from './materials'

type Tree = { x: number; y: number; z: number; h: number; r: number; conifer: boolean; seed: number }

/** Scatter trees with Poisson-ish rejection, keeping a clearing along the camera path. */
function plantForest(count: number): Tree[] {
  const rnd = seededRandom(1337)
  const trees: Tree[] = []
  let guard = 0
  while (trees.length < count && guard++ < count * 40) {
    const x = (rnd() - 0.5) * 150
    const z = 14 - rnd() * 135
    if (Math.abs(x) < 7 + Math.max(0, z + 10) * 0.25 && z > -26) continue // camera corridor
    if (z > 10 && Math.abs(x) < 20) continue
    const minD = z > -40 ? 3.2 : 4.4
    if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < minD * minD)) continue
    const conifer = rnd() < 0.32
    trees.push({ x, z, y: heightAt(x, z), h: 5 + rnd() * 6.5, r: 0.22 + rnd() * 0.22, conifer, seed: rnd() })
  }
  return trees
}

export function Forest() {
  const trees = useMemo(() => plantForest(isMobile ? 170 : 460), [])
  const blobs = useRef<THREE.InstancedMesh>(null!)
  const cones = useRef<THREE.InstancedMesh>(null!)
  const trunks = useRef<THREE.InstancedMesh>(null!)

  const counts = useMemo(() => {
    const broad = trees.filter((t) => !t.conifer).length
    const con = trees.length - broad
    return { blobs: broad * 3, cones: con * 3, trunks: trees.length }
  }, [trees])

  const geo = useMemo(() => {
    const blob = new THREE.IcosahedronGeometry(1, isMobile ? 1 : 2)
    const cone = new THREE.ConeGeometry(1, 1, isMobile ? 7 : 10, 3)
    const trunk = new THREE.CylinderGeometry(0.62, 1, 1, 7, 3)
    trunk.translate(0, 0.5, 0)
    const seedAttr = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(n), 1)
    blob.setAttribute('aSeed', seedAttr(counts.blobs))
    cone.setAttribute('aSeed', seedAttr(counts.cones))
    trunk.setAttribute('aSeed', seedAttr(counts.trunks))
    return { blob, cone, trunk }
  }, [counts])

  const mats = useMemo(
    () => ({
      foliage: ecoMaterial(foliageVertex, foliageFragment),
      trunk: ecoMaterial(trunkVertex, trunkFragment),
    }),
    [],
  )

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3()
    const p = new THREE.Vector3()
    const e = new THREE.Euler()
    const rnd = seededRandom(7)
    let bi = 0
    let ci = 0
    const bSeed = geo.blob.getAttribute('aSeed') as THREE.InstancedBufferAttribute
    const cSeed = geo.cone.getAttribute('aSeed') as THREE.InstancedBufferAttribute
    const tSeed = geo.trunk.getAttribute('aSeed') as THREE.InstancedBufferAttribute

    trees.forEach((t, ti) => {
      // trunk
      const trunkH = t.conifer ? t.h * 0.55 : t.h * 0.72
      m.compose(p.set(t.x, t.y - 0.3, t.z), q.identity(), s.set(t.r, trunkH, t.r))
      trunks.current.setMatrixAt(ti, m)
      tSeed.setX(ti, t.seed)

      if (t.conifer) {
        for (let k = 0; k < 3; k++) {
          const w = (1.9 - k * 0.5) * (0.8 + t.seed * 0.4)
          const hh = 3.2 - k * 0.6
          m.compose(
            p.set(t.x, t.y + t.h * 0.38 + k * 1.75 + hh * 0.5, t.z),
            q.setFromEuler(e.set(0, rnd() * 6.28, 0)),
            s.set(w, hh, w),
          )
          cones.current.setMatrixAt(ci, m)
          cSeed.setX(ci++, t.seed)
        }
      } else {
        for (let k = 0; k < 3; k++) {
          const a = rnd() * Math.PI * 2
          const rad = k === 0 ? 0 : 1.1 + rnd() * 0.8
          const sc = (k === 0 ? 2.6 : 1.8 + rnd() * 0.7) * (0.75 + t.seed * 0.5)
          m.compose(
            p.set(t.x + Math.cos(a) * rad, t.y + t.h * 0.72 + (k === 0 ? 1.2 : rnd() * 1.2), t.z + Math.sin(a) * rad),
            q.setFromEuler(e.set(rnd(), rnd() * 6.28, rnd())),
            s.set(sc * 1.1, sc * (0.75 + rnd() * 0.2), sc),
          )
          blobs.current.setMatrixAt(bi, m)
          bSeed.setX(bi++, Math.min(0.999, t.seed + (rnd() - 0.5) * 0.1))
        }
      }
    })
    for (const mesh of [blobs.current, cones.current, trunks.current]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    bSeed.needsUpdate = cSeed.needsUpdate = tSeed.needsUpdate = true
  }, [trees, geo])

  return (
    <group>
      <instancedMesh ref={trunks} args={[geo.trunk, mats.trunk, counts.trunks]} frustumCulled={false} />
      <instancedMesh ref={blobs} args={[geo.blob, mats.foliage, counts.blobs]} frustumCulled={false} />
      <instancedMesh ref={cones} args={[geo.cone, mats.foliage, counts.cones]} frustumCulled={false} />
    </group>
  )
}
