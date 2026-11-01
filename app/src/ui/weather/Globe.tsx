import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { feature } from 'topojson-client'
import land110 from 'world-atlas/land-110m.json'
import type { SiteNow } from '../../lib/weather'
import { buildLut, LAYERS } from './scales'

const R = 68
const D2R = Math.PI / 180

/** lat/lon → position on a sphere whose +Z faces the camera at (lat 0, lon 0) */
function ll2v(lat: number, lon: number, r: number) {
  const φ = lat * D2R
  const λ = lon * D2R
  return new THREE.Vector3(r * Math.cos(φ) * Math.sin(λ), r * Math.sin(φ), r * Math.cos(φ) * Math.cos(λ))
}

/** Rasterise Natural Earth 110 m land polygons into an equirectangular mask. */
function landMask(w = 720, h = 360) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const topo = land110 as any
  const geo = feature(topo, topo.objects.land) as any
  ctx.fillStyle = '#fff'
  const draw = (rings: number[][][]) => {
    ctx.beginPath()
    for (const ring of rings)
      ring.forEach(([lon, lat], i) => {
        const x = ((lon + 180) / 360) * w
        const y = ((90 - lat) / 180) * h
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
      })
    ctx.fill('evenodd')
  }
  for (const f of geo.features ?? [geo]) {
    const g = f.geometry
    if (g.type === 'Polygon') draw(g.coordinates)
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(draw)
  }
  const data = ctx.getImageData(0, 0, w, h).data
  return (lat: number, lon: number) => {
    const x = Math.min(w - 1, Math.max(0, Math.floor(((lon + 180) / 360) * w)))
    const y = Math.min(h - 1, Math.max(0, Math.floor(((90 - lat) / 180) * h)))
    return data[(y * w + x) * 4] > 127
  }
}

