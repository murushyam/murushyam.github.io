import { useEffect, useRef, useState } from 'react'
import { computeEnv, PHASES, state } from '../lib/env'
import { scrollToPhase, scrollToTarget } from '../lib/scroll'
import { emit } from './bus'
import { lite, setLite } from '../lib/lite'

const ACCENTS = ['124 240 176', '255 210 122', '255 138 61', '143 198 255', '182 243 106']
const NAV = [
  ['Capabilities', '#capabilities'],
  ['Research', '#tools'],
  ['Publications', '#evidence'],
  ['Collaborate', '#engage'],
  ['Contact', '#console'],
  ['Live weather', '#weather-globe'],
] as const

/** Telemetry derived from the phase model (illustrative, not observational). */
function telemetry(p: number) {
  const e = computeEnvSnapshot(p)
  const T = 27 + e.dry * 12 + e.fire * 6 - e.rain * 9 - e.regrow * 4
  const RH = Math.max(6, 72 - e.dry * 50 - e.fire * 10 + e.rain * 34 + e.regrow * 6)
  const es = 0.6108 * Math.exp((17.27 * T) / (T + 237.3))
  const vpd = es * (1 - RH / 100)
  const frp = e.fire * 1850 + e.smolder * 140
  const aod = 0.16 + e.smoke * 2.4 + e.ash * 0.5 - e.rain * 0.2
  const ndvi = 0.81 - e.dry * 0.18 - e.burn * 0.46 + e.regrow * 0.29
  const bowen = 0.44 + e.dry * 1.5 + e.fire * 2.08 - e.wet * 1.1
  return { T, RH, vpd, frp, aod, ndvi, bowen }
}
// computeEnv mutates the shared env object (used by the scene); snapshot copy for the HUD
function computeEnvSnapshot(p: number) {
  const e = computeEnv(p)
  return { dry: e.dry, fire: e.fire, rain: e.rain, regrow: e.regrow, smoke: e.smoke, ash: e.ash, burn: e.burn, smolder: e.smolder, wet: e.wet }
}

