import L from 'leaflet'
import { Grid, sampleGrid } from '../../lib/weather'
import { buildLut, Layer } from './scales'

/**
 * Windy-style overlay: a smooth colour field (scalar) + advected particle streaks (vector).
 *
 * On every view change we pre-compute, for a lattice of B×B-pixel screen blocks, the fractional
 * grid coordinates of each block centre (one unproject per block). Per time step the scalar and
 * vector fields are then cheap bilinear samples, written into a tiny ImageData that the GPU
 * upscales with smoothing — and particles read their velocity straight from the block arrays.
 */
const B = 5

export class FlowLayer {
  private map: L.Map
  private pane: HTMLElement
  private heat = document.createElement('canvas')
  private parts = document.createElement('canvas')
  private small = document.createElement('canvas')
  private grid: Grid | null = null
  private layer: Layer
  private lut = { lut: new Uint8ClampedArray(1024), lo: 0, hi: 1 }
  private t = 0
  private bw = 0
  private bh = 0
  private gx = new Float32Array(0)
  private gy = new Float32Array(0)
  private val = new Float32Array(0)
  private u = new Float32Array(0)
  private v = new Float32Array(0)
  private px = new Float32Array(0)
  private py = new Float32Array(0)
  private age = new Float32Array(0)
  private raf = 0
  private moving = false
  private visible = true
  private dpr = Math.min(2, window.devicePixelRatio || 1)
  private density: number

  constructor(map: L.Map, layer: Layer, density = 1) {
    this.map = map
    this.layer = layer
    this.density = density
    this.lut = buildLut(layer)
    this.pane = map.createPane('flow')
    this.pane.style.zIndex = '350'
    this.pane.style.pointerEvents = 'none'
    for (const c of [this.heat, this.parts]) {
      c.style.position = 'absolute'
      c.style.left = '0'
      c.style.top = '0'
      c.style.pointerEvents = 'none'
      this.pane.appendChild(c)
    }
    this.heat.style.opacity = '0.82'
    this.heat.style.transition = 'opacity .25s'
    this.parts.style.transition = 'opacity .2s'
    map.on('movestart', this.onMoveStart)
    map.on('zoomstart', this.onZoomStart)
    map.on('moveend', this.reset)
    map.on('resize', this.reset)
    this.reset()
    this.loop()
  }

  setGrid(g: Grid) {
    this.grid = g
    this.reset()
  }
  setLayer(l: Layer) {
    this.layer = l
    this.lut = buildLut(l)
    this.recompute()
  }
  setTime(t: number) {
    this.t = t
    this.recompute()
  }
  setVisible(v: boolean) {
    this.visible = v
  }

  /** Value + flow vector at a lat/lng for the current layer & time (for hover read-outs). */
  probe(ll: L.LatLng) {
    const g = this.grid
    if (!g) return null
    let lon = ll.lng
    while (lon < g.west - 180) lon += 360
    while (lon > g.east + 180) lon -= 360
    const gx = ((lon - g.west) / (g.east - g.west)) * (g.cols - 1)
    const gy = ((ll.lat - g.south) / (g.north - g.south)) * (g.rows - 1)
    const w = this.layer.vector === 'wave'
    const u = sampleGrid(g, w ? 'wave_u' : 'wind_u', gx, gy, this.t)
    const v = sampleGrid(g, w ? 'wave_v' : 'wind_v', gx, gy, this.t)
    return { value: this.scalarAt(gx, gy), u, v }
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.map.off('movestart', this.onMoveStart)
    this.map.off('zoomstart', this.onZoomStart)
    this.map.off('moveend', this.reset)
    this.map.off('resize', this.reset)
    this.pane.remove()
  }

  private scalarAt(gx: number, gy: number) {
    const g = this.grid!
    const s = this.layer.scalar
    if (s === 'wind_speed') return Math.hypot(sampleGrid(g, 'wind_u', gx, gy, this.t), sampleGrid(g, 'wind_v', gx, gy, this.t))
    return sampleGrid(g, s, gx, gy, this.t)
  }

  private onMoveStart = () => {
    this.moving = true
    this.parts.style.opacity = '0'
  }
  private onZoomStart = () => {
    this.heat.style.opacity = '0'
  }

