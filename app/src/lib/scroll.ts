import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { reducedMotion, state } from './env'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

/* Phase timeline is pinned to the DOM: phase i (1..4) is centred on its
   <PhaseBanner data-phase-anchor="i">, so the ecosystem transforms exactly as
   the visitor reaches the matching chapter, whatever the content length. */
let anchors: number[] = []
const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight)

function computeAnchors() {
  const max = maxScroll()
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-phase-anchor]')).sort(
    (a, b) => Number(a.dataset.phaseAnchor) - Number(b.dataset.phaseAnchor),
  )
  const pts = els.map((el) => el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.1)
  const a = [0, ...pts, max].map((v) => Math.min(max, Math.max(0, v)))
  for (let i = 1; i < a.length; i++) a[i] = Math.max(a[i], a[i - 1] + 1)
  anchors = a.length === 6 ? a : []
}

/** Scroll offset (px) → phase-space progress 0..1 (piecewise linear through the anchors). */
function mapScroll(y: number) {
  if (!anchors.length) return y / maxScroll()
  for (let i = 0; i < 5; i++) {
    if (y <= anchors[i + 1] || i === 4) {
      const f = Math.min(1, Math.max(0, (y - anchors[i]) / (anchors[i + 1] - anchors[i])))
      return (i + f) / 5
    }
  }
  return 1
}

/** Lenis inertial scrolling wired into GSAP's ticker + ScrollTrigger. */
export function initSmoothScroll() {
  if (!reducedMotion) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.4 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((time) => lenis?.raf(time * 1000))
    gsap.ticker.lagSmoothing(0)
  }

  computeAnchors()
  const st = ScrollTrigger.create({
    trigger: document.documentElement,
    start: 0,
    end: 'max',
    onRefresh: computeAnchors,
    onUpdate: (self) => {
      state.progress = mapScroll(self.scroll())
      state.velocity = self.getVelocity()
    },
  })

  // pointer → NDC + velocity
  let lx = 0
  let ly = 0
  let lt = performance.now()
  const onMove = (e: PointerEvent) => {
    const x = (e.clientX / window.innerWidth) * 2 - 1
    const y = -(e.clientY / window.innerHeight) * 2 + 1
    const now = performance.now()
    const dt = Math.max(1, now - lt) / 1000
    if (state.mouseActive) {
      state.mouseVel.x += ((x - lx) / dt - state.mouseVel.x) * 0.25
      state.mouseVel.y += ((y - ly) / dt - state.mouseVel.y) * 0.25
    }
    state.mouse.set(x, y)
    state.mouseActive = true
    lx = x
    ly = y
    lt = now
  }
  const onLeave = () => (state.mouseActive = false)
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave)

  return () => {
    st.kill()
    lenis?.destroy()
    lenis = null
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerdown', onMove)
    document.removeEventListener('pointerleave', onLeave)
  }
}

export function scrollToTarget(target: string | number | HTMLElement) {
  if (lenis) lenis.scrollTo(target as never, { duration: 1.8, easing: (t: number) => 1 - Math.pow(1 - t, 4) })
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' })
  else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
  }
}

/** Jump to the scroll offset where phase i (0..4) is fully established. */
export function scrollToPhase(i: number) {
  if (!anchors.length) computeAnchors()
  const y = i === 0 ? 0 : anchors.length ? anchors[i] + window.innerHeight * 0.2 : (maxScroll() * i) / 5
  scrollToTarget(Math.round(y))
}

export function setScrollLocked(locked: boolean) {
  if (!lenis) return
  if (locked) lenis.stop()
  else lenis.start()
}