export function Hud() {
  const [phase, setPhase] = useState(0)
  const [menu, setMenu] = useState(false)
  const tele = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const pct = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let raf = 0
    let last = -1
    let lastPhase = -1
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const p = state.smooth || state.progress
      const ph = Math.min(4, Math.floor(state.progress * 5))
      if (ph !== lastPhase) {
        lastPhase = ph
        setPhase(ph)
        document.documentElement.style.setProperty('--accent-rgb', ACCENTS[ph])
        document.documentElement.style.setProperty('--accent', `rgb(${ACCENTS[ph].split(' ').join(',')})`)
      }
      if (Math.abs(p - last) < 0.0005) return
      last = p
      if (bar.current) bar.current.style.transform = `scaleY(${state.progress})`
      if (pct.current) pct.current.textContent = (state.progress * 100).toFixed(1).padStart(5, '0')
      if (tele.current) {
        const t = telemetry(p)
        const set = (k: string, v: string) => {
          const el = tele.current!.querySelector<HTMLElement>(`[data-k="${k}"]`)
          if (el) el.textContent = v
        }
        set('T', `${t.T.toFixed(1)}°C`)
        set('RH', `${t.RH.toFixed(0)}%`)
        set('VPD', `${t.vpd.toFixed(2)} kPa`)
        set('FRP', `${t.frp.toFixed(0)} MW`)
        set('AOD', t.aod.toFixed(2))
        set('NDVI', t.ndvi.toFixed(2))
        set('β', t.bowen.toFixed(2))
      }
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])

  // tuck the telemetry card away while the live weather map is on screen (it would cover the map legend)
  const [mapInView, setMapInView] = useState(false)
  useEffect(() => {
    const el = document.getElementById('weather-globe')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setMapInView(e.isIntersecting), { rootMargin: '-10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const P = PHASES[phase]

  return (
    <>
      {/* top bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-4 sm:px-8">
        <button onClick={() => scrollToTarget(0)} className="group flex items-center gap-3 text-left" aria-label="Back to top">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/30 font-mono text-[11px] backdrop-blur-md transition group-hover:border-[color:var(--accent)]">
            MSS
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-sm font-medium">Shyam Sunder</span>
            <span className="hud block !text-[9.5px]">Computational Earth Nexus</span>
          </span>
        </button>
        <nav className="glass hidden items-center gap-1 rounded-full px-2 py-1.5 md:flex" aria-label="Primary">
          {NAV.map(([label, href]) => (
            <a key={href} href={href} onClick={(e) => (e.preventDefault(), scrollToTarget(href))}
              className="rounded-full px-4 py-1.5 text-[13px] text-white/75 transition hover:bg-white/5 hover:text-white">
              {label}
            </a>
          ))}
          <a href="/?page=pulse" target="_blank" rel="noopener" className="rounded-full px-4 py-1.5 text-[13px] text-[#ffb08a] transition hover:bg-white/5 hover:text-white">Climate pulse ↗</a>
        </nav>
        <div className="flex items-center gap-2">
          <button
            className={`btn btn-ghost whitespace-nowrap !px-3 !py-2 !text-[12.5px] ${lite ? '!border-[color:var(--accent)] !text-[color:var(--accent)]' : ''}`}
            onClick={() => setLite(!lite)}
            aria-pressed={lite}
            title={lite ? 'Lite version is on: no 3D forest, critters or animations. Click for the full experience.' : 'Site slow? Switch to the lite version: no 3D forest, critters or animations.'}
          >
            <span aria-hidden>{lite ? '✨' : '⚡'}</span>
            <span className="max-sm:hidden">{lite ? 'Full' : 'Lite'}</span>
          </button>
          <button className="btn btn-primary !px-4 !py-2 !text-[13px] max-[380px]:hidden" onClick={() => emit('open-booking')}>
            Book a call
          </button>
          <button className="btn btn-ghost !px-3 !py-2 md:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span className="font-mono text-xs">{menu ? '✕' : '≡'}</span>
          </button>
        </div>
      </header>
      {menu && (
        <div className="glass fixed inset-x-4 top-20 z-40 rounded-2xl p-2 md:hidden">
          {NAV.map(([label, href]) => (
            <a key={href} href={href} onClick={(e) => (e.preventDefault(), setMenu(false), scrollToTarget(href))}
              className="block rounded-xl px-4 py-3 text-white/85 hover:bg-white/5">
              {label}
            </a>
          ))}
          <a href="/?page=pulse" target="_blank" rel="noopener" className="block rounded-xl px-4 py-3 text-[#ffb08a] hover:bg-white/5">Climate pulse ↗</a>
        </div>
      )}

      {/* phase rail (desktop: left edge, mobile: bottom dots) */}
      <aside className="pointer-events-none fixed left-4 top-1/2 z-30 hidden -translate-y-1/2 lg:block sm:left-8" aria-label="Ecological phase">
        <div className="relative flex flex-col gap-5 pl-4">
          <div className="absolute left-0 top-1 h-[calc(100%-8px)] w-px bg-white/10">
            <div ref={bar} className="h-full w-px origin-top bg-[color:var(--accent)] transition-colors" style={{ transform: 'scaleY(0)' }} />
          </div>
          {PHASES.map((ph, i) => (
            <button key={ph.id} onClick={() => scrollToPhase(i)}
              className={`pointer-events-auto flex items-center gap-3 text-left transition ${i === phase ? 'opacity-100' : 'opacity-40 hover:opacity-80'}`}>
              <span className={`-ml-[19px] h-[7px] w-[7px] rounded-full border ${i === phase ? 'border-[color:var(--accent)] bg-[color:var(--accent)] shadow-[0_0_12px_var(--accent)]' : 'border-white/40 bg-black'}`} />
              <span className="hud !text-[10px]">
                <span className="accent">{ph.id}</span> {ph.name}
              </span>
            </button>
          ))}
        </div>
      </aside>
      <div className="fixed inset-x-0 bottom-3 z-30 flex justify-center gap-2 lg:hidden" aria-label="Ecological phase">
        <div className="glass flex items-center gap-2 rounded-full px-3 py-2">
          {PHASES.map((ph, i) => (
            <button key={ph.id} onClick={() => scrollToPhase(i)} aria-label={`Phase ${ph.id}: ${ph.name}`}
              className={`h-2 rounded-full transition-all ${i === phase ? 'w-6 bg-[color:var(--accent)]' : 'w-2 bg-white/30'}`} />
          ))}
          <span className="hud ml-1 !text-[9.5px]">{P.id} · {P.name}</span>
        </div>
      </div>

      {/* telemetry */}
      <div ref={tele} className={`glass corner pointer-events-none fixed bottom-6 right-6 z-30 hidden w-[248px] rounded-lg p-3.5 transition-opacity duration-500 xl:block ${mapInView ? 'opacity-0' : 'opacity-100'}`} aria-hidden>
        <div className="mb-2 flex items-center justify-between">
          <span className="hud !text-[9.5px]">Phase {P.id}</span>
          <span className="flex items-center gap-1.5 hud !text-[9.5px]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--accent)]" /> sim · live
          </span>
        </div>
        <div className="mb-2.5 text-[13px] font-medium leading-snug text-white/90">{P.full}</div>
        <div className="mb-2.5 font-mono text-[9.5px] tracking-wider text-white/45">{P.site}</div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10.5px]">
          {[
            ['T_air', 'T'],
            ['RH', 'RH'],
            ['VPD', 'VPD'],
            ['FRP', 'FRP'],
            ['AOD₅₅₀', 'AOD'],
            ['NDVI', 'NDVI'],
            ['Bowen β', 'β'],
          ].map(([l, k]) => (
            <div key={k} className="flex justify-between border-b border-white/5 py-0.5">
              <dt className="text-white/40">{l}</dt>
              <dd data-k={k} className="text-white/85 tabular-nums">—</dd>
            </div>
          ))}
          <div className="flex justify-between border-b border-white/5 py-0.5">
            <dt className="text-white/40">scroll</dt>
            <dd className="accent tabular-nums"><span ref={pct}>000.0</span>%</dd>
          </div>
        </dl>
      </div>
    </>
  )
}
