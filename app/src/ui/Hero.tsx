import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { SITE } from '../lib/config'
import { HERO_STATS, OPEN_TO } from '../lib/content'
import { reducedMotion } from '../lib/env'
import { scrollToTarget } from '../lib/scroll'
import { emit } from './bus'

export function Hero() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    if (reducedMotion) return
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-line]', { yPercent: 110, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.09, delay: 0.5 })
      gsap.from('[data-hero-fade]', { opacity: 0, y: 18, duration: 1.2, ease: 'power3.out', stagger: 0.08, delay: 1.0 })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} id="top" className="relative flex min-h-[100svh] flex-col justify-end px-5 pb-16 pt-28 sm:px-10 lg:pl-48 lg:pr-16">
      <div className="max-w-[1100px]">
        <div data-hero-fade className="hud mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--accent)] shadow-[0_0_10px_var(--accent)]" />
            Computational Earth Nexus
          </span>
          <span className="text-white/30">/</span>
          <span>21.94°N · 86.35°E · canopy layer</span>
        </div>

        <div data-hero-fade className="mb-6 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--accent)]/50 bg-[rgb(var(--accent-rgb)/0.1)] px-3.5 py-1.5 text-[13px] text-white">
            <span className="h-2 w-2 rounded-full bg-[color:var(--accent)] shadow-[0_0_10px_var(--accent)]" aria-hidden />
            {OPEN_TO}
          </span>
          <a href={SITE.cv} download className="rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-[13px] text-white/85 transition hover:border-[color:var(--accent)] hover:text-white">
            CV (PDF) ↓
          </a>
        </div>

        <h1 className="font-display text-[clamp(2.5rem,6.8vw,6.4rem)] leading-[0.94] tracking-[-0.02em]">
          <span className="block overflow-hidden"><span data-hero-line className="block">Welcome to my Portfolio.</span></span>
          <span className="block overflow-hidden"><span data-hero-line className="block italic text-[color:var(--accent)]">I am M. S. Shyam Sunder</span></span>
        </h1>
        <p data-hero-fade className="mt-6 max-w-[720px] text-[clamp(1.05rem,1.4vw,1.25rem)] leading-relaxed text-white/85">
          I am a computational Earth and atmospheric scientist bridging <strong className="font-medium text-white">satellite remote sensing</strong>, <strong className="font-medium text-white">physics-guided AI</strong>, and <strong className="font-medium text-white">quantum computing</strong> to develop predictive intelligence for climate extremes and environmental resilience.
        </p>

        <div data-hero-fade className="mt-5 max-w-[720px] rounded-xl border border-white/10 bg-black/40 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[color:var(--accent)]">
            <span>Doctoral Research Focus · NIT Rourkela</span>
            <span className="text-white/40">Aug 2021 – Present</span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/75">
            My Ph.D. thesis investigates <em className="text-white/90">"Decoding Atmosphere–Biosphere flux Nexus in the Phase of Wildfire using AI techniques over Heterogeneous Forest Ecosystem"</em>—unravelling turbulent heat flux regime shifts, compound heatwave-drought feedbacks, and multi-horizon early warnings across Indian biomes.
          </p>
        </div>

        <div data-hero-fade className="mt-7 flex flex-wrap items-center gap-2 max-w-[720px]">
          <span className="chip">🛰️ Multi-Sensor EO & GIS</span>
          <span className="chip">🔥 Wildfire Flux Dynamics</span>
          <span className="chip">🧠 Explainable AI / SHAP</span>
          <span className="chip">⚛️ Quantum Reservoir Computing</span>
          <span className="chip">🌪️ WRF-Chem Simulations</span>
          <span className="chip">🌊 Hydro-Meteorology</span>
        </div>

        <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => scrollToTarget('#tools')}>
            Research tools & code <span aria-hidden>→</span>
          </button>
          <button className="btn btn-ghost" onClick={() => scrollToTarget('#weather-globe')}>
            🌍 Live Weather & 3D Globe
          </button>
          <button className="btn btn-ghost" onClick={() => emit('open-booking')}>
            Book a call
          </button>
          <a className="btn btn-ghost" href={SITE.cv} download>
            Download CV <span aria-hidden className="font-mono text-xs opacity-60">PDF</span>
          </a>
        </div>
      </div>

      <dl className="mt-14 grid max-w-[1100px] grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 lg:grid-cols-4">
        {HERO_STATS.map((s) => (
          <div data-hero-fade key={s.label} className="bg-[#070b0d]/70 p-4 backdrop-blur-xl sm:p-5">
            <dt className="sr-only">{s.label}</dt>
            <dd>
              <div className="font-display text-4xl leading-none text-[color:var(--accent)] sm:text-5xl">{s.value}</div>
              <div className="mt-2 text-[13px] font-medium leading-snug text-white/90">{s.label}</div>
              <div className="mt-1 font-mono text-[10px] leading-relaxed text-white/45">{s.detail}</div>
            </dd>
          </div>
        ))}
      </dl>

      <div data-hero-fade className="hud mt-10 flex items-center gap-3">
        <span className="relative block h-8 w-[1px] overflow-hidden bg-white/15">
          <span className="absolute inset-x-0 top-0 h-3 animate-[scrollcue_1.8s_ease-in-out_infinite] bg-[color:var(--accent)]" />
        </span>
        Scroll to advance the ecosystem · move your cursor to stir the wind
      </div>
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}100%{transform:translateY(300%)}}`}</style>
    </section>
  )
}
