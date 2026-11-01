import { PHASES } from '../lib/env'

const LINES = [
  '',
  'Vapour-pressure deficit climbs past 4 kPa. Soil moisture collapses; the Bowen ratio inverts.',
  'Ignition. Crown fire, ember lofting and pyro-convective plumes — the hardest regime to forecast.',
  'The front passes. Carbon pools are depleted, ash falls out, and pre-monsoon convection breaks.',
  'From flames to recovery — succession begins in the enriched soil. Resilience is measurable.',
]

/** Full-bleed interstitial that announces the ecological phase the visitor is entering. */
export function PhaseBanner({ index }: { index: number }) {
  const p = PHASES[index]
  return (
    <section data-phase-anchor={index} aria-label={`Phase ${p.id}: ${p.full}`} className="relative flex min-h-[78svh] items-center px-5 sm:px-10 lg:pl-48">
      <div className="max-w-[900px]">
        <div className="reveal hud mb-4 flex items-center gap-3">
          <span className="accent">Phase {p.id} / 05</span>
          <span className="h-px w-12 bg-white/25" />
          <span>{p.site}</span>
        </div>
        <h2 className="reveal font-display text-[clamp(2.2rem,7vw,6.4rem)] leading-[0.92] tracking-tight" data-delay="0.05">
          {p.full.split(' & ').map((part, i, a) => (
            <span key={i} className={i === a.length - 1 && a.length > 1 ? 'block italic text-white/70' : 'block'}>
              {part}
              {i < a.length - 1 ? ' &' : ''}
            </span>
          ))}
        </h2>
        <p className="reveal mt-6 max-w-[560px] text-lg leading-relaxed text-white/70" data-delay="0.12">
          {LINES[index]}
        </p>
      </div>
    </section>
  )
}
