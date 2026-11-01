import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { computeEnv, env, heightAt, reducedMotion, state, U } from '../lib/env'

/** `?t=0..5` pins the ecosystem to a phase (screenshots / art direction). */
const qs = new URLSearchParams(window.location.search)
const DEBUG_T = qs.has('t') ? Math.min(5, Math.max(0, Number(qs.get('t')))) : null

const ray = new THREE.Raycaster()
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const hit = new THREE.Vector3()
const look = new THREE.Vector3()
const camTarget = new THREE.Vector3()
const lookTarget = new THREE.Vector3()

/**
 * The conductor: converts scroll progress into the ecological state, writes every
 * shared uniform once per frame, drives the camera rail, pointer picking and ripples.
 */
export function Director() {
  const { camera, size } = useThree()
  const rippleIdx = useRef(0)
  const lastRipple = useRef(0)
  const lookCur = useRef(new THREE.Vector3(0, 6, -20))

  useEffect(() => {
    U.uAspect.value = size.width / size.height
  }, [size])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 15)
    const time = clock.elapsedTime
    if (DEBUG_T !== null) state.progress = state.smooth = DEBUG_T / 5
    // damp scroll → scene progress
    state.smooth += (state.progress - state.smooth) * (1 - Math.exp(-dt * (reducedMotion ? 20 : 3.2)))
    computeEnv(state.smooth)

    // pointer velocity → wind vector; scroll velocity → gusts / turbulence
    const vel = Math.min(Math.abs(state.velocity) / 2500, 1.5)
    state.mouseVel.multiplyScalar(Math.exp(-dt * 2.5))
    U.uWind.value.lerp(new THREE.Vector2(state.mouseVel.x * 0.35, -state.mouseVel.y * 0.25), 1 - Math.exp(-dt * 3))
    U.uGust.value += (vel * (0.4 + env.heat) - U.uGust.value) * (1 - Math.exp(-dt * 4))

    U.uTime.value = time
    U.uSunDir.value.copy(env.sunDir)
    U.uSunColor.value.copy(env.sun).multiplyScalar(env.sunI)
    U.uAmbient.value.copy(env.ambient)
    U.uFogColor.value.copy(env.fog)
    U.uFogDensity.value = env.fogD
    U.uSkyTop.value.copy(env.skyTop)
    U.uHorizon.value.copy(env.horizon)
    U.uDry.value = env.dry
    U.uBurn.value = env.burn
    U.uFire.value = env.fire * (0.85 + 0.15 * Math.sin(time * 13) * Math.sin(time * 7.3))
    U.uSmoke.value = env.smoke
    U.uSmolder.value = env.smolder
    U.uWet.value = env.wet
    U.uRain.value = env.rain
    U.uRegrow.value = env.regrow
    U.uStorm.value = env.storm
    U.uFlash.value = state.flash

    // ---- pointer picking on the terrain (iterated plane intersection)
    U.uMouseNdc.value.copy(state.mouseActive ? state.mouse : new THREE.Vector2(9, 9))
    const mvel = state.mouseVel.length()
    U.uMouseForce.value += ((state.mouseActive ? 0.35 + Math.min(mvel * 0.6, 1.2) : 0) - U.uMouseForce.value) * (1 - Math.exp(-dt * 5))
    if (state.mouseActive) {
      ray.setFromCamera(state.mouse, camera)
      let h = 0
      let ok = false
      for (let i = 0; i < 3; i++) {
        plane.constant = -h
        if (!ray.ray.intersectPlane(plane, hit)) break
        h = heightAt(hit.x, hit.z)
        ok = true
      }
      if (ok && hit.distanceTo(camera.position) < 140) {
        state.mouseGround.copy(hit)
        U.uMouseGround.value.copy(hit)
        // cursor ripples on puddles
        if (env.wet > 0.15 && mvel > 0.15 && time - lastRipple.current > 0.12) {
          lastRipple.current = time
          const r = U.uRipples.value[rippleIdx.current++ % 8]
          r.set(hit.x, hit.z, time, Math.min(1, mvel))
        }
      } else U.uMouseGround.value.set(0, -999, 0)
    } else U.uMouseGround.value.set(0, -999, 0)

    // ---- camera rail + parallax + fire/thunder shake
    const par = reducedMotion ? 0 : 1
    camTarget.copy(env.camPos)
    camTarget.x += state.mouse.x * 1.1 * par
    camTarget.y += state.mouse.y * 0.5 * par
    const shake = (env.fire * 0.05 + state.flash * 0.08) * par
    camTarget.x += Math.sin(time * 23) * shake
    camTarget.y += Math.sin(time * 31 + 1) * shake
    camera.position.lerp(camTarget, 1 - Math.exp(-dt * 2.5))
    const minY = heightAt(camera.position.x, camera.position.z) + 1.4
    if (camera.position.y < minY) camera.position.y = minY
    lookTarget.copy(env.camLook)
    lookTarget.x += state.mouse.x * 2 * par
    lookCur.current.lerp(lookTarget, 1 - Math.exp(-dt * 2.5))
    look.copy(lookCur.current)
    camera.lookAt(look)
  })
  return null
}