  private reset = () => {
    const size = this.map.getSize()
    const tl = this.map.containerPointToLayerPoint([0, 0])
    L.DomUtil.setPosition(this.heat, tl)
    L.DomUtil.setPosition(this.parts, tl)
    this.heat.width = size.x
    this.heat.height = size.y
    this.parts.width = Math.round(size.x * this.dpr)
    this.parts.height = Math.round(size.y * this.dpr)
    this.parts.style.width = this.heat.style.width = `${size.x}px`
    this.parts.style.height = this.heat.style.height = `${size.y}px`

    this.bw = Math.ceil(size.x / B) + 1
    this.bh = Math.ceil(size.y / B) + 1
    const M = this.bw * this.bh
    this.gx = new Float32Array(M)
    this.gy = new Float32Array(M)
    this.val = new Float32Array(M)
    this.u = new Float32Array(M)
    this.v = new Float32Array(M)
    const g = this.grid
    if (g) {
      // unproject one column (lng) and one row (lat) — Mercator is separable
      const lngs = new Float32Array(this.bw)
      const lats = new Float32Array(this.bh)
      for (let i = 0; i < this.bw; i++) lngs[i] = this.map.containerPointToLatLng([i * B, 0]).lng
      for (let j = 0; j < this.bh; j++) lats[j] = this.map.containerPointToLatLng([0, j * B]).lat
      for (let j = 0; j < this.bh; j++)
        for (let i = 0; i < this.bw; i++) {
          let lon = lngs[i]
          while (lon < g.west - 180) lon += 360
          while (lon > g.east + 180) lon -= 360
          const k = j * this.bw + i
          this.gx[k] = ((lon - g.west) / (g.east - g.west)) * (g.cols - 1)
          this.gy[k] = ((lats[j] - g.south) / (g.north - g.south)) * (g.rows - 1)
        }
    }
    const count = Math.round(Math.min(5200, (size.x * size.y) / 210) * this.density)
    this.px = new Float32Array(count)
    this.py = new Float32Array(count)
    this.age = new Float32Array(count)
    for (let i = 0; i < count; i++) this.spawn(i, true)
    this.parts.getContext('2d')!.clearRect(0, 0, this.parts.width, this.parts.height)
    this.recompute()
    this.moving = false
    this.heat.style.opacity = '0.82'
    this.parts.style.opacity = '1'
  }

  private spawn(i: number, randomAge = false) {
    this.px[i] = Math.random() * (this.bw - 1) * B
    this.py[i] = Math.random() * (this.bh - 1) * B
    this.age[i] = randomAge ? Math.random() * 90 : 0
  }

  private recompute() {
    const g = this.grid
    const M = this.bw * this.bh
    if (!g || !M) return
    const wave = this.layer.vector === 'wave'
    const ku = wave ? 'wave_u' : 'wind_u'
    const kv = wave ? 'wave_v' : 'wind_v'
    const speed = wave ? 1.15 : 0.2 // px / frame per (m or m/s)
    // particles move in screen space: east = +x, north = −y (Mercator is conformal)
    for (let k = 0; k < M; k++) {
      const x = this.gx[k]
      const y = this.gy[k]
      this.val[k] = this.scalarAt(x, y)
      this.u[k] = sampleGrid(g, ku, x, y, this.t) * speed
      this.v[k] = -sampleGrid(g, kv, x, y, this.t) * speed
    }
    // colour field
    this.small.width = this.bw
    this.small.height = this.bh
    const sctx = this.small.getContext('2d')!
    const img = sctx.createImageData(this.bw, this.bh)
    const { lut, lo, hi } = this.lut
    const span = hi - lo
    for (let k = 0; k < M; k++) {
      const val = this.val[k]
      if (!Number.isFinite(val)) continue
      const li = Math.max(0, Math.min(255, Math.round(((val - lo) / span) * 255))) * 4
      img.data[k * 4] = lut[li]
      img.data[k * 4 + 1] = lut[li + 1]
      img.data[k * 4 + 2] = lut[li + 2]
      img.data[k * 4 + 3] = lut[li + 3]
    }
    sctx.putImageData(img, 0, 0)
    const hctx = this.heat.getContext('2d')!
    hctx.clearRect(0, 0, this.heat.width, this.heat.height)
    hctx.imageSmoothingEnabled = true
    hctx.imageSmoothingQuality = 'high'
    // block k is centred on pixel (i·B, j·B): shift by half a block so samples land on their pixels
    hctx.drawImage(this.small, -B / 2, -B / 2, this.bw * B, this.bh * B)
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    if (!this.visible || this.moving || !this.grid || !this.px.length) return
    const ctx = this.parts.getContext('2d')!
    const d = this.dpr
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = 'rgba(0,0,0,0.92)'
    ctx.fillRect(0, 0, this.parts.width, this.parts.height)
    ctx.globalCompositeOperation = 'source-over'
    ctx.setTransform(d, 0, 0, d, 0, 0)
    ctx.lineWidth = 1.1
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'
    ctx.lineCap = 'round'
    ctx.beginPath()
    const W = (this.bw - 1) * B
    const H = (this.bh - 1) * B
    for (let i = 0; i < this.px.length; i++) {
      const x = this.px[i]
      const y = this.py[i]
      const k = Math.round(y / B) * this.bw + Math.round(x / B)
      const u = this.u[k]
      const v = this.v[k]
      if (!(Number.isFinite(u) && Number.isFinite(v)) || this.age[i] > 100 || u * u + v * v < 0.0004) {
        this.spawn(i)
        continue
      }
      const nx = x + u
      const ny = y + v
      if (nx < 0 || ny < 0 || nx > W || ny > H) {
        this.spawn(i)
        continue
      }
      ctx.moveTo(x, y)
      ctx.lineTo(nx, ny)
      this.px[i] = nx
      this.py[i] = ny
      this.age[i]++
    }
    ctx.stroke()
  }
}
