import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { SITE } from '../lib/config'
import { HERO_STATS } from '../lib/content'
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

        <h1 className="font-display text-[clamp(2.7rem,7.4vw,7.2rem)] leading-[0.92] tracking-[-0.02em]">
          <span className="block overflow-hidden"><span data-hero-line className="block">Decoding the</span></span>
          <span className="block overflow-hidden"><span data-hero-line className="block italic text-[color:var(--accent)]">Biosphere–Atmosphere</span></span>
          <span className="block overflow-hidden"><span data-hero-line className="block">Nexus</span></span>
        </h1>
        <p data-hero-fade className="mt-6 max-w-[640px] text-[clamp(1.05rem,1.5vw,1.3rem)] leading-relaxed text-white/80">
          through <strong className="font-medium text-white">Physics-Guided AI</strong>, causal discovery and{' '}
          <strong className="font-medium text-white">Quantum Computing</strong> — engineered into enterprise-grade tools for wildfire, climate-extreme and water-quality intelligence.
        </p>

        <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <div className="text-xl font-semibold tracking-tight sm:text-2xl">{SITE.name}</div>
            <div className="text-sm text-white/60">Ph.D. Researcher · Earth & Atmospheric Sciences · NIT Rourkela</div>
          </div>
        </div>

        <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={() => scrollToTarget('#tools')}>
            Explore commercial tools <span aria-hidden>→</span>
          </button>
          <button className="btn btn-ghost" onClick={() => emit('open-booking')}>
            Book strategic collaboration
          </button>
          <a className="btn btn-ghost" href={SITE.dossier} download>
            Download executive dossier <span aria-hidden className="font-mono text-xs opacity-60">PDF</span>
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
