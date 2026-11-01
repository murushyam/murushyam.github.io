import { mailto } from '../lib/config'
import { ENGAGEMENTS } from '../lib/content'
import { scrollToTarget } from '../lib/scroll'
import { emit } from './bus'
import { SectionHead } from './SectionHead'

export function Engagement() {
  return (
    <section id="engage" className="relative px-5 py-28 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead
        kicker="03 · Hire · consult · partner"
        title={<>Engagement <em className="text-white/60">models</em></>}
        lede="Built for university labs, government bodies and commercial geospatial teams. Pick the shape of the collaboration — the science is the same."
      />
      <div className="mt-14 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {ENGAGEMENTS.map((e, i) => (
          <article key={e.k} className="reveal glass group grid gap-6 !rounded-none !border-0 p-6 sm:p-8 lg:grid-cols-[80px_1.2fr_1fr_auto] lg:items-center" data-delay={i * 0.06}>
            <div className="font-display text-5xl text-white/25 transition group-hover:text-[color:var(--accent)]">{e.k}</div>
            <div>
              <h3 className="font-display text-[1.9rem] leading-tight">{e.title}</h3>
              <div className="hud mt-1">{e.for}</div>
              <p className="mt-3 max-w-[520px] text-[14.5px] leading-relaxed text-white/70">{e.body}</p>
            </div>
            <ul className="space-y-1.5 text-[13.5px] text-white/80">
              {e.bullets.map((b) => (
                <li key={b} className="flex gap-2"><span className="accent">—</span>{b}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 lg:flex-col">
              <button className="btn btn-primary justify-center"
                onClick={() => { emit('prefill-contact', { topic: e.title }); scrollToTarget('#console') }}>
                {e.cta}
              </button>
              <a className="btn btn-ghost justify-center" href={mailto(e.subject)}>E-mail directly</a>
            </div>
          </article>
        ))}
      </div>
      <div className="reveal mt-8 flex flex-wrap items-center gap-4">
        <button className="btn btn-ghost" onClick={() => emit('open-booking')}>Book a 30-min strategy call</button>
        <span className="font-mono text-[11px] text-white/45">Based in IST (UTC+5:30) · available across time zones</span>
      </div>
    </section>
  )
}
