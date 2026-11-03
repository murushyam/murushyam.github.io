import { useEffect } from 'react'
import { SITE } from '../lib/config'
import { allWorks, findWork, workHref } from '../lib/works'

/** Stand-alone showcase page for one work, opened in a new tab via /?work=<key>. */
export function Showcase({ k }: { k: string }) {
  const w = findWork(k)
  useEffect(() => {
    document.title = w ? `${w.title} · ${SITE.name}` : `Not found · ${SITE.name}`
  }, [w])

  const related = w ? allWorks().filter((x) => x.kind === w.kind && x.key !== w.key).slice(0, 6) : []

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_70%_0%,#1f4a3a_0%,#0b1512_45%,#05080a_100%)] text-white">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/10 bg-black/50 px-5 py-4 backdrop-blur-xl sm:px-10">
        <a href="/" className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-white/15 font-mono text-[11px]">MSS</span>
          <span className="hidden text-sm sm:block">{SITE.name}</span>
        </a>
        <a href={w ? `/${w.section}` : '/'} className="btn btn-ghost !py-2 !text-[13px]">← Back to portfolio</a>
      </header>

      {!w ? (
        <main className="mx-auto max-w-3xl px-5 py-32 text-center">
          <h1 className="section-title">Work not found</h1>
          <p className="mt-4 text-white/60">It may have been renamed or removed.</p>
        </main>
      ) : (
        <main className="mx-auto max-w-5xl px-5 pb-24 pt-14 sm:px-10">
          <div className="hud flex items-center gap-3"><span className="h-px w-8 bg-[color:var(--accent)]" />{w.kind}</div>
          <h1 className="mt-4 font-display text-[clamp(2.4rem,6vw,4.8rem)] leading-[0.98] tracking-tight">{w.title}</h1>
          <div className="mt-3 font-mono text-[12px] text-[color:var(--accent)]">{w.subtitle}</div>
          <p className="mt-7 max-w-3xl text-[18px] leading-relaxed text-white/80">{w.abstract}</p>

          {w.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5">{w.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>
          )}

          {w.highlights.length > 0 && (
            <section className="mt-14">
              <h2 className="hud">Highlights</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {w.highlights.map((h, i) => (
                  <div key={h} className="glass corner rounded-2xl p-5">
                    <div className="font-display text-3xl text-white/25">{String(i + 1).padStart(2, '0')}</div>
                    <p className="mt-2 text-[15px] leading-relaxed text-white/85">{h}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {w.details && (
            <section className="mt-14">
              <h2 className="hud">About this work</h2>
              <div className="glass mt-4 whitespace-pre-line rounded-2xl p-6 text-[15.5px] leading-relaxed text-white/80 sm:p-8">{w.details}</div>
            </section>
          )}

          {w.images.length > 0 && (
            <section className="mt-14">
              <h2 className="hud">Gallery</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {w.images.map((src) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl border border-white/10">
                    <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]" />
                  </a>
                ))}
              </div>
            </section>
          )}

          <section className="mt-14 flex flex-wrap gap-2">
            {w.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="btn btn-primary">{l.label} <span aria-hidden>↗</span></a>
            ))}
            <a className="btn btn-ghost" href={`mailto:${SITE.email}?subject=${encodeURIComponent(`[Enquiry] ${w.title}`)}`}>Ask about this work →</a>
          </section>

          {related.length > 0 && (
            <section className="mt-20">
              <h2 className="hud">More {w.kind === 'Capability' ? 'capabilities' : w.kind === 'Research tool' ? 'research tools' : 'publications'}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((r) => (
                  <a key={r.key} href={workHref(r.key)} className="glass group rounded-xl p-4 transition hover:border-[color:var(--accent)]/50">
                    <div className="font-mono text-[10px] text-white/45">{r.subtitle}</div>
                    <div className="mt-1 text-[15px] leading-snug group-hover:text-[color:var(--accent)]">{r.title}</div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </main>
      )}
    </div>
  )
}
