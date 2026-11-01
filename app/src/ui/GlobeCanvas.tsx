import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { WeatherHotspot } from '../lib/liveScraper'

type GlobeProps = {
  hotspots: WeatherHotspot[]
  activeId: string
  onSelect: (id: string) => void
}

export function GlobeCanvas({ hotspots, activeId, onSelect }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const isVisibleRef = useRef(true)
  const targetRotationRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    // Viewport visibility observer to avoid GPU usage when scrolled out
    const io = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting
    }, { threshold: 0.05 })
    io.observe(container)

    // Three.js Scene Setup
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000)
    camera.position.z = 210

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)

    const globeRadius = 68
    const globeGroup = new THREE.Group()
    scene.add(globeGroup)

    // 1. Base Core Globe Sphere
    const sphereGeo = new THREE.SphereGeometry(globeRadius, 36, 36)
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x050c18,
      wireframe: false,
    })
    const baseSphere = new THREE.Mesh(sphereGeo, sphereMat)
    globeGroup.add(baseSphere)

    // 2. Graticule Lat/Lon Wireframe Grid
    const wireGeo = new THREE.SphereGeometry(globeRadius * 1.002, 24, 18)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1f3d5c,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    })
    const wireSphere = new THREE.Mesh(wireGeo, wireMat)
    globeGroup.add(wireSphere)

    // 3. Dot-matrix Continental Landmasses
    const dotCount = 2800
    const dotGeo = new THREE.BufferGeometry()
    const dotPos = new Float32Array(dotCount * 3)
    const dotColors = new Float32Array(dotCount * 3)

    function latLonToVec3(lat: number, lon: number, r: number) {
      const phi = (90 - lat) * (Math.PI / 180)
      const theta = (lon + 180) * (Math.PI / 180)
      const x = -(r * Math.sin(phi) * Math.cos(theta))
      const z = r * Math.sin(phi) * Math.sin(theta)
      const y = r * Math.cos(phi)
      return new THREE.Vector3(x, y, z)
    }

    function isLand(lat: number, lon: number) {
      if (lat >= 6 && lat <= 38 && lon >= 66 && lon <= 98) return true // India / South Asia
      if (lat >= 35 && lat <= 70 && lon >= -10 && lon <= 80) return true // Europe / Central Asia
      if (lat >= 10 && lat <= 60 && lon >= 95 && lon <= 145) return true // East Asia
      if (lat >= -35 && lat <= 35 && lon >= -18 && lon <= 50) return true // Africa
      if (lat >= 15 && lat <= 70 && lon >= -160 && lon <= -50) return true // North America
      if (lat >= -55 && lat <= 12 && lon >= -82 && lon <= -34) return true // South America
      if (lat >= -44 && lat <= -10 && lon >= 112 && lon <= 154) return true // Australia
      return false
    }

    let ptr = 0
    for (let i = 0; i < dotCount; i++) {
      const lat = (Math.random() - 0.5) * 160
      const lon = (Math.random() - 0.5) * 360
      const land = isLand(lat, lon)
      const p = latLonToVec3(lat, lon, globeRadius * (land ? 1.01 : 0.995))
      dotPos[ptr * 3] = p.x
      dotPos[ptr * 3 + 1] = p.y
      dotPos[ptr * 3 + 2] = p.z

      if (land) {
        // Cyan / emerald highlight for landmasses
        dotColors[ptr * 3] = 0.25
        dotColors[ptr * 3 + 1] = 0.85
        dotColors[ptr * 3 + 2] = 0.65
      } else {
        dotColors[ptr * 3] = 0.08
        dotColors[ptr * 3 + 1] = 0.18
        dotColors[ptr * 3 + 2] = 0.32
      }
      ptr++
    }

    dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPos, 3))
    dotGeo.setAttribute('color', new THREE.BufferAttribute(dotColors, 3))
    const dotMat = new THREE.PointsMaterial({
      size: 1.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    })
    const dotsMesh = new THREE.Points(dotGeo, dotMat)
    globeGroup.add(dotsMesh)

    // 4. Hotspot Markers & Beacons
    const markers: { id: string; mesh: THREE.Group; pulse: THREE.Mesh }[] = []
    hotspots.forEach((h) => {
      const g = new THREE.Group()
      const pos = latLonToVec3(h.lat, h.lon, globeRadius * 1.02)
      g.position.copy(pos)

      // core ember dot
      const isCrit = h.status === 'critical' || h.status === 'alert'
      const col = isCrit ? 0xff4d26 : 0x7cf0b0
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 12, 12),
        new THREE.MeshBasicMaterial({ color: col })
      )
      g.add(core)

      // pulsing beacon ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 3.4, 20),
        new THREE.MeshBasicMaterial({
          color: col,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.6,
        })
      )
      ring.lookAt(pos.clone().multiplyScalar(2))
      g.add(ring)

      globeGroup.add(g)
      markers.push({ id: h.id, mesh: g, pulse: ring })
    })

    // 5. Atmosphere Glow Shell
    const glowGeo = new THREE.SphereGeometry(globeRadius * 1.15, 32, 32)
    const glowMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.65 - dot(vNormal, vec3(0, 0, 1.0)), 2.2);
          gl_FragColor = vec4(0.2, 0.7, 0.9, 1.0) * intensity * 0.45;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
    })
    globeGroup.add(new THREE.Mesh(glowGeo, glowMat))

    // Drag to Rotate Interaction
    let isDragging = false
    let startMouse = { x: 0, y: 0 }
    let prevMouse = { x: 0, y: 0 }
    let autoRotate = true
    const raycaster = new THREE.Raycaster()
    const mouseCoord = new THREE.Vector2()

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true
      autoRotate = false
      targetRotationRef.current = null
      startMouse = { x: e.clientX, y: e.clientY }
      prevMouse = { x: e.clientX, y: e.clientY }
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return
      const deltaX = e.clientX - prevMouse.x
      const deltaY = e.clientY - prevMouse.y
      globeGroup.rotation.y += deltaX * 0.007
      globeGroup.rotation.x = Math.max(-1.1, Math.min(1.1, globeGroup.rotation.x + deltaY * 0.007))
      prevMouse = { x: e.clientX, y: e.clientY }
    }

    const onMouseUp = (e: MouseEvent) => {
      isDragging = false
      // If click without drag, test raycast against hotspot markers
      const moveDist = Math.hypot(e.clientX - startMouse.x, e.clientY - startMouse.y)
      if (moveDist < 6 && container) {
        const rect = container.getBoundingClientRect()
        mouseCoord.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        mouseCoord.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
        raycaster.setFromCamera(mouseCoord, camera)
        for (const m of markers) {
          const hits = raycaster.intersectObjects(m.mesh.children, true)
          if (hits.length > 0) {
            onSelect(m.id)
            break
          }
        }
      }
      setTimeout(() => (autoRotate = true), 4000)
    }

    canvas.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)

    // Resize Handler
    const onResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    // Fly-to target function
    const flyToHotspot = (id: string) => {
      const h = hotspots.find((x) => x.id === id)
      if (!h) return
      autoRotate = false
      const targetPhi = (90 - h.lat) * (Math.PI / 180)
      const targetTheta = (h.lon + 180) * (Math.PI / 180)
      targetRotationRef.current = {
        x: targetPhi - Math.PI / 2,
        y: -targetTheta + Math.PI / 2,
      }
    }

    // Animation Loop
    let raf = 0
    let clock = new THREE.Clock()

    const animate = () => {
      raf = requestAnimationFrame(animate)
      if (!isVisibleRef.current) return

      const delta = clock.getDelta()
      const t = clock.getElapsedTime()

      // Beacon pulsing
      markers.forEach((m) => {
        const isSelected = m.id === activeId
        const s = isSelected ? 1.0 + Math.sin(t * 6) * 0.35 : 1.0 + Math.sin(t * 3) * 0.15
        m.pulse.scale.set(s, s, s)
        const mat = m.pulse.material as THREE.MeshBasicMaterial
        mat.opacity = isSelected ? 0.85 : 0.4
      })

      // Interpolate towards selected hotspot if set
      if (targetRotationRef.current) {
        globeGroup.rotation.x += (targetRotationRef.current.x - globeGroup.rotation.x) * 0.06
        globeGroup.rotation.y += (targetRotationRef.current.y - globeGroup.rotation.y) * 0.06
        if (
          Math.abs(targetRotationRef.current.x - globeGroup.rotation.x) < 0.005 &&
          Math.abs(targetRotationRef.current.y - globeGroup.rotation.y) < 0.005
        ) {
          targetRotationRef.current = null
          setTimeout(() => (autoRotate = true), 5000)
        }
      } else if (autoRotate) {
        globeGroup.rotation.y += 0.25 * delta
      }

      renderer.render(scene, camera)
    }

    animate()

    // Store flyTo function on container for updates
    ;(container as any).__flyTo = flyToHotspot

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      canvas.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
    }
  }, [hotspots])

  // React to activeId prop change
  useEffect(() => {
    if (containerRef.current && (containerRef.current as any).__flyTo) {
      ;(containerRef.current as any).__flyTo(activeId)
    }
  }, [activeId])

  return (
    <div ref={containerRef} className="relative h-[380px] w-full cursor-grab overflow-hidden rounded-2xl active:cursor-grabbing sm:h-[460px]">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-4 rounded-full border border-white/10 bg-black/40 px-3 py-1 font-mono text-[10.5px] text-white/50 backdrop-blur-md">
        Drag to rotate · Click hotspot to focus
      </div>
    </div>
  )
}
