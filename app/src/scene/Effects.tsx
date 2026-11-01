import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useMemo } from 'react'
import * as THREE from 'three'
import { env, isMobile, state } from '../lib/env'
import { AtmosEffect } from '../shaders/atmos'

const sunWorld = new THREE.Vector3()
const fwd = new THREE.Vector3()
let velS = 0

export function Effects() {
  const atmos = useMemo(() => new AtmosEffect({ raySteps: isMobile ? 1 : 28 }), [])

  useFrame(({ camera, clock, size }) => {
    // damped so a programmatic jump-scroll doesn't spike the effect
    velS += (Math.min(Math.abs(state.velocity) / 2500, 1) - velS) * 0.08
    atmos.set('uT', clock.elapsedTime)
    // heat shimmer intensifies with scroll speed (thermal turbulence)
    atmos.set('uHaze', env.heat * (1 + velS * 0.8))
    atmos.set('uRainAmt', env.rain)
    atmos.set('uFlashAmt', state.flash)
    atmos.set('uAsp', size.width / size.height)
    atmos.set('uChroma', Math.min(0.0035, 0.0008 + env.heat * 0.0012 + env.fire * 0.0012 + velS * 0.001))
    // project the sun for crepuscular rays
    camera.getWorldDirection(fwd)
    const facing = fwd.dot(env.sunDir)
    sunWorld.copy(camera.position).addScaledVector(env.sunDir, 400).project(camera)
    atmos.sunUv.set(sunWorld.x * 0.5 + 0.5, sunWorld.y * 0.5 + 0.5)
    const onScreen = facing > 0 ? THREE.MathUtils.smoothstep(facing, 0.2, 0.75) : 0
    atmos.set('uRaysAmt', isMobile ? 0 : env.rays * onScreen * (1 - env.storm))
  })

  return (
    <EffectComposer multisampling={0}>
      <primitive object={atmos} />
      {!isMobile ? <Bloom intensity={0.9} luminanceThreshold={0.95} luminanceSmoothing={0.2} mipmapBlur radius={0.7} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.25} darkness={0.62} />
    </EffectComposer>
  )
}
