import { useEffect, useRef, useState } from 'react'
import { env, isMobile, reducedMotion } from '../lib/env'

/* ------------------------------------------------------------------------- *
 *  Cursor-sized pandas and butterflies living on the page's letters.         *
 *  Pandas walk on text lines, jump between them and chase butterflies;       *
 *  butterflies flutter and perch on words. Clicking scares them. When the    *
 *  scroll-driven ecosystem heats up (or fire is forced) butterflies die and  *
 *  rise as ghosts; pandas burn, collapse to skeletons and shamble on as      *
 *  zombies or ghosts until things cool down. "Lights off" turns the cursor   *
 *  into a torch. Everything is drawn procedurally on one canvas.             *
 * ------------------------------------------------------------------------- */

export type CritterSettings = {
  show: boolean
  pandas: number
  butterflies: number
  colours: number
  hue: number
  size: number
  dark: boolean
  radius: number
  lum: number
  fire: 'auto' | 'on' | 'off'
}

const KEY = 'cen-critters-v2'
const DEFAULTS: CritterSettings = {
  show: !reducedMotion,
  pandas: isMobile ? 0 : 1,
  butterflies: isMobile ? 1 : 2,
  colours: 5,
  hue: 0,
  size: isMobile ? 24 : 28,
  dark: false,
  radius: 170,
  lum: 0.7,
  fire: 'auto',
}
function loadSettings(): CritterSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}
function saveSettings(s: CritterSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* private mode: settings just won't persist */
  }
}

/* ------------------------------- world types ------------------------------- */

type Plat = { x1: number; x2: number; y: number; floor?: boolean }
type PS = 'walk' | 'sit' | 'dazed' | 'burn' | 'skel' | 'zombie' | 'ghost' | 'fade'
type Panda = {
  x: number; y: number; vx: number; vy: number; dir: number
  st: PS; t: number; ph: number; rot: number; vr: number
  ground: boolean; plat: Plat | null; topY: number
  char: number; a: number; thr: number; speed: number; cool: number; flee: number; seed: number
}
type FS = 'fly' | 'sit' | 'flee' | 'die' | 'dead' | 'ghost' | 'fade'
type Fly = {
  x: number; y: number; vx: number; vy: number; tx: number; ty: number; tplat: Plat | null
  st: FS; t: number; ph: number; pal: number; ang: number; char: number; a: number; thr: number
  plat: Plat | null; seed: number
}

// [inner, mid, edge] — monarch, blue morpho, swallowtail, cabbage white, emerald, rose, purple emperor, red admiral
const PALETTES = [
  ['#ffd27a', '#f26b1d', '#1b1310'],
  ['#c9f3ff', '#1f7bff', '#0b1a3a'],
  ['#fffbd0', '#f5d020', '#1d1d1d'],
  ['#ffffff', '#ecebe0', '#6b6b63'],
  ['#d4ffe2', '#1fbf6a', '#0b2e1a'],
  ['#ffe0ef', '#ff5fa2', '#3a0b22'],
  ['#efdcff', '#8a3ffc', '#1d0b33'],
  ['#ffb59c', '#d62b1f', '#120808'],
]

const G = 1500
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const undead = (s: PS) => s === 'burn' || s === 'skel' || s === 'zombie' || s === 'ghost' || s === 'fade'

/* --------------------------- platforms from text --------------------------- */

const SEL = 'main h1, main h2, main h3, main p, main li, main .chip, main .btn, main .hud, main .section-title'

function collectPlatforms(w: number, h: number): Plat[] {
  const out: Plat[] = []
  const range = document.createRange()
  const els = document.querySelectorAll<HTMLElement>(SEL)
  for (const el of els) {
    if (out.length > 240) break
    const r = el.getBoundingClientRect()
    if (r.bottom < 30 || r.top > h || r.width < 16) continue
    const rev = el.closest<HTMLElement>('.reveal')
    if (rev && Number(getComputedStyle(rev).opacity) < 0.6) continue
    const fs = parseFloat(getComputedStyle(el).fontSize) || 16
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let n: Node | null
    while ((n = walker.nextNode())) {
      if (!n.textContent || !n.textContent.trim()) continue
      if (n.parentElement && n.parentElement !== el && n.parentElement.matches(SEL)) continue // counted by that element
      range.selectNodeContents(n)
      for (const lr of range.getClientRects()) {
        if (lr.width < 18 || lr.top < 50 || lr.top > h - 12 || lr.right < 0 || lr.left > w) continue
        const lineFs = Math.min(fs, lr.height)
        out.push({ x1: lr.left, x2: lr.right, y: lr.top + (lr.height - lineFs) / 2 + lineFs * 0.2 })
      }
    }
  }
  out.push({ x1: 0, x2: w, y: h - 2, floor: true })
  return out
}

