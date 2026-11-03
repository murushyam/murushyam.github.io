import { CAPABILITIES } from '../lib/content'
import { WorkLink } from './HoverPreview'
import { SectionHead } from './SectionHead'

const ACCENT: Record<string, string> = { canopy: '#7cf0b0', rain: '#8fc6ff', flare: '#ffd27a' }

export function Capabilities() {
  return (
    <section id="capabilities" className="relative px-5 py-28 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead
        kicker="01 · Why collaborate"
        title={<>High-impact research <em className="text-white/60">capabilities</em></>}
        lede="Not a list of papers — a stack of validated computational capabilities you can plug into a lab, an agency or a product roadmap."
      />
      <div className="mt-14 grid gap-5 xl:grid-cols-3">
        {CAPABILITIES.map((c, i) => (
          <article key={c.code} className="reveal glass corner group flex flex-col rounded-2xl p-6 sm:p-7" data-delay={i * 0.08}>
            <header className="flex items-center justify-between">
              <span className="hud">{c.code}</span>
              <span className="h-2 w-2 rounded-full" style={{ background: ACCENT[c.accent], boxShadow: `0 0 14px ${ACCENT[c.accent]}` }} />
            </header>
            <h3 className="mt-5 font-display text-[2rem] leading-[1.02] tracking-tight"><WorkLink k={`cap:${c.code.toLowerCase()}`}>{c.title}</WorkLink></h3>
            <p className="mt-3 text-[15px] leading-relaxed text-white/70">{c.lede}</p>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {c.frameworks.map((f) => (
                <span key={f} className="chip">{f}</span>
              ))}
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="hud mb-3">Real-world impact</div>
              <ul className="space-y-2.5">
                {c.impact.map((x) => (
                  <li key={x} className="flex gap-3 text-[14px] leading-snug text-white/85">
                    <span className="mt-[7px] h-px w-3 shrink-0" style={{ background: ACCENT[c.accent] }} />
                    {x}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto pt-6">
              <div className="flex items-end justify-between rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-white/45">{c.metric.k}</div>
                  <div className="mt-0.5 text-[11px] text-white/50">{c.metric.note}</div>
                </div>
                <div className="font-mono text-[15px]" style={{ color: ACCENT[c.accent] }}>{c.metric.v}</div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
