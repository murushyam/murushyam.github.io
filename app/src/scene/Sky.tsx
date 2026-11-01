import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { skyFragment, skyVertex } from '../shaders/sky'
import { ecoMaterial } from './materials'

export function Sky() {
  const ref = useRef<THREE.Mesh>(null!)
  const material = useMemo(
    () => ecoMaterial(skyVertex, skyFragment, {}, { side: THREE.BackSide, depthWrite: false }),
    [],
  )
  useFrame(({ camera }) => ref.current.position.copy(camera.position))
  return (
    <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[500, 48, 24]} />
    </mesh>
  )
}