/* --------------------------------- drawing --------------------------------- */

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const r = ((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t
  const g = ((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t
  const bl = (pa & 255) + ((pb & 255) - (pa & 255)) * t
  return `rgb(${r | 0},${g | 0},${bl | 0})`
}

function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
}

function drawPanda(c: CanvasRenderingContext2D, p: Panda, u: number, time: number) {
  c.save()
  c.translate(p.x, p.y)
  if (p.st === 'ghost' || (p.st === 'fade' && p.vy !== 0 && !p.ground)) {
    drawGhostPanda(c, p, u, time)
    c.restore()
    return
  }
  if (p.st === 'dazed') {
    c.translate(0, -6 * u)
    c.rotate(p.dir * Math.PI * 0.5)
    c.translate(0, 6 * u)
  } else if (p.rot) {
    c.translate(0, -11 * u)
    c.rotate(p.rot)
    c.translate(0, 11 * u)
  }
  c.scale(p.dir * u, u)

  if (p.st === 'skel') {
    drawSkeleton(c, p, time)
    c.restore()
    return
  }

  const zombie = p.st === 'zombie' || (p.st === 'fade' && p.char >= 1)
  const white = zombie ? '#9fb39a' : mix('#f5f4ef', '#2a1c14', p.char)
  const shade = zombie ? '#6f8669' : mix('#cfcdc4', '#1a110c', p.char)
  const black = zombie ? '#26332a' : '#141414'
  const sit = p.st === 'sit'
  const moving = p.ground && (p.st === 'walk' || p.st === 'burn' || p.st === 'zombie')
  const sw = moving ? Math.sin(p.ph) * 0.55 : 0
  const air = !p.ground

  const leg = (x: number, ang: number, far: boolean, len = 7.5) => {
    c.save()
    c.translate(x, -7)
    c.rotate(ang)
    c.fillStyle = far ? '#050505' : black
    c.beginPath()
    c.roundRect(-1.9, 0, 3.8, len, 1.8)
    c.fill()
    c.restore()
  }

  if (sit) {
    // sitting upright, legs forward
    leg(-2, -1.2, true, 7)
    const g = c.createRadialGradient(-2, -14, 1, -1, -10, 10)
    g.addColorStop(0, white); g.addColorStop(1, shade)
    c.fillStyle = g; ellipse(c, -1, -9.5, 7.2, 8.6); c.fill()
    c.fillStyle = black; ellipse(c, 2.5, -11, 3.6, 6.2, 0.3); c.fill()
    leg(3, -1.35, false, 7)
    c.fillStyle = black; ellipse(c, 4.5, -7.5, 2, 3.5, -0.6); c.fill() // arm
    drawHead(c, 2.5, -20, white, shade, black, zombie, p, time)
    c.restore()
    return
  }

  // far legs
  leg(-6.5, air ? 0.6 : sw, true)
  leg(5.5, air ? -0.6 : -sw, true)
  // tail
  c.fillStyle = white; ellipse(c, -10.4, -12.5, 2, 1.8); c.fill()
  // body
  const g = c.createRadialGradient(-3, -16, 1, 0, -11, 12)
  g.addColorStop(0, white); g.addColorStop(1, shade)
  c.fillStyle = g; ellipse(c, -0.5, -11.2, 10.2, 7.4); c.fill()
  // shoulder band
  c.fillStyle = black; ellipse(c, 4.4, -11.8, 4.2, 7.3, 0.12); c.fill()
  if (zombie) {
    c.strokeStyle = '#d9e4c8'; c.lineWidth = 0.7
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-6 + i * 2.6, -15); c.quadraticCurveTo(-5 + i * 2.6, -11, -6 + i * 2.6, -7.5); c.stroke() }
  }
  // near legs (zombie arms reach forward)
  leg(-3.5, air ? -0.5 : -sw, false)
  if (zombie) leg(6.5, -1.45 + Math.sin(time * 3 + p.seed) * 0.12, false, 8.5)
  else leg(7.5, air ? 0.5 : sw, false)

  drawHead(c, 9, -18.5, white, shade, black, zombie, p, time)

  if (p.st === 'burn') drawFlames(c, time, p.seed)
  c.restore()
}

function drawHead(c: CanvasRenderingContext2D, hx: number, hy: number, white: string, shade: string, black: string, zombie: boolean, p: Panda, time: number) {
  c.fillStyle = black
  ellipse(c, hx - 3.3, hy - 5.2, 2.5, 2.5); c.fill()
  ellipse(c, hx + 2.6, hy - 5.4, 2.5, 2.5); c.fill()
  const g = c.createRadialGradient(hx - 1.5, hy - 2.5, 0.5, hx, hy, 7)
  g.addColorStop(0, white); g.addColorStop(1, shade)
  c.fillStyle = g; ellipse(c, hx, hy, 6.6, 6.1); c.fill()
  // eye patches
  c.fillStyle = black
  ellipse(c, hx + 2.3, hy - 0.6, 1.9, 2.7, -0.55); c.fill()
  ellipse(c, hx - 2.2, hy - 0.6, 1.5, 2.4, 0.5); c.fill()
  // eyes
  if (zombie) {
    c.fillStyle = '#ff3b2f'
    c.shadowColor = '#ff3b2f'; c.shadowBlur = 6
    ellipse(c, hx + 2.5, hy - 0.9, 0.75, 0.75); c.fill()
    c.shadowBlur = 0
    c.strokeStyle = '#e6eadf'; c.lineWidth = 0.5
    c.beginPath(); c.moveTo(hx - 2.9, hy - 1.6); c.lineTo(hx - 1.5, hy - 0.2); c.moveTo(hx - 1.5, hy - 1.6); c.lineTo(hx - 2.9, hy - 0.2); c.stroke()
  } else {
    const blink = Math.sin(time * 1.3 + p.seed * 7) > 0.985
    c.fillStyle = '#fff'
    if (blink) { c.fillRect(hx + 1.7, hy - 0.9, 1.6, 0.35) } else { ellipse(c, hx + 2.6, hy - 1, 0.75, 0.75); c.fill(); ellipse(c, hx - 1.9, hy - 1, 0.6, 0.6); c.fill() }
    if (p.st === 'dazed') {
      // spinning stars
      for (let i = 0; i < 3; i++) {
        const a = time * 5 + (i * Math.PI * 2) / 3
        c.fillStyle = '#ffe36b'
        c.font = '4px sans-serif'
        c.fillText('✦', hx - 2 + Math.cos(a) * 5, hy - 9 + Math.sin(a) * 1.8)
      }
    }
  }
  // muzzle + nose
  c.fillStyle = zombie ? '#b9c8b2' : white
  ellipse(c, hx + 4.4, hy + 1.7, 2.6, 2); c.fill()
  c.fillStyle = '#0a0a0a'
  ellipse(c, hx + 6.1, hy + 0.9, 1.05, 0.8); c.fill()
  c.strokeStyle = '#0a0a0a'; c.lineWidth = 0.35
  c.beginPath(); c.moveTo(hx + 6, hy + 1.6); c.quadraticCurveTo(hx + 5.4, hy + 3, hx + 4.2, hy + 2.7); c.stroke()
}

