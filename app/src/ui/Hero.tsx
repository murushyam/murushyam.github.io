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
          <a href={SITE.links.scholar} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-[13px] text-white/85 transition hover:border-[color:var(--accent)]">Google Scholar</a>
          <a href={SITE.links.orcid} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-[13px] text-white/85 transition hover:border-[color:var(--accent)]">ORCID</a>
          <a href={SITE.links.linkedin} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-[13px] text-white/85 transition hover:border-[color:var(--accent)]">LinkedIn</a>
          <a href={SITE.cv} download className="rounded-full border border-white/15 bg-black/30 px-3.5 py-1.5 text-[13px] text-white/85 transition hover:border-[color:var(--accent)] hover:text-white">
            CV (PDF) ↓
          </a>
        </div>

        <h1 className="font-hero text-[clamp(2.5rem,6.8vw,6.4rem)] leading-[0.94] tracking-[-0.02em]">
          <span className="block overflow-hidden"><span data-hero-line className="block">M. S. Shyam Sunder</span></span>
          <span className="block overflow-hidden"><span data-hero-line className="block italic text-[color:var(--accent)]">Wildfire &amp; climate AI</span></span>
        </h1>
        <p data-hero-fade className="mt-6 max-w-[720px] text-[clamp(1.05rem,1.4vw,1.25rem)] leading-relaxed text-white/85">
          I am a doctoral researcher in Earth and atmospheric sciences. I combine <strong className="font-medium text-white">satellite remote sensing</strong>, <strong className="font-medium text-white">domain-constrained machine learning</strong>, and <strong className="font-medium text-white">quantum computing</strong> to forecast and understand wildfire, fire weather and air quality.
        </p>

        <div data-hero-fade className="mt-5 max-w-[720px] rounded-xl border border-white/10 bg-black/40 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[color:var(--accent)]">
            <span>Doctoral Research Focus · NIT Rourkela</span>
            <span className="text-white/60">Thesis submitted 19 August 2026</span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/75">
            My Ph.D. thesis, <em className="text-white/90">"Decoding Atmosphere-Biosphere Nexus in the Phase of Wildfire using AI Techniques over Heterogeneous Forest Ecosystem"</em>, examines wildfire effects on land–atmosphere exchange and develops multi-horizon forecasts of fire danger. Defence expected around the first week of February 2027; degree expected around March 2027.
          </p>
        </div>

        <div data-hero-fade className="mt-7 flex flex-wrap items-center gap-2 max-w-[720px]">
          <span className="chip">🛰️ Multi-Sensor EO & GIS</span>
          <span className="chip">🔥 Wildfire Flux Dynamics</span>
          <span className="chip">🧠 Uncertainty-Calibrated AI</span>
          <span className="chip">⚛️ Quantum Reservoir Computing</span>
          <span className="chip">🌪️ Air Quality</span>
          <span className="chip">🌊 Hydro-Meteorology</span>
        </div>

        <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => scrollToTarget('#tools')}>
            Research projects & code <span aria-hidden>→</span>
          </button>
          <button className="btn btn-ghost" onClick={() => scrollToTarget('#evidence')}>
            Publications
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
