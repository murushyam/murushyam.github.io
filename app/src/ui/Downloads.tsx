import { DOWNLOADS } from '../lib/content'
import { SectionHead } from './SectionHead'

const ICON: Record<string, string> = { android: '▣', windows: '⊞', linux: '◆', mac: '◉', macos: '◉', python: '◈', web: '◎' }

/** Software / APK downloads managed from /admin/ (files live in /uploads/ or on GitHub Releases). */
export function Downloads() {
  if (!DOWNLOADS.length) return null
  return (
    <section id="downloads" className="relative px-5 py-24 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead kicker="Downloads" title={<>Software <em className="text-white/60">& apps</em></>} lede="Builds you can install and try. Each file is hosted on this site's GitHub repository." />
      <div className="mt-12 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {DOWNLOADS.map((d, i) => {
          const sameSite = d.file.startsWith('/')
          return (
            <article key={d.id || d.name} className="reveal glass corner flex flex-col rounded-2xl p-6" data-delay={i * 0.06}>
              <header className="flex items-start justify-between gap-3">
                <div>
                  <div className="hud">{d.platform}{d.version ? ` · v${d.version}` : ''}</div>
                  <h3 className="mt-2 font-display text-[1.8rem] leading-tight">{d.name}</h3>
                </div>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 text-xl text-[color:var(--accent)]" aria-hidden>
                  {ICON[d.platform.toLowerCase()] ?? '⬇'}
                </span>
              </header>
              <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-white/75">{d.description}</p>
              {d.notes && <p className="mt-3 font-mono text-[11px] leading-relaxed text-white/50">{d.notes}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                <a className="btn btn-primary" href={d.file} {...(sameSite ? { download: '' } : { target: '_blank', rel: 'noopener noreferrer' })}>
                  Download <span aria-hidden>↓</span>
                </a>
                <span className="font-mono text-[11px] text-white/45">{[d.size, d.updated].filter(Boolean).join(' · ')}</span>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
