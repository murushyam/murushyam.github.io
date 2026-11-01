import { FormEvent, useEffect, useRef, useState } from 'react'
import { mailto, SITE } from '../lib/config'
import { emit, on } from './bus'
import { SectionHead } from './SectionHead'
import { Terminal } from './Terminal'

const TOPICS = [
  'Research collaboration',
  'Postdoctoral & Research Leadership',
  'Specialised Technical Consulting',
  'Keynotes & Invited Talks',
  'Software licence',
  'Other',
]

function ContactForm() {
  const [topic, setTopic] = useState(TOPICS[0])
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const form = useRef<HTMLFormElement>(null)

  useEffect(
    () =>
      on('prefill-contact', (d) => {
        if (!d) return
        setTopic(TOPICS.includes(d.topic) ? d.topic : TOPICS[0])
        if (d.message) setMessage(d.message)
        setTimeout(() => form.current?.querySelector<HTMLInputElement>('input[name=name]')?.focus({ preventScroll: true }), 900)
      }),
    [],
  )

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formEl = e.currentTarget
    const fd = new FormData(formEl)
    const data = Object.fromEntries(fd.entries()) as Record<string, string>
    if (data.company) return // honeypot
    if (SITE.formEndpoint) {
      setStatus('sending')
      try {
        const r = await fetch(SITE.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        })
        setStatus(r.ok ? 'sent' : 'error')
        if (r.ok) {
          formEl.reset()
          setMessage('')
        }
      } catch {
        setStatus('error')
      }
      return
    }
    window.location.href = mailto(
      `[${data.topic}] ${data.org || data.name}`,
      `${data.message}\n\n— ${data.name}${data.org ? `, ${data.org}` : ''}\n${data.email}`,
    )
    setStatus('sent')
  }

  const field = 'w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-[14px] text-white outline-none transition placeholder:text-white/30 focus:border-[color:var(--accent)]'

  return (
    <form ref={form} onSubmit={submit} className="glass corner grid gap-3 rounded-2xl p-5 sm:p-6" aria-label="Contact form">
      <div className="hud mb-1">Streamlined brief</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className={field} name="name" placeholder="Name" required autoComplete="name" aria-label="Name" />
        <input className={field} name="email" type="email" placeholder="Email" required autoComplete="email" aria-label="Email" />
      </div>
      <input className={field} name="org" placeholder="Organisation / lab (optional)" aria-label="Organisation" />
      <select className={field} name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic">
        {TOPICS.map((t) => (
          <option key={t} value={t} className="bg-[#0b1110]">{t}</option>
        ))}
      </select>
      <textarea className={`${field} min-h-[120px] resize-y`} name="message" placeholder="What are you working on — and how can I help?" required
        value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Message" data-lenis-prevent />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Transmitting…' : 'Send brief'} <span aria-hidden>→</span>
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => emit('open-booking')}>Book a call instead</button>
        <span className="font-mono text-[11px]" role="status">
          {status === 'sent' && <span className="accent">✓ {SITE.formEndpoint ? 'Received — talk soon.' : 'Opening your mail client…'}</span>}
          {status === 'error' && <span className="text-[#ff8a7a]">Couldn’t send — please e-mail {SITE.email}</span>}
        </span>
      </div>
    </form>
  )
}

const CHANNELS = [
  { k: 'Email', v: SITE.email, href: `mailto:${SITE.email}` },
  { k: 'Institutional', v: 'NIT Rourkela · Earth & Atmospheric Sci.', href: SITE.links.nitr },
  { k: 'LinkedIn', v: 'ms-shyam-sunder', href: SITE.links.linkedin },
  { k: 'ORCID', v: '0000-0002-9964-6199', href: SITE.links.orcid },
  { k: 'Scholar', v: 'Google Scholar profile', href: SITE.links.scholar },
  { k: 'GitHub', v: 'github.com/murushyam', href: SITE.links.github },
]

export function Console() {
  return (
    <section id="console" className="relative px-5 pb-24 pt-28 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead
        kicker="04 · Direct line"
        title={<>Interactive terminal <em className="text-white/60">& contact hub</em></>}
        lede="Run a command, send a brief, or book time directly. Every route lands in the same inbox."
      />
      <div className="mt-14 grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <div className="reveal min-w-0"><Terminal /></div>
        <div className="reveal grid min-w-0 gap-5" data-delay="0.08">
          <ContactForm />
          <ul className="glass grid gap-px overflow-hidden rounded-2xl sm:grid-cols-2">
            {CHANNELS.map((c) => (
              <li key={c.k}>
                <a href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                  className="group flex h-full flex-col gap-0.5 px-5 py-3.5 transition hover:bg-white/[0.04]">
                  <span className="hud !text-[9.5px] group-hover:text-[color:var(--accent)]">{c.k} ↗</span>
                  <span className="truncate text-[13.5px] text-white/85">{c.v}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
