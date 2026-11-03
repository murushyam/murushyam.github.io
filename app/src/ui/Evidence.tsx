import { SITE } from '../lib/config'
import { MANUSCRIPTS_NOTE, PUBLICATIONS, RECOGNITION } from '../lib/content'
import { slug } from '../lib/works'
import { WorkLink } from './HoverPreview'

/** Compact proof strip — publications and recognition, as credibility rather than chronology. */
export function Evidence() {
  return (
    <section id="evidence" className="relative px-5 py-20 sm:px-10 lg:pl-48 lg:pr-16" aria-labelledby="evidence-h">
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="reveal glass rounded-2xl p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <h2 id="evidence-h" className="hud">Peer-reviewed evidence</h2>
            <a className="hud link-u hover:text-white" href={SITE.links.scholar} target="_blank" rel="noopener noreferrer">Google Scholar ↗</a>
          </div>
          <ol className="mt-5 divide-y divide-white/[0.07]">
            {PUBLICATIONS.map((p) => (
              <li key={p.title} className="grid grid-cols-[52px_1fr] gap-3 py-3">
                <span className="font-mono text-[12px] text-white/40">{p.y}</span>
                <div>
                  <div className="text-[14.5px] leading-snug text-white/90"><WorkLink k={`pub:${p.id || slug(p.title)}`}>{p.title}</WorkLink></div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-[color:var(--accent)]/90">{p.venue}</div>
                </div>
              </li>
            ))}
          </ol>
          {MANUSCRIPTS_NOTE && <div className="mt-4 font-mono text-[11px] text-white/45">{MANUSCRIPTS_NOTE}</div>}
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
    </section>
  )
}
