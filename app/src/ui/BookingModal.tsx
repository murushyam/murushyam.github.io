import { useEffect, useRef, useState } from 'react'
import { mailto, SITE } from '../lib/config'
import { setScrollLocked } from '../lib/scroll'
import { on } from './bus'

const MEETINGS = [
  { t: '30-min intro', d: 'Fit, scope and next steps', subject: '[Call request] 30-min intro' },
  { t: '60-min technical scoping', d: 'Data, models, deliverables, timeline', subject: '[Call request] 60-min technical scoping' },
  { t: 'Research role discussion', d: 'Postdoc / research-scientist opportunities', subject: '[Call request] Research role' },
]

/** Cal.com embed when VITE_CAL_LINK is configured, otherwise a graceful e-mail scheduler. */
export function BookingModal() {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => on('open-booking', () => setOpen(true)), [])
  useEffect(() => {
    setScrollLocked(open)
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLElement>('button, a, iframe')?.focus()
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => {
      window.removeEventListener('keydown', k)
      prev?.focus?.()
    }
  }, [open])

  if (!open) return null
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="book-h"
        className="glass corner relative flex max-h-[90svh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <div className="hud">Strategic collaboration</div>
            <h2 id="book-h" className="font-display text-3xl leading-tight">Book time with Shyam Sunder</h2>
          </div>
          <button className="btn btn-ghost !px-3 !py-2" onClick={() => setOpen(false)} aria-label="Close">✕</button>
        </div>
        {SITE.calLink ? (
          <iframe
            title="Schedule a meeting"
            src={`https://cal.com/${SITE.calLink}?embed=true&theme=dark&layout=month_view`}
            className="h-[70svh] w-full bg-transparent"
            data-lenis-prevent
          />
        ) : (
          <div className="grid gap-3 p-5 sm:p-6" data-lenis-prevent>
            <p className="text-[14.5px] text-white/70">
              Choose a format — your e-mail client opens with a pre-filled request. Your time zone ({tz}) is included automatically.
            </p>
            {MEETINGS.map((m) => (
              <a key={m.t}
                href={mailto(m.subject, `Hello Shyam Sunder,\n\nI'd like to book a ${m.t}.\n\nTopic:\nProposed times (${tz}):\n 1.\n 2.\n 3.\n\nThanks!`)}
                className="group flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-5 py-4 transition hover:border-[color:var(--accent)]">
                <div>
                  <div className="text-[15px] font-medium">{m.t}</div>
                  <div className="text-[13px] text-white/55">{m.d}</div>
                </div>
                <span className="accent font-mono text-sm transition group-hover:translate-x-1">→</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
