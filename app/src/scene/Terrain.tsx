import { useMemo } from 'react'
import * as THREE from 'three'
import { heightAt, isMobile } from '../lib/env'
import { terrainFragment, terrainVertex } from '../shaders/terrain'
import { ecoMaterial } from './materials'

export function Terrain() {
  const geometry = useMemo(() => {
    const seg = isMobile ? 140 : 260
    const g = new THREE.PlaneGeometry(420, 420, seg, seg)
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0, -110)
    const pos = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)))
    g.computeVertexNormals()
    return g
  }, [])
  const material = useMemo(() => ecoMaterial(terrainVertex, terrainFragment), [])
  return <mesh geometry={geometry} material={material} frustumCulled={false} />
}
