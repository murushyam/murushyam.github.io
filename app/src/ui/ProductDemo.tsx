import { lite } from '../lib/lite'
import { useEffect, useRef, useState } from 'react'
import type { Tool } from '../lib/content'

/* Lightweight live demos (Canvas 2D) — they only animate while on screen. */

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void

function useVisible<T extends Element>() {
  const ref = useRef<T>(null)
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: '80px' })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return [ref, vis] as const
}

function DemoCanvas({ draw, label }: { draw: Draw; label: string }) {
  const [wrap, vis] = useVisible<HTMLDivElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!vis) return
    const c = canvas.current!
    const ctx = c.getContext('2d')!
    let raf = 0
    const t0 = performance.now()
    const loop = () => {
      const dpr = Math.min(2, window.devicePixelRatio)
      const w = c.clientWidth
      const h = c.clientHeight
      if (c.width !== Math.round(w * dpr)) {
        c.width = Math.round(w * dpr)
        c.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      draw(ctx, w, h, (performance.now() - t0) / 1000)
      if (!lite) raf = requestAnimationFrame(loop) // lite version: one still frame
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [vis, draw])
  return (
    <div ref={wrap} className="scan relative h-40 overflow-hidden rounded-xl border border-white/10 bg-black/40">
      <canvas ref={canvas} className="h-full w-full" role="img" aria-label={label} />
    </div>
  )
}

const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7cf0b0'

const fts: Draw = (ctx, w, h, t) => {
  const N = 90
  const split = 62
  const f = (i: number) => Math.sin(i * 0.17 + t * 0.6) * 0.32 + Math.sin(i * 0.05 + 1) * 0.25 + Math.sin(i * 0.43) * 0.08
  const y = (v: number) => h * 0.55 - v * h * 0.55
  const x = (i: number) => 12 + (i / (N - 1)) * (w - 24)
  // fuzzy uncertainty band on the forecast
  ctx.beginPath()
  for (let i = split; i < N; i++) ctx.lineTo(x(i), y(f(i) + 0.05 + (i - split) * 0.006))
  for (let i = N - 1; i >= split; i--) ctx.lineTo(x(i), y(f(i) - 0.05 - (i - split) * 0.006))
  ctx.fillStyle = 'rgba(255,138,61,0.16)'
  ctx.fill()
  // risk threshold
  ctx.setLineDash([3, 4])
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'
  ctx.beginPath()
  ctx.moveTo(12, y(0.45))
  ctx.lineTo(w - 12, y(0.45))
  ctx.stroke()
  ctx.setLineDash([])
  // observed
  ctx.lineWidth = 1.6
  ctx.strokeStyle = accent()
  ctx.beginPath()
  for (let i = 0; i <= split; i++) ctx.lineTo(x(i), y(f(i)))
  ctx.stroke()
  // forecast
  ctx.strokeStyle = '#ff8a3d'
  ctx.beginPath()
  for (let i = split; i < N; i++) ctx.lineTo(x(i), y(f(i)))
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.font = '10px "JetBrains Mono", monospace'
  ctx.fillText('FWI · observed', 14, 14)
  ctx.fillStyle = '#ff8a3d'
  ctx.fillText('+1…30 d forecast', x(split) + 4, 14)
  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.fillText('extreme', w - 58, y(0.45) - 4)
}

const qrc: Draw = (ctx, w, h, t) => {
  const n = 12
  const cx = w * 0.36
  const cy = h * 0.5
  const R = Math.min(w * 0.26, h * 0.38)
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + t * 0.15
    return [cx + Math.cos(a) * R * (0.75 + 0.25 * Math.sin(i * 2.1)), cy + Math.sin(a) * R * (0.75 + 0.25 * Math.cos(i * 1.3))]
  })
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const s = Math.sin(t * 2 + i * 1.7 + j * 0.9)
      if (s < 0.35) continue
      ctx.strokeStyle = `rgba(143,198,255,${(s - 0.35) * 0.6})`
      ctx.beginPath()
      ctx.moveTo(pts[i][0], pts[i][1])
      ctx.lineTo(pts[j][0], pts[j][1])
      ctx.stroke()
    }
  pts.forEach(([px, py], i) => {
    const ph = Math.sin(t * 3 + i)
    ctx.fillStyle = `rgba(143,198,255,${0.5 + 0.5 * ph})`
    ctx.beginPath()
    ctx.arc(px, py, 3 + ph * 1.2, 0, Math.PI * 2)
    ctx.fill()
  })
  // readout trace
  const x0 = w * 0.68
  ctx.strokeStyle = accent()
  ctx.lineWidth = 1.4
  ctx.beginPath()
  for (let i = 0; i < 60; i++) {
    const xx = x0 + (i / 59) * (w - x0 - 12)
    ctx.lineTo(xx, cy + Math.sin(i * 0.3 + t * 2) * Math.cos(i * 0.11 - t) * h * 0.22)
  }
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.font = '10px "JetBrains Mono", monospace'
  ctx.fillText('12-qubit reservoir', 14, 14)
  ctx.fillText('ŷ(t+τ)', x0, 14)
}