export function Globe({ sites, activeId, onSelect }: { sites: SiteNow[] | null; activeId?: string; onSelect: (s: SiteNow) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const api = useRef<{ setSites: (s: SiteNow[]) => void; focus: (id?: string) => void } | null>(null)
  const sel = useRef(onSelect)
  sel.current = onSelect

  useEffect(() => {
    const el = box.current!
    const W = () => el.clientWidth
    const H = () => el.clientHeight
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.setSize(W(), H())
    el.appendChild(renderer.domElement)
    renderer.domElement.style.touchAction = 'pan-y'
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, W() / H(), 1, 1000)
    camera.position.z = 230

    const globe = new THREE.Group()
    scene.add(globe)
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), new THREE.MeshBasicMaterial({ color: 0x07121c })))

    // graticule every 15°
    const grat: number[] = []
    for (let lat = -75; lat <= 75; lat += 15)
      for (let lon = -180; lon < 180; lon += 3) {
        const a = ll2v(lat, lon, R * 1.001)
        const b = ll2v(lat, lon + 3, R * 1.001)
        grat.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    for (let lon = -180; lon < 180; lon += 15)
      for (let lat = -84; lat < 84; lat += 3) {
        const a = ll2v(lat, lon, R * 1.001)
        const b = ll2v(lat + 3, lon, R * 1.001)
        grat.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    const gg = new THREE.BufferGeometry()
    gg.setAttribute('position', new THREE.Float32BufferAttribute(grat, 3))
    globe.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x1d3a52, transparent: true, opacity: 0.45 })))

    // land dot-matrix (Fibonacci lattice, real coastlines)
    const isLand = landMask()
    const pts: number[] = []
    const M = 40000
    const ga = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < M; i++) {
      const y = 1 - (i / (M - 1)) * 2
      const lat = Math.asin(y) / D2R
      const lon = ((((i * ga) / D2R) % 360) + 360) % 360 - 180
      if (!isLand(lat, lon)) continue
      const v = ll2v(lat, lon, R * 1.004)
      pts.push(v.x, v.y, v.z)
    }
    const dg = new THREE.BufferGeometry()
    dg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    globe.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x5fd3a8, size: 1.1, sizeAttenuation: true, transparent: true, opacity: 0.9 })))

    // fresnel atmosphere
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.12, 48, 48),
        new THREE.ShaderMaterial({
          vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'varying vec3 n; void main(){ float i = pow(0.72 - dot(n, vec3(0,0,1.)), 3.0); gl_FragColor = vec4(0.25,0.75,0.95,1.) * i; }',
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
        }),
      ),
    )

    // site markers
    const markers = new THREE.Group()
    globe.add(markers)
    let data: SiteNow[] = []
    let active: string | undefined
    const { lut, lo, hi } = buildLut(LAYERS.find((l) => l.id === 'temp')!)
    const tempColor = (t: number) => {
      const i = Math.max(0, Math.min(255, Math.round(((t - lo) / (hi - lo)) * 255))) * 4
      return new THREE.Color(lut[i] / 255, lut[i + 1] / 255, lut[i + 2] / 255)
    }
    const setSites = (s: SiteNow[]) => {
      data = s
      markers.clear()
      s.forEach((site) => {
        const g = new THREE.Group()
        const p = ll2v(site.lat, site.lon, R * 1.012)
        g.position.copy(p)
        g.lookAt(p.clone().multiplyScalar(2))
        const col = Number.isFinite(site.temp) ? tempColor(site.temp) : new THREE.Color(0xffffff)
        const core = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), new THREE.MeshBasicMaterial({ color: col }))
        const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.1, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, side: THREE.DoubleSide }))
        const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 8, 6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75 }))
        spike.rotation.x = Math.PI / 2
        spike.position.z = 4
        g.add(core, ring, spike)
        g.userData = { id: site.id, ring }
        markers.add(g)
      })
    }

    // orientation: Euler XYZ ⇒ applied Y (longitude) then X (latitude)
    const rot = { x: 0.35, y: -80 * D2R }
    let target: { x: number; y: number } | null = null
    let auto = true
    let idleTimer = 0
    const focus = (id?: string) => {
      active = id
      const s = data.find((d) => d.id === id)
      if (!s) return
      let ty = -s.lon * D2R
      // shortest way round
      while (ty - rot.y > Math.PI) ty -= Math.PI * 2
      while (ty - rot.y < -Math.PI) ty += Math.PI * 2
      target = { x: s.lat * D2R, y: ty }
      auto = false
    }
    api.current = { setSites, focus }

    // pointer drag + click-pick
    const ray = new THREE.Raycaster()
    let down: { x: number; y: number; rx: number; ry: number } | null = null
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, rx: rot.x, ry: rot.y }
      auto = false
      target = null
      clearTimeout(idleTimer)
    }
    const onMove = (e: PointerEvent) => {
      if (!down) return
      rot.y = down.ry + (e.clientX - down.x) * 0.006
      rot.x = Math.max(-1.2, Math.min(1.2, down.rx + (e.clientY - down.y) * 0.006))
    }
    const onUp = (e: PointerEvent) => {
      if (!down) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      down = null
      idleTimer = window.setTimeout(() => (auto = true), 6000)
      if (moved > 5) return
      const r = renderer.domElement.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera)
      ray.params.Points = { threshold: 0 }
      const hit = ray.intersectObjects(markers.children, true)[0]
      let o: THREE.Object3D | null = hit?.object ?? null
      while (o && !o.userData.id) o = o.parent
      const s = o && data.find((d) => d.id === o!.userData.id)
      if (s) sel.current(s)
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)

    const ro = new ResizeObserver(() => {
      camera.aspect = W() / H()
      camera.updateProjectionMatrix()
      renderer.setSize(W(), H())
    })
    ro.observe(el)
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(el)

    const clock = new THREE.Clock()
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, clock.getDelta())
      if (!visible) return
      const t = clock.elapsedTime
      if (target) {
        rot.x += (target.x - rot.x) * 0.08
        rot.y += (target.y - rot.y) * 0.08
        if (Math.abs(target.x - rot.x) + Math.abs(target.y - rot.y) < 0.002) target = null
      } else if (auto) rot.y += dt * 0.12
      globe.rotation.set(rot.x, rot.y, 0, 'XYZ')
      markers.children.forEach((g) => {
        const on = g.userData.id === active
        const s = on ? 1.3 + Math.sin(t * 5) * 0.35 : 1 + Math.sin(t * 2 + g.id) * 0.08
        const ring = g.userData.ring as THREE.Mesh
        ring.scale.setScalar(s)
        ;(ring.material as THREE.MeshBasicMaterial).opacity = on ? 0.95 : 0.45
      })
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mat = m.material as THREE.Material | undefined
        mat?.dispose?.()
      })
      renderer.dispose()
      renderer.domElement.remove()
      api.current = null
    }
  }, [])

  useEffect(() => {
    if (sites) api.current?.setSites(sites)
    api.current?.focus(activeId)
  }, [sites, activeId])

  return (
    <div ref={box} className="relative h-[420px] w-full cursor-grab overflow-hidden rounded-2xl active:cursor-grabbing sm:h-[520px]">
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/10 bg-black/50 px-3 py-1 font-mono text-[10.5px] text-white/55">
        Drag to rotate · click a marker · colour = live air temperature
      </div>
    </div>
  )
}
