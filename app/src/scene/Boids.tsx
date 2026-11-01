import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { env, heightAt, seededRandom, state } from '../lib/env'
import { birdFragment, birdVertex } from '../shaders/birds'
import { ecoMaterial } from './materials'

/** Body + two wings. aWing marks wing-tip weight for the flap shader. */
function wingGeometry(kind: 'bird' | 'butterfly') {
  const g = new THREE.BufferGeometry()
  let pos: number[]
  let wing: number[]
  if (kind === 'bird') {
    // nose → tail along +z, wings span x
    pos = [
      0, 0, 0.5, -0.06, 0, -0.4, 0.06, 0, -0.4, // body
      0, 0, 0.18, -0.9, 0.05, -0.15, 0, 0, -0.18, // left wing
      0, 0, 0.18, 0, 0, -0.18, 0.9, 0.05, -0.15, // right wing
    ]
    wing = [0, 0, 0, 0, -1, 0, 0, 0, 1]
  } else {
    pos = [
      0, 0, 0.25, -0.03, 0, -0.25, 0.03, 0, -0.25,
      0, 0, 0.2, -0.55, 0, 0.35, -0.4, 0, -0.3,
      0, 0, 0.2, 0.4, 0, -0.3, 0.55, 0, 0.35,
    ]
    wing = [0, 0, 0, 0, -1, -1, 0, 1, 1]
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1))
  return g
}

type FlockProps = {
  kind: 'bird' | 'butterfly'
  count: number
  scale: number
  speed: number
  colorA: string
  colorB: string
  flapSpeed: number
  flapAmp: number
}

const tmp = {
  v: new THREE.Vector3(),
  a: new THREE.Vector3(),
  c: new THREE.Vector3(),
  s: new THREE.Vector3(),
  ndc: new THREE.Vector3(),
  right: new THREE.Vector3(),
  up: new THREE.Vector3(),
  fwd: new THREE.Vector3(),
  center: new THREE.Vector3(),
  m: new THREE.Matrix4(),
  q: new THREE.Quaternion(),
  sc: new THREE.Vector3(),
  zero: new THREE.Vector3(),
  look: new THREE.Matrix4(),
}

