import { CUSTOM_SECTIONS } from '../lib/content'
import { SectionHead } from './SectionHead'

/** Sections added from /admin/ — a heading plus a grid of glass cards, no code needed. */
export function CustomSections() {
  return (
    <>
      {CUSTOM_SECTIONS.map((s) => (
        <section key={s.id} id={s.id} className="relative px-5 py-28 sm:px-10 lg:pl-48 lg:pr-16">
          <SectionHead kicker={s.kicker} title={s.title} lede={s.lede || undefined} />
          <div className="mt-14 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {s.cards.map((c, i) => (
              <article key={c.title + i} className="reveal glass corner flex flex-col rounded-2xl p-6 sm:p-7" data-delay={i * 0.06}>
                <h3 className={s.id === 'manuscripts' ? 'font-display text-[1.3rem] leading-snug' : 'font-display text-[1.7rem] leading-tight'}>{c.title}</h3>
                <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed text-white/75">{c.text}</p>
                {c.link && (
                  <div className="mt-auto pt-5">
                    <a href={c.link} target={c.link.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="btn btn-primary">
                      {c.linkLabel || 'Open'} <span aria-hidden>↗</span>
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
