import { MANUSCRIPTS_NOTE, PUBLICATIONS, RECOGNITION } from '../lib/content'
import { matchPaper } from '../lib/scholar'
import { slug } from '../lib/works'
import { CitationMetrics, useScholar } from './CitationMetrics'
import { WorkLink } from './HoverPreview'

const Q_STYLE: Record<string, string> = {
  Q1: 'border-[#7cf0b0]/60 bg-[#7cf0b0]/15 text-[#7cf0b0]',
  Q2: 'border-[#8fc6ff]/60 bg-[#8fc6ff]/15 text-[#8fc6ff]',
  Q3: 'border-[#ffd27a]/60 bg-[#ffd27a]/15 text-[#ffd27a]',
  Q4: 'border-[#ff9f7a]/60 bg-[#ff9f7a]/15 text-[#ff9f7a]',
}

/** Compact proof strip — live citation metrics, publications with quartiles, recognition. */
export function Evidence() {
  const { gs } = useScholar()
  return (
    <section id="evidence" className="relative px-5 py-20 sm:px-10 lg:pl-48 lg:pr-16" aria-labelledby="evidence-h">
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="reveal glass rounded-2xl p-6 sm:p-7">
          <h2 id="evidence-h" className="hud">Peer-reviewed publications</h2>
          <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-white/45">
            {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
              <span key={q} className={`rounded-full border px-2 py-0.5 ${Q_STYLE[q]}`}>{q}</span>
            ))}
            <span className="self-center">journal quartile (hover for source) · ❝ = Google Scholar citations</span>
          </div>
          <ol className="mt-4 divide-y divide-white/[0.07]">
            {PUBLICATIONS.map((p) => {
              const m = matchPaper(p.title, gs?.papers)
              return (
                <li key={p.title} className="grid grid-cols-[52px_1fr_auto] items-start gap-3 py-3">
                  <span className="font-mono text-[12px] text-white/40">{p.y}</span>
                  <div>
                    <div className="text-[14.5px] leading-snug text-white/90"><WorkLink k={`pub:${p.id || slug(p.title)}`}>{p.title}</WorkLink></div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[color:var(--accent)]/90">
                      {p.quartile && (
                        <span title={p.quartileNote || p.quartile} className={`cursor-help rounded-full border px-1.5 py-px text-[10px] font-semibold ${Q_STYLE[p.quartile] ?? 'border-white/20'}`}>{p.quartile}</span>
                      )}
                      {p.venue}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">DOI ↗</a>}
                    </div>
                  </div>
                  {m ? (
                    <a href={m.url} target="_blank" rel="noopener noreferrer" title="Citations on Google Scholar" className="text-right font-mono text-[12px] text-white/70 hover:text-white">
                      <span className="block font-display text-[1.35rem] leading-none text-white">{m.citations}</span>❝ cites
                    </a>
                  ) : (
                    <span />
                  )}
                </li>
              )
            })}
          </ol>
          {MANUSCRIPTS_NOTE && <div className="mt-4 font-mono text-[11px] text-white/45">{MANUSCRIPTS_NOTE}</div>}
        </div>
        <div className="grid content-start gap-5">
          <div className="reveal glass rounded-2xl p-6 sm:p-7" data-delay="0.05">
            <CitationMetrics />
          </div>
          <div className="reveal glass rounded-2xl p-6 sm:p-7" data-delay="0.08">
            <h2 className="hud">Recognition & training</h2>
            <ul className="mt-5 space-y-2.5">
              {RECOGNITION.map((r) => (
                <li key={r} className="flex gap-3 text-[14px] leading-snug text-white/80">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[color:var(--accent)]" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
