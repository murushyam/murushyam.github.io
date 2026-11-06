import * as THREE from 'three'
import { lite } from './lite'

/* ------------------------------------------------------------------------- *
 *  Global, allocation-free runtime state shared by the DOM layer and WebGL.  *
 *  React never re-renders from this — the render loop reads it every frame.  *
 * ------------------------------------------------------------------------- */

const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches

export const isMobile = mq('(pointer: coarse)') || (typeof window !== 'undefined' && window.innerWidth < 820)
export const reducedMotion = mq('(prefers-reduced-motion: reduce)') || lite

export const state = {
  /** raw scroll progress 0..1 (from ScrollTrigger) */
  progress: 0,
  /** damped progress used by the scene */
  smooth: 0,
  /** scroll velocity, px/s */
  velocity: 0,
  /** pointer in NDC */
  mouse: new THREE.Vector2(0, 0),
  /** pointer velocity in NDC/s (damped) */
  mouseVel: new THREE.Vector2(0, 0),
  mouseActive: false,
  /** pointer projected on the terrain */
  mouseGround: new THREE.Vector3(0, -999, 0),
  /** 1 = desktop, 0.2 = mobile (80 % particle reduction) */
  quality: isMobile ? 0.2 : 1,
  fps: 60,
  flash: 0,
}

export const PHASES = [
  {
    id: '01',
    name: 'Pristine Canopy',
    full: 'Pristine Canopy & Biome Equilibrium',
    site: 'SIMILIPAL BR · 21.94°N 86.35°E',
    blurb: 'Closed canopy, dappled light, balanced surface energy partitioning.',
  },
  {
    id: '02',
    name: 'Atmospheric Stress',
    full: 'Extreme Atmospheric Stress & Desiccation',
    site: 'BANDHAVGARH · 23.69°N 81.03°E',
    blurb: 'VPD spikes, soil moisture collapses, Bowen ratio climbs.',
  },
  {
    id: '03',
    name: 'Ignition',
    full: 'Ignition, Wildfire Front & Pyro-convection',
    site: 'UTTARAKHAND · 30.07°N 79.02°E',
    blurb: 'Crown fire, ember lofting, pyro-convective plume dynamics.',
  },
  {
    id: '04',
    name: 'Convective Rain',
    full: 'Pyrogenic Depletion, Convective Rain & Fallout',
    site: 'NE INDIA · 25.57°N 91.88°E',
    blurb: 'Carbon pool depletion, ash fallout, pre-monsoon convection.',
  },
  {
    id: '05',
    name: 'Rebirth',
    full: 'Resilience, Post-Fire Succession & Rebirth',
    site: 'SIMILIPAL BR · RECOVERY PLOT 07',
    blurb: 'From flames to recovery — SAVI / VCI rebound, succession begins.',
  },
] as const

/* ------------------------------ phase engine ------------------------------ */

const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

const C = (hex: string) => new THREE.Color(hex)
// One keyframe per phase centre (t = 0.5, 1.5, 2.5, 3.5, 4.5)
const KEYS = {
  skyTop: [C('#3d7fbf'), C('#b8a173'), C('#2b0d06'), C('#0b1015'), C('#4f97c2')],
  horizon: [C('#d7ecdc'), C('#fff0c4'), C('#ff6a1f'), C('#2c3742'), C('#d8f1e8')],
  sun: [C('#fff0cf'), C('#fffbe9'), C('#ff9a4a'), C('#a9bed4'), C('#f1fbff')],
  fog: [C('#9fc7b2'), C('#e2cd98'), C('#4a1f10'), C('#1f2830'), C('#b4dccd')],
  ambient: [C('#3e5b4b'), C('#7a6845'), C('#4d1f0e'), C('#1f2830'), C('#486a5f')],
  sunI: [1.15, 1.9, 0.9, 0.32, 1.1],
  fogD: [0.0105, 0.0125, 0.02, 0.018, 0.0095],
  rays: [1.0, 0.55, 0.15, 0.0, 0.75],
  sunDir: [
    new THREE.Vector3(-0.45, 0.2, -1).normalize(),
    new THREE.Vector3(0.12, 0.9, -0.5).normalize(),
    new THREE.Vector3(0.55, 0.1, -1).normalize(),
    new THREE.Vector3(0.2, 0.55, -1).normalize(),
    new THREE.Vector3(-0.3, 0.32, -1).normalize(),
  ],
  camPos: [
    new THREE.Vector3(0, 5.5, 24),
    new THREE.Vector3(7, 9.5, 15),
    new THREE.Vector3(-5, 7.5, 9),
    new THREE.Vector3(2, 4.8, 4),
    new THREE.Vector3(0, 3.0, 2),
  ],
  camLook: [
    new THREE.Vector3(0, 6.5, -20),
    new THREE.Vector3(-2, 4, -30),
    new THREE.Vector3(3, 7, -30),
    new THREE.Vector3(0, 6, -25),
    new THREE.Vector3(0, 2.4, -18),
  ],
}

function seg(t: number) {
  const u = Math.min(4, Math.max(0, t - 0.5))
  const i = Math.min(3, Math.floor(u))
  const f = u - i
  return [i, f * f * (3 - 2 * f)] as const
}

