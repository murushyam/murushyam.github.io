import { type ReactNode, useEffect, useRef, useState } from 'react'
import { findWork, type Work } from '../lib/works'

/**
 * Global hover card for every element carrying data-work="<key>": shows the abstract and a few
 * highlights while the pointer is on the title, disappears when it leaves. Mouse only.
 */
export function HoverPreview() {
  const [work, setWork] = useState<Work | null>(null)
  const [pos, setPos] = useState({ x: 0, y: 0, above: false })
  const card = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let current: HTMLElement | null = null
    let t = 0
    const place = (el: HTMLElement) => {
      const r = el.getBoundingClientRect()
      const above = r.bottom + 300 > window.innerHeight && r.top > 320
      setPos({ x: Math.min(Math.max(16, r.left), window.innerWidth - 400), y: above ? r.top - 12 : r.bottom + 12, above })
    }
    const over = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-work]')
      if (!el || el === current) return
      current = el
      clearTimeout(t)
      t = window.setTimeout(() => {
        const w = findWork(el.dataset.work!)
        if (!w) return
        setWork(w)
        place(el)
      }, 120)
    }
    const out = (e: PointerEvent) => {
      if (!current) return
      const to = e.relatedTarget as Node | null
      if (to && current.contains(to)) return
      current = null
      clearTimeout(t)
      setWork(null)
    }
    const hide = () => { current = null; clearTimeout(t); setWork(null) }
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)
    window.addEventListener('scroll', hide, { passive: true })
    return () => {
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      window.removeEventListener('scroll', hide)
    }
  }, [])

  if (!work) return null
  return (
    <div
      ref={card}
      role="tooltip"
      className="glass pointer-events-none fixed z-[60] w-[380px] max-w-[calc(100vw-32px)] animate-[popin_.18s_ease-out] rounded-xl p-4 shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)]"
      style={{ left: pos.x, top: pos.y, transform: pos.above ? 'translateY(-100%)' : undefined }}
    >
      <div className="hud !text-[9.5px]">{work.kind} · {work.subtitle}</div>
      <div className="mt-1.5 font-display text-[1.35rem] leading-tight">{work.title}</div>
      <p className="mt-2 line-clamp-4 text-[13px] leading-relaxed text-white/75">{work.abstract}</p>
      {work.highlights.length > 0 && (
        <ul className="mt-2.5 space-y-1">
          {work.highlights.slice(0, 3).map((h) => (
            <li key={h} className="flex gap-2 text-[12px] leading-snug text-white/70">
              <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-[color:var(--accent)]" />
              <span className="line-clamp-2">{h}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 font-mono text-[10.5px] text-[color:var(--accent)]">Click to open the showcase ↗</div>
    </div>
  )
}

/** The title link used on the front page: hover = preview, click = showcase in a new tab. */
export function WorkLink({ k, children, className = '' }: { k: string; children: ReactNode; className?: string }) {
  return (
    <a data-work={k} href={`/?work=${encodeURIComponent(k)}`} target="_blank" rel="noopener" className={`cursor-pointer decoration-[color:var(--accent)]/60 underline-offset-[6px] hover:underline ${className}`}>
      {children}
    </a>
  )
}