function drawFlames(c: CanvasRenderingContext2D, time: number, seed: number) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 7; i++) {
    const fx = -10 + i * 3.6 + Math.sin(time * 9 + i) * 0.8
    const fy = -12 - (i % 2) * 3
    const hgt = 8 + 5 * Math.sin(time * 17 + i * 1.9 + seed)
    const g = c.createLinearGradient(fx, fy + 4, fx, fy - hgt)
    g.addColorStop(0, 'rgba(255,90,20,0.95)')
    g.addColorStop(0.5, 'rgba(255,180,40,0.8)')
    g.addColorStop(1, 'rgba(255,240,160,0)')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(fx - 2.4, fy + 4)
    c.quadraticCurveTo(fx - 2.8, fy - hgt * 0.4, fx + Math.sin(time * 11 + i) * 1.5, fy - hgt)
    c.quadraticCurveTo(fx + 2.8, fy - hgt * 0.4, fx + 2.4, fy + 4)
    c.fill()
  }
  c.restore()
}

function drawSkeleton(c: CanvasRenderingContext2D, p: Panda, time: number) {
  const bone = '#ece6d6'
  const jitter = Math.sin(time * 40 + p.seed) * (p.t > 1 ? 0.35 : 0)
  c.translate(jitter, 0)
  c.strokeStyle = bone; c.lineCap = 'round'
  c.lineWidth = 1.4
  // legs
  for (const [x0, x1] of [[-6.5, -7], [-3.5, -3], [4.5, 4.5], [7, 7.5]] as const) {
    c.beginPath(); c.moveTo(x0, -10); c.lineTo((x0 + x1) / 2 + 0.6, -5); c.lineTo(x1, 0); c.stroke()
  }
  // spine
  c.lineWidth = 1.2
  c.beginPath(); c.moveTo(-10, -12); c.quadraticCurveTo(-1, -15.5, 6, -15); c.stroke()
  // ribs
  c.lineWidth = 0.8
  for (let i = 0; i < 4; i++) {
    const x = -3.5 + i * 2.4
    c.beginPath(); c.moveTo(x, -14.6); c.quadraticCurveTo(x + 1.8, -10.5, x + 0.3, -7.8); c.stroke()
  }
  // pelvis + tail
  ellipse(c, -7.2, -11.4, 2.4, 1.7); c.stroke()
  c.fillStyle = bone
  for (let i = 0; i < 3; i++) { ellipse(c, -10.6 - i * 1.3, -11.5 + i * 0.6, 0.55, 0.55); c.fill() }
  // skull
  ellipse(c, 9, -18.5, 5.6, 5.1); c.fill()
  c.beginPath(); c.roundRect(9.5, -16, 4.8, 3.3, 1.2); c.fill()
  c.fillStyle = '#0d0d0d'
  ellipse(c, 10.8, -19.3, 1.5, 1.7); c.fill()
  ellipse(c, 7.2, -19.3, 1.2, 1.5); c.fill()
  c.beginPath(); c.moveTo(13.4, -17.4); c.lineTo(14.4, -16.2); c.lineTo(12.6, -16.2); c.fill()
  c.strokeStyle = '#0d0d0d'; c.lineWidth = 0.35
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(10.3 + i * 1.1, -14.4); c.lineTo(10.3 + i * 1.1, -13); c.stroke() }
}

function drawGhostPanda(c: CanvasRenderingContext2D, p: Panda, u: number, time: number) {
  c.scale(p.dir * u, u)
  c.shadowColor = '#bfe8ff'
  c.shadowBlur = 12
  const body = 'rgba(226,242,255,0.62)'
  c.fillStyle = body
  ellipse(c, 5.7, -23.6, 2.3, 2.3); c.fill()
  ellipse(c, 11.6, -23.6, 2.3, 2.3); c.fill()
  ellipse(c, 8.8, -18.4, 6.4, 6); c.fill()
  // body with wavy hem
  c.beginPath()
  c.moveTo(-9, -12)
  c.quadraticCurveTo(0, -20, 8, -14)
  c.lineTo(8, -4)
  const wave = Math.sin(time * 6 + p.seed)
  for (let k = 0; k < 5; k++) {
    const x0 = 8 - k * 3.6
    c.quadraticCurveTo(x0 - 1.8, -4 + (k % 2 ? 2.6 : -1.2) * (0.6 + 0.4 * wave), x0 - 3.6, -4)
  }
  c.closePath()
  c.fill()
  c.shadowBlur = 0
  c.fillStyle = 'rgba(20,30,45,0.75)'
  ellipse(c, 11, -19, 1.8, 2.5, -0.5); c.fill()
  ellipse(c, 6.8, -19, 1.4, 2.2, 0.5); c.fill()
  ellipse(c, 10.4, -14.8, 1, 1.4); c.fill()
}