export const env = {
  t: 0,
  phase: 0,
  dry: 0,
  heat: 0,
  fire: 0,
  burn: 0,
  smoke: 0,
  smolder: 0,
  ash: 0,
  storm: 0,
  rain: 0,
  wet: 0,
  regrow: 0,
  pollen: 1,
  birds: 1,
  flee: 0,
  butterflies: 1,
  rays: 1,
  sunI: 1,
  fogD: 0.01,
  skyTop: new THREE.Color(),
  horizon: new THREE.Color(),
  sun: new THREE.Color(),
  fog: new THREE.Color(),
  ambient: new THREE.Color(),
  sunDir: new THREE.Vector3(),
  camPos: new THREE.Vector3(),
  camLook: new THREE.Vector3(),
}

/** Evaluate every ecological driver for a given scroll progress p ∈ [0,1]. */
export function computeEnv(p: number) {
  const t = clamp01(p) * 5
  env.t = t
  env.phase = Math.min(4, Math.floor(t))
  env.dry = ss(0.55, 1.6, t)
  env.fire = ss(1.85, 2.35, t) * (1 - ss(3.0, 3.7, t))
  env.heat = ss(0.7, 1.5, t) * (1 - ss(2.9, 3.4, t)) + env.fire * 0.5
  env.burn = ss(1.9, 2.95, t)
  env.smoke = ss(1.95, 2.5, t) * (1 - ss(3.05, 3.6, t))
  env.smolder = ss(2.7, 3.1, t) * (1 - ss(3.9, 4.35, t))
  env.ash = ss(2.7, 3.2, t) * (1 - ss(4.0, 4.45, t))
  env.storm = ss(2.9, 3.35, t) * (1 - ss(3.95, 4.45, t))
  env.rain = ss(3.1, 3.45, t) * (1 - ss(3.9, 4.3, t))
  env.wet = ss(3.15, 3.7, t) * (1 - 0.65 * ss(4.4, 5.0, t))
  env.regrow = ss(3.95, 4.8, t)
  env.pollen = 1 - ss(0.8, 1.4, t) + ss(4.25, 4.8, t)
  env.birds = 1 - ss(2.6, 3.15, t) + ss(4.15, 4.7, t)
  env.flee = ss(1.9, 2.3, t) * (1 - ss(2.95, 3.2, t))
  env.butterflies = 1 - ss(0.9, 1.45, t) + ss(4.35, 4.9, t)

  const [i, f] = seg(t)
  const lerpC = (k: keyof typeof KEYS, out: THREE.Color) =>
    out.copy((KEYS[k] as THREE.Color[])[i]).lerp((KEYS[k] as THREE.Color[])[i + 1], f)
  const lerpN = (k: 'sunI' | 'fogD' | 'rays') => KEYS[k][i] + (KEYS[k][i + 1] - KEYS[k][i]) * f
  const lerpV = (k: 'sunDir' | 'camPos' | 'camLook', out: THREE.Vector3) =>
    out.copy(KEYS[k][i]).lerp(KEYS[k][i + 1], f)

  lerpC('skyTop', env.skyTop)
  lerpC('horizon', env.horizon)
  lerpC('sun', env.sun)
  lerpC('fog', env.fog)
  lerpC('ambient', env.ambient)
  env.sunI = lerpN('sunI')
  env.fogD = lerpN('fogD')
  env.rays = lerpN('rays')
  lerpV('sunDir', env.sunDir).normalize()
  lerpV('camPos', env.camPos)
  lerpV('camLook', env.camLook)
  return env
}

/* -------------------------- shared shader uniforms ------------------------ */

const v3 = () => new THREE.Vector3()
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: v3() },
  uSunColor: { value: new THREE.Color() },
  uAmbient: { value: new THREE.Color() },
  uFogColor: { value: new THREE.Color() },
  uFogDensity: { value: 0.01 },
  uSkyTop: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uDry: { value: 0 },
  uBurn: { value: 0 },
  uFire: { value: 0 },
  uSmoke: { value: 0 },
  uSmolder: { value: 0 },
  uWet: { value: 0 },
  uRain: { value: 0 },
  uRegrow: { value: 0 },
  uStorm: { value: 0 },
  uFlash: { value: 0 },
  uWind: { value: new THREE.Vector2(0.3, 0.1) },
  uGust: { value: 0 },
  uMouseNdc: { value: new THREE.Vector2(9, 9) },
  uMouseGround: { value: new THREE.Vector3(0, -999, 0) },
  uMouseForce: { value: 0 },
  uAspect: { value: 1 },
  /** xy = ground xz, z = start time, w = strength */
  uRipples: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -100, 0)) },
}
export type SharedUniforms = typeof U

/* ------------------------- CPU-side terrain height ------------------------ */

function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return s - Math.floor(s)
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy)
  const b = hash2(ix + 1, iy)
  const c = hash2(ix, iy + 1)
  const d = hash2(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

/** Procedural terrain elevation (metres) — shared by terrain mesh, trees, grass, pointer picking. */
export function heightAt(x: number, z: number) {
  let h = 0
  h += Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.05 - 0.4) * 1.8
  h += Math.sin(x * 0.11 + z * 0.07) * 0.6
  h += (vnoise(x * 0.07, z * 0.07) - 0.5) * 3.0
  h += (vnoise(x * 0.21, z * 0.21) - 0.5) * 0.7
  const far = clamp01((-z - 35) / 120)
  h += far * far * 30 * (0.55 + 0.45 * Math.sin(x * 0.028 + 2.0))
  const side = clamp01((Math.abs(x) - 70) / 80)
  h += side * side * 18
  return h
}

/** Deterministic PRNG (mulberry32) so the forest layout is identical on every load. */
export function seededRandom(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let r = Math.imul(s ^ (s >>> 15), 1 | s)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