/** Classic Reynolds boids + cursor avoidance + phase-driven behaviour (flee during fire). */
function Flock({ kind, count, scale, speed, colorA, colorB, flapSpeed, flapAmp }: FlockProps) {
  const n = Math.max(6, Math.round(count * (state.quality < 1 ? 0.35 : 1)))
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const { geometry, material, pos, vel } = useMemo(() => {
    const g = wingGeometry(kind)
    const rnd = seededRandom(kind === 'bird' ? 5 : 11)
    const seeds = new Float32Array(n)
    for (let i = 0; i < n; i++) seeds[i] = rnd()
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1))
    const m = ecoMaterial(
      birdVertex,
      birdFragment,
      {
        uFlapSpeed: { value: flapSpeed },
        uFlapAmp: { value: flapAmp },
        uColorA: { value: new THREE.Color(colorA) },
        uColorB: { value: new THREE.Color(colorB) },
      },
      { side: THREE.DoubleSide },
    )
    const pos = Array.from({ length: n }, () => new THREE.Vector3((rnd() - 0.5) * 40, 8 + rnd() * 10, -20 - rnd() * 30))
    const vel = Array.from({ length: n }, () => new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.2, rnd() - 0.5).setLength(speed))
    return { geometry: g, material: m, pos, vel }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, kind])

  useFrame(({ camera }, dt) => {
    dt = Math.min(dt, 1 / 20)
    const presence = kind === 'bird' ? Math.min(1, env.birds) : Math.min(1, env.butterflies)
    const flee = kind === 'bird' ? env.flee : env.flee * 2
    camera.getWorldDirection(tmp.fwd)
    tmp.right.crossVectors(tmp.fwd, camera.up).normalize()
    tmp.up.crossVectors(tmp.right, tmp.fwd).normalize()
    // home volume in front of the camera
    tmp.center.copy(camera.position).addScaledVector(tmp.fwd, kind === 'bird' ? 32 : 13)
    tmp.center.y = kind === 'bird' ? Math.max(tmp.center.y + 9, 12) : heightAt(tmp.center.x, tmp.center.z) + 2.2
    const maxSpeed = speed * (1 + flee * 2.6)
    const R = kind === 'bird' ? 26 : 9

    for (let i = 0; i < n; i++) {
      const p = pos[i]
      const v = vel[i]
      tmp.a.set(0, 0, 0)
      tmp.c.set(0, 0, 0)
      tmp.s.set(0, 0, 0)
      let nb = 0
      for (let j = 0; j < n; j++) {
        if (i === j) continue
        const d2 = p.distanceToSquared(pos[j])
        if (d2 < 36) {
          nb++
          tmp.a.add(vel[j])
          tmp.c.add(pos[j])
          if (d2 < 2.5) tmp.s.add(tmp.v.subVectors(p, pos[j]).divideScalar(d2 + 0.01))
        }
      }
      if (nb > 0) {
        tmp.a.divideScalar(nb).sub(v).multiplyScalar(0.9)
        tmp.c.divideScalar(nb).sub(p).multiplyScalar(0.35)
      }
      const steer = tmp.v.copy(tmp.a).add(tmp.c).addScaledVector(tmp.s, 2.2)
      // soft bounds toward home
      const toHome = tmp.zero.subVectors(tmp.center, p)
      const dist = toHome.length()
      if (dist > R * 0.5) steer.addScaledVector(toHome, (0.06 * (dist - R * 0.5)) / dist * (1 - flee))
      if (kind === 'butterfly') steer.add(tmp.ndc.set(Math.sin(i * 12.9 + performance.now() * 0.003), Math.cos(i * 7.1 + performance.now() * 0.004) * 0.6, Math.sin(i * 3.3 + performance.now() * 0.002)).multiplyScalar(3))

      // fire: evasive dash across the frustum (left → right, climbing)
      if (flee > 0.01) {
        steer.addScaledVector(tmp.right, 9 * flee).addScaledVector(tmp.up, 2.5 * flee)
        steer.x += (Math.sin(i * 1.7 + performance.now() * 0.006) * 6) * flee
      }

      // cursor avoidance in screen space
      if (state.mouseActive) {
        tmp.ndc.copy(p).project(camera)
        const dx = (tmp.ndc.x - state.mouse.x) * (window.innerWidth / window.innerHeight)
        const dy = tmp.ndc.y - state.mouse.y
        const d2 = dx * dx + dy * dy
        if (d2 < 0.09 && tmp.ndc.z < 1) {
          const k = (0.09 - d2) * 160
          steer.addScaledVector(tmp.right, dx * k).addScaledVector(tmp.up, dy * k)
        }
      }

      v.addScaledVector(steer, dt)
      const sp = v.length()
      if (sp > maxSpeed) v.multiplyScalar(maxSpeed / sp)
      if (sp < speed * 0.4) v.multiplyScalar((speed * 0.4) / (sp + 1e-4))
      p.addScaledVector(v, dt)

      // recycle fleeing birds back to the far side so a stream keeps crossing
      if (flee > 0.3) {
        tmp.ndc.copy(p).project(camera)
        if (tmp.ndc.x > 1.4 || p.distanceTo(tmp.center) > R * 2.5) {
          p.copy(tmp.center).addScaledVector(tmp.right, -R * 1.2).addScaledVector(tmp.up, (Math.random() - 0.4) * 10)
          p.addScaledVector(tmp.fwd, (Math.random() - 0.5) * 20)
        }
      }
      if (kind === 'butterfly') p.y = Math.max(p.y, heightAt(p.x, p.z) + 0.6)

      // orient along velocity
      const visible = i / n < presence ? scale : 0
      tmp.look.lookAt(tmp.zero.set(0, 0, 0), tmp.ndc.copy(v).negate(), camera.up)
      tmp.q.setFromRotationMatrix(tmp.look)
      tmp.m.compose(p, tmp.q, tmp.sc.setScalar(visible))
      mesh.current.setMatrixAt(i, tmp.m)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geometry, material, n]} frustumCulled={false} />
}

export function Wildlife() {
  return (
    <>
      <Flock kind="bird" count={64} scale={0.55} speed={6} colorA="#14161a" colorB="#2a2f36" flapSpeed={11} flapAmp={0.45} />
      <Flock kind="butterfly" count={26} scale={0.32} speed={2.2} colorA="#f2a541" colorB="#3fa7d6" flapSpeed={24} flapAmp={0.5} />
    </>
  )
}