function drawButterfly(c: CanvasRenderingContext2D, b: Fly, u: number, glow: number) {
  const pal = PALETTES[b.pal % PALETTES.length]
  const ghost = b.st === 'ghost' || (b.st === 'fade' && b.char >= 1)
  const s = u * 0.95
  c.save()
  c.translate(b.x, b.y)
  c.rotate(b.ang)
  c.scale(s, s)
  if (b.st === 'sit') c.translate(0, -4.5)
  let f: number
  if (b.st === 'sit') f = 0.45 + 0.55 * Math.abs(Math.cos(b.ph * 0.5))
  else if (b.st === 'dead') f = 0.95
  else if (b.st === 'die') f = 0.5 + 0.2 * Math.sin(b.ph)
  else f = 0.18 + 0.82 * Math.abs(Math.cos(b.ph))

  if (glow > 0 && !ghost) { c.shadowColor = pal[1]; c.shadowBlur = glow }
  if (ghost) { c.shadowColor = '#cfeaff'; c.shadowBlur = 10 }

  for (const side of [1, -1]) {
    c.save()
    c.scale(side * f, 1)
    // hindwing
    c.beginPath()
    c.moveTo(0.6, 0)
    c.bezierCurveTo(4, 0.2, 8.6, 1.6, 8.4, 5.2)
    c.bezierCurveTo(8.2, 8.4, 5.4, 10, 3.4, 9.4)
    c.bezierCurveTo(1.6, 8.6, 0.8, 4, 0.6, 1.8)
    c.closePath()
    paintWing(c, pal, ghost, b.char, 9)
    // forewing
    c.beginPath()
    c.moveTo(0.6, -2.2)
    c.bezierCurveTo(3, -8, 9, -11.5, 11.2, -9.5)
    c.bezierCurveTo(12.4, -8, 11, -4, 9, -2.2)
    c.bezierCurveTo(6, -0.6, 2.5, -0.3, 0.6, -0.5)
    c.closePath()
    paintWing(c, pal, ghost, b.char, 12)
    if (!ghost) {
      c.shadowBlur = 0
      c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = 0.35
      c.beginPath(); c.moveTo(0.8, -1); c.lineTo(10, -8.6); c.moveTo(0.8, -1); c.lineTo(8.4, -3.6); c.moveTo(0.8, 0.6); c.lineTo(7, 7); c.stroke()
      if (b.char < 0.5 && pal[2] !== '#6b6b63') {
        c.fillStyle = 'rgba(255,255,255,0.9)'
        for (const [x, y] of [[9.9, -8.8], [10.7, -7.2], [9.7, -4.4], [6.9, 8], [4.6, 8.9]]) { ellipse(c, x, y, 0.42, 0.42); c.fill() }
      }
    }
    c.restore()
  }
  // body, head, antennae
  c.shadowBlur = 0
  c.fillStyle = ghost ? 'rgba(220,235,255,0.7)' : '#1a1410'
  ellipse(c, 0, 0.6, 1.05, 4.8); c.fill()
  ellipse(c, 0, -4.6, 1.15, 1.15); c.fill()
  c.strokeStyle = c.fillStyle; c.lineWidth = 0.4
  for (const side of [1, -1]) {
    c.beginPath(); c.moveTo(side * 0.4, -5.4); c.quadraticCurveTo(side * 1.3, -8.6, side * 3, -10.2); c.stroke()
    ellipse(c, side * 3, -10.2, 0.55, 0.55); c.fill()
  }
  c.restore()
}

function paintWing(c: CanvasRenderingContext2D, pal: string[], ghost: boolean, char: number, r: number) {
  if (ghost) {
    c.fillStyle = 'rgba(220,240,255,0.42)'
    c.fill()
    return
  }
  const g = c.createRadialGradient(1, -1, 0.4, 1, -1, r)
  g.addColorStop(0, pal[0])
  g.addColorStop(0.55, pal[1])
  g.addColorStop(0.86, pal[1])
  g.addColorStop(1, pal[2])
  c.fillStyle = g
  c.fill()
  c.strokeStyle = pal[2]; c.lineWidth = 0.8
  c.stroke()
  if (char > 0) {
    c.fillStyle = `rgba(42,26,16,${Math.min(0.9, char)})`
    c.fill()
  }
}

/* ---------------------------------- world ---------------------------------- */

function newPanda(w: number, fromTop = true): Panda {
  return {
    x: rnd(40, w - 40), y: fromTop ? rnd(-80, -20) : 0, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1,
    st: 'walk', t: 0, ph: rnd(0, 6), rot: 0, vr: 0, ground: false, plat: null, topY: -100,
    char: 0, a: 1, thr: rnd(0.42, 0.68), speed: rnd(32, 52), cool: rnd(0, 2), flee: 0, seed: Math.random() * 100,
  }
}
function newFly(w: number, h: number, colours: number): Fly {
  const left = Math.random() < 0.5
  return {
    x: left ? -20 : w + 20, y: rnd(h * 0.15, h * 0.75), vx: 0, vy: 0, tx: rnd(w * 0.2, w * 0.8), ty: rnd(h * 0.2, h * 0.7), tplat: null,
    st: 'fly', t: 0, ph: rnd(0, 6), pal: Math.floor(Math.random() * Math.max(1, Math.min(PALETTES.length, colours))),
    ang: 0, char: 0, a: 1, thr: rnd(0.3, 0.55), plat: null, seed: Math.random() * 100,
  }
}

