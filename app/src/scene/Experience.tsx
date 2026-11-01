import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Suspense, useState } from 'react'
import * as THREE from 'three'
import { isMobile, state } from '../lib/env'
import { Wildlife } from './Boids'
import { Director } from './Director'
import { Effects } from './Effects'
import { Forest } from './Forest'
import { Grass } from './Grass'
import { Lightning } from './Lightning'
import { ParticleLayers } from './Particles'
import { Sky } from './Sky'
import { Terrain } from './Terrain'

export default function Experience({ onReady }: { onReady?: () => void }) {
  const [dpr, setDpr] = useState(isMobile ? 1.25 : 1.5)
  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      camera={{ fov: 52, near: 0.1, far: 1200, position: [0, 6, 26] }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false, depth: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NoToneMapping
        gl.setClearColor('#0b1110')
        requestAnimationFrame(() => onReady?.())
      }}
      aria-hidden
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(isMobile ? 1.5 : 2, d + 0.25))}
        onChange={({ fps }) => (state.fps = fps)}
      >
        <Suspense fallback={null}>
          <Director />
          <Sky />
          <Terrain />
          <Forest />
          <Grass />
          <Wildlife />
          <ParticleLayers />
          <Lightning />
          <Effects />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  )
}
