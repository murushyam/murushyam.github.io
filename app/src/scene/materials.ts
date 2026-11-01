import * as THREE from 'three'
import { U } from '../lib/env'

/** Build a ShaderMaterial that shares the global ecological uniforms by reference. */
export function ecoMaterial(
  vertexShader: string,
  fragmentShader: string,
  extra: Record<string, THREE.IUniform> = {},
  opts: Partial<THREE.ShaderMaterialParameters> = {},
) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { ...U, ...extra },
    ...opts,
  })
}