export function Critters() {
  const [s, setS] = useState<CritterSettings>(loadSettings)
  const [panel, setPanel] = useState(false)
  const sRef = useRef(s)
  const canvas = useRef<HTMLCanvasElement>(null)
  const shade = useRef<HTMLDivElement>(null)

  const update = (patch: Partial<CritterSettings>) =>
    setS((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      return next
    })

  useEffect(() => {
    sRef.current = s
  }, [s])

  useEffect(() => {
    const cv = canvas.current!
    const c = cv.getContext('2d')!
    let w = 0, h = 0, dpr = 1
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = window.innerWidth; h = window.innerHeight
      cv.width = w * dpr; cv.height = h * dpr
      cv.style.width = w + 'px'; cv.style.height = h + 'px'
    }
    resize()
    window.addEventListener('resize', resize)

    let plats: Plat[] = collectPlatforms(w, h)
    const pandas: Panda[] = []
    const flies: Fly[] = []
    const mouse = { x: w / 2, y: h / 2, seen: false }
    let lastScroll = window.scrollY
    let refreshT = 0
    let heat = 0, fireLv = 0, coolFor = 0
    let time = 0, last = performance.now(), raf = 0

    const floor = () => plats[plats.length - 1]
    const visiblePlats = () => plats.filter((p) => !p.floor && p.y > 60 && p.y < h - 30)

    /* ---- panda behaviour ---- */
    const landingOn = (x: number, y0: number, y1: number) => {
      let best: Plat | null = null
      for (const p of plats) if (p.y >= y0 - 0.5 && p.y <= y1 && x >= p.x1 && x <= p.x2 && (!best || p.y < best.y)) best = p
      return best
    }
    const jumpTo = (p: Panda, tx: number, ty: number) => {
      const dx = tx - p.x, dy = ty - p.y
      const T = clamp(0.42 + Math.abs(dx) / 700 + Math.max(0, -dy) / 900, 0.42, 0.95)
      p.vx = dx / T
      p.vy = (dy - 0.5 * G * T * T) / T
      p.ground = false; p.plat = null; p.topY = p.y; p.vr = 0
      if (Math.abs(p.vx) > 1) p.dir = Math.sign(p.vx)
    }
    const jumpToPlatform = (p: Panda, u: number) => {
      const cands: [Plat, number][] = []
      for (const pl of plats) {
        if (pl === p.plat || pl.floor) continue
        const tx = clamp(p.x + p.dir * 70, pl.x1 + 6 * u, pl.x2 - 6 * u)
        const dx = tx - p.x, dy = pl.y - p.y
        if (pl.x2 - pl.x1 < 14 * u || Math.abs(dx) > 260 || dy < -190 || dy > 380) continue
        if (Math.sign(dx) !== p.dir && Math.abs(dx) > 30) continue
        cands.push([pl, tx])
      }
      if (!cands.length) return false
      const [pl, tx] = cands[Math.floor(Math.random() * cands.length)]
      jumpTo(p, tx, pl.y)
      return true
    }
    const walkOff = (p: Panda) => {
      p.ground = false; p.plat = null; p.topY = p.y
      p.vy = -40; p.vx = p.dir * Math.max(40, Math.abs(p.vx))
      p.vr = p.st === 'walk' ? p.dir * rnd(4, 7) : 0
    }
    const nearestFly = (p: Panda, r: number) => {
      let best: Fly | null = null, bd = r
      for (const b of flies) {
        if (b.st !== 'fly' && b.st !== 'sit') continue
        const d = Math.hypot(b.x - p.x, b.y - (p.y - 14))
        if (d < bd) { bd = d; best = b }
      }
      return best
    }
    const scareFly = (b: Fly, fx: number, fy: number) => {
      if (b.st !== 'fly' && b.st !== 'sit') return
      const a = Math.atan2(b.y - fy, b.x - fx) + rnd(-0.5, 0.5)
      b.st = 'flee'; b.t = rnd(0.7, 1.1); b.plat = null
      b.vx = Math.cos(a) * 320; b.vy = Math.sin(a) * 320 - 120
    }

    const stepPanda = (p: Panda, dt: number, u: number) => {
      p.ph += dt * (p.ground ? Math.abs(p.vx) / (4.2 * u) + 0.2 : 0)
      if (!undead(p.st) && fireLv > p.thr) {
        p.st = 'burn'; p.t = rnd(2.4, 3.2); p.dir = Math.random() < 0.5 ? -1 : 1
      }
      if ((p.st === 'ghost' || p.st === 'fade') && !p.ground) {
        // ghosts float
        const targetY = h * (0.25 + 0.3 * Math.sin(time * 0.3 + p.seed))
        p.vy += (targetY - p.y) * 0.8 * dt
        p.vy *= 0.98
        p.vx = Math.sin(time * 0.6 + p.seed) * 40
        if (Math.abs(p.vx) > 2) p.dir = Math.sign(p.vx)
        p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(time * 2 + p.seed) * 0.3
        if (p.x < -30) p.x = w + 20
        if (p.x > w + 30) p.x = -20
        if (p.vy === 0) p.vy = 0.001
      } else if (!p.ground) {
        const py = p.y
        p.vy = Math.min(p.vy + G * dt, 1400)
        p.x += p.vx * dt; p.y += p.vy * dt
        p.topY = Math.min(p.topY, p.y)
        if (p.x < 8 * u || p.x > w - 8 * u) { p.x = clamp(p.x, 8 * u, w - 8 * u); p.vx *= -0.4; p.dir *= -1 }
        if (p.vr) p.rot += p.vr * dt
        // pawing at butterflies in mid-air
        for (const b of flies) if (Math.hypot(b.x - (p.x + p.dir * 9 * u), b.y - (p.y - 18 * u)) < 11 * u) scareFly(b, p.x, p.y - 14 * u)
        if (p.vy > 0) {
          const pl = landingOn(p.x, py, p.y)
          if (pl) {
            const fell = p.y - p.topY, tumbled = Math.abs(p.rot) > 1
            p.y = pl.y; p.ground = true; p.plat = pl; p.vy = 0; p.rot = 0; p.vr = 0
            if (p.st === 'walk' && (fell > 230 || tumbled)) { p.st = 'dazed'; p.t = rnd(1.1, 1.8); p.vx = 0 }
          }
        }
        if (p.y > h + 60) { Object.assign(p, newPanda(w), { st: p.st, char: p.char, thr: p.thr }) }
      } else {
        const pl = p.plat!
        const atEdge = () => p.x < pl.x1 + 3 * u || p.x > pl.x2 - 3 * u
        switch (p.st) {
          case 'walk': {
            p.flee -= dt; p.cool -= dt
            if (p.flee <= 0 && p.cool <= 0) {
              const b = nearestFly(p, 280)
              if (b) {
                const dx = b.x - p.x
                if (Math.abs(dx) > 4) p.dir = Math.sign(dx)
                if (Math.abs(dx) < 120 && b.y < p.y - 8 && b.y > p.y - 230) {
                  jumpTo(p, b.x + b.vx * 0.25, b.y + 12 * u)
                  p.cool = rnd(1.4, 2.6)
                  break
                }
              }
            }
            p.vx = p.dir * (p.flee > 0 ? 250 : p.speed)
            p.x += p.vx * dt
            if (atEdge()) {
              const r = Math.random()
              if (p.flee > 0 ? r < 0.7 : r < 0.5) { if (jumpToPlatform(p, u)) break }
              if (!pl.floor && r > 0.85) { walkOff(p); break }
              p.dir *= -1
              p.x = clamp(p.x, pl.x1 + 3 * u, pl.x2 - 3 * u)
            }
            if (p.flee <= 0 && Math.random() < dt * 0.12) { p.st = 'sit'; p.t = rnd(1.5, 4); p.vx = 0 }
            else if (Math.random() < dt * 0.1) jumpToPlatform(p, u)
            break
          }
          case 'sit':
          case 'dazed':
            p.t -= dt
            if (p.t <= 0) { p.st = 'walk'; if (Math.random() < 0.5) p.dir *= -1 }
            break
          case 'burn':
            p.char = Math.min(1, p.char + dt / 2.2)
            p.vx = p.dir * 190
            p.x += p.vx * dt
            if (atEdge()) { if (pl.floor || Math.random() < 0.5) { p.dir *= -1; p.x = clamp(p.x, pl.x1 + 3 * u, pl.x2 - 3 * u) } else walkOff(p) }
            else if (Math.random() < dt * 1.4) { p.ground = false; p.plat = null; p.vy = -320; p.topY = p.y }
            p.t -= dt
            if (p.t <= 0) { p.st = 'skel'; p.t = rnd(1.6, 2.2); p.vx = 0; p.char = 1 }
            break
          case 'skel':
            p.t -= dt
            if (p.t <= 0) { p.st = 'zombie'; p.t = rnd(6, 12); p.speed = rnd(16, 26) }
            break
          case 'zombie':
            p.vx = p.dir * p.speed * (0.45 + 0.55 * Math.abs(Math.sin(p.ph * 0.5)))
            p.x += p.vx * dt
            if (atEdge()) { if (pl.floor || Math.random() < 0.6) { p.dir *= -1; p.x = clamp(p.x, pl.x1 + 3 * u, pl.x2 - 3 * u) } else walkOff(p) }
            p.t -= dt
            if (p.t <= 0) {
              if (Math.random() < 0.5) { p.st = 'ghost'; p.ground = false; p.plat = null; p.vy = -60 }
              else p.t = rnd(6, 12)
            }
            break
          case 'ghost':
          case 'fade':
            break
        }
      }
      if (p.st === 'fade') {
        p.a -= dt
        if (p.a <= 0) Object.assign(p, newPanda(w))
      }
    }

    /* ---- butterfly behaviour ---- */
    const pickTarget = (b: Fly) => {
      const vp = visiblePlats()
      if (vp.length && Math.random() < 0.7) {
        const pl = vp[Math.floor(Math.random() * vp.length)]
        b.tplat = pl
        b.tx = rnd(pl.x1 + 4, pl.x2 - 4); b.ty = pl.y - 1
      } else {
        b.tplat = null
        b.tx = rnd(w * 0.08, w * 0.92); b.ty = rnd(h * 0.12, h * 0.8)
      }
      b.t = 0
    }
    const stepFly = (b: Fly, dt: number, u: number) => {
      if ((b.st === 'fly' || b.st === 'sit' || b.st === 'flee') && heat > b.thr) {
        b.st = 'die'; b.t = 0; b.plat = null; b.vy = 20
      }
      switch (b.st) {
        case 'fly': {
          b.ph += dt * 26
          b.t += dt
          if (b.tplat && !plats.includes(b.tplat)) pickTarget(b)
          if (b.tplat) b.ty = b.tplat.y - 1
          const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1
          const sp = d < 40 ? 40 + d : 95
          b.vx += ((dx / d) * sp - b.vx) * dt * 2.4 + Math.sin(time * 3 + b.seed) * 60 * dt
          b.vy += ((dy / d) * sp - b.vy) * dt * 2.4 + Math.cos(time * 4.3 + b.seed) * 70 * dt
          b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.ph * 0.5) * 0.25
          const target = Math.atan2(b.vy, b.vx) + Math.PI / 2
          b.ang += (Math.atan2(Math.sin(target - b.ang), Math.cos(target - b.ang))) * Math.min(1, dt * 5)
          if (d < 5) {
            if (b.tplat) { b.st = 'sit'; b.plat = b.tplat; b.t = rnd(2, 6); b.x = b.tx; b.y = b.tplat.y; b.vx = b.vy = 0 }
            else pickTarget(b)
          }
          if (b.t > 9) pickTarget(b)
          break
        }
        case 'sit': {
          b.ph += dt * 3
          b.ang *= 1 - Math.min(1, dt * 6)
          b.t -= dt
          if (b.plat && !plats.includes(b.plat)) { b.st = 'fly'; pickTarget(b); break }
          for (const p of pandas) {
            if (p.st === 'ghost') continue
            if (Math.hypot(p.x - b.x, p.y - 12 * u - b.y) < 34 * u && Math.random() < dt * 6) { scareFly(b, p.x, p.y - 12 * u); break }
          }
          if (b.t <= 0) { b.st = 'fly'; b.plat = null; b.vy = -60; pickTarget(b) }
          break
        }
        case 'flee':
          b.ph += dt * 44
          b.vx *= 1 - dt * 1.5; b.vy *= 1 - dt * 1.5
          b.x += b.vx * dt; b.y += b.vy * dt
          b.ang = Math.atan2(b.vy, b.vx) + Math.PI / 2
          b.t -= dt
          if (b.t <= 0) { b.st = 'fly'; pickTarget(b) }
          break
        case 'die':
          b.ph += dt * 6
          b.char = Math.min(1, b.char + dt / 1.1)
          b.vy = Math.min(b.vy + 200 * dt, 150)
          b.vx = Math.sin(time * 3 + b.seed) * 45
          b.x += b.vx * dt; b.y += b.vy * dt
          b.ang += dt * 4
          if (b.y >= h - 6) { b.y = h - 6; b.st = 'dead'; b.t = rnd(1.8, 3); b.ang = Math.PI * 0.5 }
          break
        case 'dead':
          b.t -= dt
          if (b.t <= 0) { b.st = 'ghost'; b.vy = -30; b.tx = rnd(w * 0.1, w * 0.9); b.ty = rnd(h * 0.1, h * 0.5) }
          break
        case 'ghost':
        case 'fade': {
          b.ph += dt * 8
          const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1
          b.vx += ((dx / d) * 35 - b.vx) * dt; b.vy += ((dy / d) * 35 - b.vy) * dt
          b.x += b.vx * dt; b.y += b.vy * dt
          b.ang *= 1 - Math.min(1, dt * 2)
          if (d < 8) { b.tx = rnd(w * 0.1, w * 0.9); b.ty = rnd(h * 0.08, h * 0.55) }
          if (b.st === 'fade') { b.a -= dt; if (b.a <= 0) Object.assign(b, newFly(w, h, sRef.current.colours)) }
          break
        }
      }
      if (b.st !== 'dead' && (b.x < -60 || b.x > w + 60 || b.y < -60 || b.y > h + 60)) { b.x = clamp(b.x, -20, w + 20); b.y = clamp(b.y, -20, h + 20); pickTarget(b) }
    }

    /* ---- input ---- */
    let suppressClick = false
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true
      const el = shade.current
      if (el) { el.style.setProperty('--lx', `${e.clientX}px`); el.style.setProperty('--ly', `${e.clientY}px`) }
    }
    const onDown = (e: PointerEvent) => {
      onMove(e)
      if (!sRef.current.show) return
      const u = sRef.current.size / 26
      let hit = false
      for (const p of pandas) {
        if (Math.hypot(p.x - e.clientX, p.y - 12 * u - e.clientY) < 15 * u) {
          hit = true
          p.dir = p.x > e.clientX ? 1 : -1
          if (p.st === 'sit' || p.st === 'dazed') p.st = 'walk'
          if (p.st === 'walk') p.flee = rnd(1.6, 2.6)
          if (p.ground && p.st !== 'skel') { p.ground = false; p.plat = null; p.vy = -420; p.vx = p.dir * 240; p.topY = p.y }
          else if (p.st === 'ghost') p.vy = -200
        }
      }
      for (const b of flies) {
        if (Math.hypot(b.x - e.clientX, b.y - e.clientY) < 14 * u) {
          hit = true
          if (b.st === 'ghost') { b.vy = -260; b.ty = -40 } else scareFly(b, e.clientX, e.clientY)
        }
      }
      if (hit) { e.preventDefault(); e.stopPropagation(); suppressClick = true; setTimeout(() => (suppressClick = false), 400) }
    }
    const onClick = (e: MouseEvent) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false } }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { capture: true })
    window.addEventListener('click', onClick, { capture: true })

    /* ---- loop ---- */
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const S = sRef.current
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (document.hidden) return
      time += dt
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, w, h)
      if (!S.show) { pandas.length = 0; flies.length = 0; return }

      // follow the page while it scrolls
      const sy = window.scrollY, dy = sy - lastScroll
      lastScroll = sy
      if (dy) {
        for (const pl of plats) if (!pl.floor) pl.y -= dy
        for (const p of pandas) if (p.ground && p.plat && !p.plat.floor) p.y -= dy
        for (const b of flies) if (b.st === 'sit' && b.plat) b.y -= dy
      }
      refreshT -= dt
      if (refreshT <= 0) {
        refreshT = 0.3
        const fresh = collectPlatforms(w, h)
        const rematch = (y: number, x: number, old: Plat | null) => {
          if (!old) return null
          if (old.floor) return fresh[fresh.length - 1]
          return fresh.find((q) => !q.floor && Math.abs(q.y - y) < 6 && x >= q.x1 - 2 && x <= q.x2 + 2) ?? null
        }
        for (const p of pandas) if (p.ground) {
          const m = rematch(p.y, p.x, p.plat)
          if (m) { p.plat = m; p.y = m.y } else if (p.st === 'skel') { p.plat = fresh[fresh.length - 1]; p.y = h - 2 } else walkOff(p)
        }
        for (const b of flies) {
          if (b.st === 'sit') { const m = rematch(b.y, b.x, b.plat); if (m) { b.plat = m; b.y = m.y } else { b.st = 'fly'; b.plat = null } }
          if (b.tplat) { const m = rematch(b.ty + 1, b.tx, b.tplat); b.tplat = m; if (!m) b.tplat = null }
        }
        plats = fresh
      }
      floor().y = h - 2

      // heat: the ecosystem's fire/heat curve, or forced
      const target = S.fire === 'on' ? 1 : S.fire === 'off' ? 0 : Math.max(env.fire, env.heat * 0.85)
      heat += (target - heat) * Math.min(1, dt * 2)
      const fTarget = S.fire === 'on' ? 1 : S.fire === 'off' ? 0 : Math.max(env.fire * 1.2, env.heat * 0.6)
      fireLv += (fTarget - fireLv) * Math.min(1, dt * 2)
      coolFor = heat < 0.15 ? coolFor + dt : 0

      // population
      while (pandas.length < S.pandas) pandas.push(newPanda(w))
      if (pandas.length > S.pandas) pandas.length = S.pandas
      while (flies.length < S.butterflies) { const b = newFly(w, h, S.colours); flies.push(b); pickTarget(b) }
      if (flies.length > S.butterflies) flies.length = S.butterflies
      for (const b of flies) if (b.pal >= S.colours) b.pal = b.pal % Math.max(1, S.colours)

      const u = S.size / 26
      // revive once it has cooled down
      if (coolFor > 2.5) {
        for (const p of pandas) if (p.st === 'skel' || p.st === 'zombie' || p.st === 'ghost') { p.st = 'fade'; p.a = 1; if (p.ground) p.vy = 0 }
        for (const b of flies) if (b.st === 'dead' || b.st === 'ghost') { b.st = 'fade'; b.a = 1 }
      }
      for (const p of pandas) stepPanda(p, dt, u)
      for (const b of flies) stepFly(b, dt, u)

      // draw
      const R = S.radius
      const vis = (x: number, y: number) => {
        if (!S.dark) return 1
        const d = Math.hypot(x - mouse.x, y - mouse.y)
        return d < R * 0.75 ? 1 : d < R ? 1 - ((d - R * 0.75) / (R * 0.25)) * 0.9 : 0.1
      }
      for (const p of pandas) {
        const ghost = p.st === 'ghost'
        c.globalAlpha = Math.max(0, p.a) * (ghost ? Math.max(vis(p.x, p.y - 12 * u), S.dark ? 0.7 : 0) : vis(p.x, p.y - 12 * u))
        drawPanda(c, p, u, time)
      }
      if (S.hue) c.filter = `hue-rotate(${S.hue}deg)`
      for (const b of flies) {
        const glowing = S.dark && b.st !== 'dead'
        c.globalAlpha = Math.max(0, b.a) * (glowing ? Math.max(vis(b.x, b.y), 0.25 + 0.75 * S.lum) : vis(b.x, b.y))
        drawButterfly(c, b, u, glowing ? 6 + 18 * S.lum : 0)
      }
      c.filter = 'none'
      c.globalAlpha = 1
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown, { capture: true })
      window.removeEventListener('click', onClick, { capture: true })
    }
  }, [])

  return (
    <>
      {s.dark && (
        <div
          ref={shade}
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[50]"
          style={{
            ['--lr' as string]: `${s.radius}px`,
            background: `radial-gradient(circle var(--lr) at var(--lx, 50vw) var(--ly, 50vh), rgba(255,236,190,${0.22 * s.lum}) 0%, rgba(255,230,180,${0.08 * s.lum}) 45%, rgba(2,4,6,${0.6 - 0.25 * s.lum}) 78%, rgba(2,4,6,0.95) 100%)`,
          }}
        />
      )}
      <canvas ref={canvas} aria-hidden className={`pointer-events-none fixed inset-0 ${s.dark ? 'z-[51]' : 'z-[35]'}`} />
      <CritterPanel s={s} update={update} open={panel} setOpen={setPanel} />
    </>
  )
}