const spectral: Draw = (ctx, w, h, t) => {
  const chl = 0.5 + 0.5 * Math.sin(t * 0.7)
  const tss = 0.5 + 0.5 * Math.sin(t * 0.43 + 2)
  const x = (nm: number) => 14 + ((nm - 400) / 500) * (w - 28)
  const R = (nm: number) => {
    let r = 0.02 + tss * 0.03 * (1 - (nm - 400) / 900)
    r += 0.035 * Math.exp(-(((nm - 560) / 40) ** 2)) * (0.6 + chl * 0.8) // green peak
    r -= 0.012 * Math.exp(-(((nm - 675) / 14) ** 2)) * chl // Chl-a absorption
    r += 0.03 * Math.exp(-(((nm - 705) / 18) ** 2)) * chl // red-edge
    r += tss * 0.02 * Math.exp(-(((nm - 810) / 40) ** 2))
    return r
  }
  const y = (r: number) => h - 22 - r * (h - 40) * 12
  const grad = ctx.createLinearGradient(x(400), 0, x(700), 0)
  ;['#6a00ff', '#0066ff', '#00c4a7', '#9be22d', '#ffd000', '#ff6a00', '#c20000'].forEach((c, i, a) => grad.addColorStop(i / (a.length - 1), c))
  ctx.fillStyle = grad
  ctx.globalAlpha = 0.5
  ctx.fillRect(x(400), h - 18, x(700) - x(400), 3)
  ctx.globalAlpha = 1
  ctx.strokeStyle = accent()
  ctx.lineWidth = 1.6
  ctx.beginPath()
  for (let nm = 400; nm <= 900; nm += 4) ctx.lineTo(x(nm), y(R(nm)))
  ctx.stroke()
  ctx.font = '10px "JetBrains Mono", monospace'
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.fillText('Rrs(λ)  400–900 nm', 14, 14)
  ctx.fillStyle = 'rgba(255,255,255,0.8)'
  ctx.fillText(`Chl-a ${(4 + chl * 38).toFixed(1)} mg/m³`, w - 140, 14)
  ctx.fillText(`TSS   ${(6 + tss * 40).toFixed(1)} g/m³`, w - 140, 28)
}

const SCENE_TEXT =
  '[synthetic demo] Sentinel-2 · Almora, Uttarakhand. Active fire front ~4.2 km on SW-facing slopes; dense smoke plume advecting NE. Two settlements within 3 km of the burn perimeter. Recommend evacuation route via NH-109.'

function VisionDemo() {
  const [n, setN] = useState(0)
  const [ref, vis] = useVisible<HTMLDivElement>()
  useEffect(() => {
    if (!vis) return
    const i = setInterval(() => setN((v) => (v > SCENE_TEXT.length + 40 ? 0 : v + 2)), 40)
    return () => clearInterval(i)
  }, [vis])
  return (
    <div ref={ref} className="scan relative grid h-40 grid-cols-[96px_1fr] gap-3 overflow-hidden rounded-xl border border-white/10 bg-black/40 p-3">
      <div className="relative overflow-hidden rounded-md border border-white/10 bg-[radial-gradient(circle_at_30%_60%,#3b1a0c_0,#16110c_26%,#1e2a17_50%,#2c3b22_100%)]">
        <div className="absolute left-[18%] top-[40%] h-8 w-12 rotate-12 rounded-[50%] bg-[radial-gradient(circle,#ff8a3d_0,#c2410c_40%,transparent_70%)] opacity-80 mix-blend-screen" />
        <div className="absolute inset-0 animate-pulse border border-[color:var(--accent)]/40" />
        <span className="absolute bottom-1 left-1 font-mono text-[8px] text-white/60">B12·B8A·B4</span>
      </div>
      <p className="font-mono text-[10.5px] leading-relaxed text-white/80">
        <span className="accent">brief›</span> {SCENE_TEXT.slice(0, n)}
        <span className="caret" />
      </p>
    </div>
  )
}

export function ProductDemo({ kind, name }: { kind: NonNullable<Tool['demo']>; name: string }) {
  if (kind === 'vision') return <VisionDemo />
  const draw = kind === 'fts' ? fts : kind === 'qrc' ? qrc : spectral
  return <DemoCanvas draw={draw} label={`${name} live demo`} />
}
