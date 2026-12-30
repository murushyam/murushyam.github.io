import { mailto } from '../lib/config'
import { TOOLS, type Tool } from '../lib/content'
import { WorkLink } from './HoverPreview'
import { ProductDemo } from './ProductDemo'
import { SectionHead } from './SectionHead'

function ToolCard({ p, i }: { p: Tool; i: number }) {
  const open = p.status.startsWith('Open source')
  return (
    <article className="reveal glass corner flex flex-col rounded-2xl p-5 sm:p-6" data-delay={(i % 2) * 0.08}>
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="hud">{p.type}</div>
          <h3 className="mt-2 break-words font-display text-[2rem] leading-none tracking-tight"><WorkLink k={`tool:${p.id}`}>{p.name}</WorkLink></h3>
          <div className="mt-1.5 text-sm italic text-white/60">{p.tagline}</div>
        </div>
        <span className={`chip shrink-0 ${open ? '!border-[color:var(--accent)]/40 !text-[color:var(--accent)]' : ''}`}>{p.status}</span>
      </header>

      {p.demo && (
        <div className="mt-5">
          <ProductDemo kind={p.demo} name={p.name} />
        </div>
      )}

      <p className="mt-5 text-[14.5px] leading-relaxed text-white/75">{p.capability}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {p.stack.map((s) => (
          <span key={s} className="chip">{s}</span>
        ))}
      </div>

      <div className="mt-auto pt-6">
        <p className="border-t border-white/10 pt-4 font-mono text-[11px] leading-relaxed text-white/50">{p.maturity}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {p.repo ? (
            <a href={p.repo} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              View on GitHub <span aria-hidden>↗</span>
            </a>
          ) : (
            <a href={mailto(`[Research] ${p.name}`, `Hello Shyam Sunder,\n\nI'd like to know more about your work on ${p.name}.\n\n`)} className="btn btn-ghost">
              Ask about this work <span aria-hidden>→</span>
            </a>
          )}
          {p.related?.map((r) => (
            <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !text-[13px]">
              {r.label} <span aria-hidden>↗</span>
            </a>
          ))}
        </div>
      </div>
    </article>
  )
}

export function Storefront() {
  return (
    <section id="tools" className="relative px-5 py-28 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead
        kicker="02 · Research projects"
        title={<>Research projects <em className="text-white/60">& open code</em></>}
        lede="Methods from my doctoral and collaborative research. Public code is linked to its repository; everything else is labelled for what it is."
      />
      <div className="mt-14 grid gap-5 lg:grid-cols-2">
        {TOOLS.map((p, i) => (
          <ToolCard key={p.id} p={p} i={i} />
        ))}
      </div>
    </section>
  )
}