/* ------------------------------- settings UI ------------------------------- */

function Slider({ label, value, min, max, step = 1, fmt, onChange }: { label: string; value: number; min: number; max: number; step?: number; fmt?: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between font-mono text-[10.5px] uppercase tracking-wider text-white/55">
        <span>{label}</span>
        <span className="text-white/85">{fmt ? fmt(value) : value}</span>
      </span>
      <input type="range" className="wx-range mt-1 w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function CritterPanel({ s, update, open, setOpen }: { s: CritterSettings; update: (p: Partial<CritterSettings>) => void; open: boolean; setOpen: (v: boolean) => void }) {
  return (
    <div className="fixed bottom-4 left-4 z-[56] flex flex-col items-start gap-2 max-lg:bottom-14">
      {open && (
        <div className="glass w-[272px] max-w-[calc(100vw-32px)] animate-[popin_.18s_ease-out] space-y-3 rounded-2xl p-4" role="dialog" aria-label="Pandas, butterflies and light settings">
          <div className="flex items-center justify-between">
            <span className="hud">Critters & light</span>
            <label className="flex items-center gap-2 text-[12px] text-white/75">
              <input type="checkbox" checked={s.show} onChange={(e) => update({ show: e.target.checked })} /> Show
            </label>
          </div>
          <Slider label="Pandas" value={s.pandas} min={0} max={14} onChange={(v) => update({ pandas: v })} />
          <Slider label="Butterflies" value={s.butterflies} min={0} max={40} onChange={(v) => update({ butterflies: v })} />
          <Slider label="Butterfly colours" value={s.colours} min={1} max={PALETTES.length} onChange={(v) => update({ colours: v })} />
          <div className="flex gap-1">
            {PALETTES.slice(0, s.colours).map((p) => (
              <span key={p[1]} className="h-3 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${p[0]}, ${p[1]}, ${p[2]})`, filter: s.hue ? `hue-rotate(${s.hue}deg)` : undefined }} />
            ))}
          </div>
          <Slider label="Colour shift" value={s.hue} min={0} max={359} fmt={(v) => `${v}°`} onChange={(v) => update({ hue: v })} />
          <Slider label="Size" value={s.size} min={16} max={52} fmt={(v) => `${v}px`} onChange={(v) => update({ size: v })} />
          <div className="border-t border-white/10 pt-3">
            <Slider label="Light radius" value={s.radius} min={60} max={460} step={10} fmt={(v) => `${v}px`} onChange={(v) => update({ radius: v })} />
          </div>
          <Slider label="Luminescence" value={s.lum} min={0} max={1} step={0.05} fmt={(v) => `${Math.round(v * 100)}%`} onChange={(v) => update({ lum: v })} />
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-white/55">Fire & heat</div>
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {(['auto', 'on', 'off'] as const).map((f) => (
                <button key={f} onClick={() => update({ fire: f })}
                  className={`rounded-full border px-2 py-1 text-[11.5px] ${s.fire === f ? 'border-[color:var(--accent)] text-white' : 'border-white/15 text-white/60'}`}>
                  {f === 'auto' ? 'Follow page' : f === 'on' ? '🔥 Fire' : 'Never'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => update({ dark: !s.dark })}
          aria-pressed={s.dark}
          title={s.dark ? 'Lights on' : 'Lights off — your cursor becomes a torch'}
          className={`grid h-11 w-11 place-items-center rounded-full border text-lg backdrop-blur-md transition ${s.dark ? 'border-[#ffe7a8]/70 bg-[#ffe7a8]/15 shadow-[0_0_24px_-4px_#ffe7a8]' : 'border-white/15 bg-black/40 hover:border-[color:var(--accent)]'}`}
        >
          {s.dark ? '🔦' : '💡'}
        </button>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          title="Pandas, butterflies & light settings"
          className={`grid h-11 w-11 place-items-center rounded-full border bg-black/40 text-lg backdrop-blur-md transition ${open ? 'border-[color:var(--accent)]' : 'border-white/15 hover:border-[color:var(--accent)]'}`}
        >
          🐼
        </button>
      </div>
    </div>
  )
}
