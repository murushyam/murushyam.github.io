import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { env, heightAt, reducedMotion, state } from '../lib/env'

const MAX_PTS = 64

/** Procedural branching bolt (midpoint displacement) + sky/scene flash envelope. */
export function Lightning() {
  const line = useRef<THREE.LineSegments>(null!)
  const timer = useRef(3)
  const life = useRef(0)
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_PTS * 2 * 3), 3))
    g.setDrawRange(0, 0)
    const m = new THREE.LineBasicMaterial({ color: new THREE.Color(9, 9.5, 12), transparent: true, toneMapped: false })
    return { geometry: g, material: m }
  }, [])

  const strike = (camera: THREE.Camera) => {
    const arr = (geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array
    const fwd = new THREE.Vector3()
    camera.getWorldDirection(fwd)
    const gx = camera.position.x + fwd.x * 70 + (Math.random() - 0.5) * 90
    const gz = camera.position.z + fwd.z * 70 - 20 - Math.random() * 40
    let pts: THREE.Vector3[] = [new THREE.Vector3(gx + (Math.random() - 0.5) * 30, 95, gz), new THREE.Vector3(gx, heightAt(gx, gz), gz)]
    let off = 14
    for (let it = 0; it < 5; it++) {
      const next: THREE.Vector3[] = []
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i]
        const b = pts[i + 1]
        const mid = a.clone().lerp(b, 0.5)
        mid.x += (Math.random() - 0.5) * off
        mid.z += (Math.random() - 0.5) * off * 0.5
        next.push(a, mid)
      }
      next.push(pts[pts.length - 1])
      pts = next
      off *= 0.55
    }
    let k = 0
    const push = (a: THREE.Vector3, b: THREE.Vector3) => {
      if (k >= MAX_PTS * 2) return
      arr.set([a.x, a.y, a.z, b.x, b.y, b.z], k * 3)
      k += 2
    }
    for (let i = 0; i < pts.length - 1; i++) push(pts[i], pts[i + 1])
    // a fork
    const fi = Math.floor(pts.length * 0.35)
    let prev = pts[fi]
    for (let i = 0; i < 6; i++) {
      const nxt = prev.clone().add(new THREE.Vector3((Math.random() - 0.3) * 6, -5 - Math.random() * 4, (Math.random() - 0.5) * 3))
      push(prev, nxt)
      prev = nxt
    }
    geometry.setDrawRange(0, k)
    ;(geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true
    geometry.computeBoundingSphere()
    life.current = 1
  }

  useFrame(({ camera }, dt) => {
    if (env.storm > 0.45 && !reducedMotion) {
      timer.current -= dt
      if (timer.current <= 0) {
        strike(camera)
        timer.current = 1.6 + Math.random() * 4
      }
    }
    life.current = Math.max(0, life.current - dt * 3.2)
    const L = life.current
    // double-pulse flash envelope
    const flicker = L > 0 ? L * (0.6 + 0.4 * Math.sin(L * 40)) : 0
    state.flash = Math.max(state.flash * Math.exp(-dt * 6), flicker)
    material.opacity = Math.min(1, L * 2)
    line.current.visible = L > 0.02
  })

  return <lineSegments ref={line} geometry={geometry} material={material} frustumCulled={false} />
}
