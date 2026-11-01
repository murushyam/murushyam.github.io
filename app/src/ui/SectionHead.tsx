import { ReactNode } from 'react'

export function SectionHead({ kicker, title, lede }: { kicker: string; title: ReactNode; lede?: string }) {
  return (
    <div className="max-w-[860px]">
      <div className="reveal hud mb-5 flex items-center gap-3">
        <span className="h-px w-8 bg-[color:var(--accent)]" />
        {kicker}
      </div>
      <h2 className="reveal section-title" data-delay="0.05">{title}</h2>
      {lede && (
        <p className="reveal mt-5 max-w-[620px] text-[17px] leading-relaxed text-white/70" data-delay="0.1">
          {lede}
        </p>
      )}
    </div>
  )
}
