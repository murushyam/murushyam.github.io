import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react'
import { SITE } from '../lib/config'
import { CAPABILITIES, ENGAGEMENTS, PUBLICATIONS, TOOLS } from '../lib/content'
import { PHASES } from '../lib/env'
import { scrollToPhase, scrollToTarget } from '../lib/scroll'
import { emit } from './bus'

type Line = { kind: 'in' | 'out' | 'err' | 'ok'; body: ReactNode }

const COMMANDS = [
  'help',
  'whoami',
  'shyam --collaborate',
  'shyam --schedule-call',
  'shyam --code',
  'shyam --cv',
  'shyam --capabilities',
  'shyam --publications',
  'shyam --stack',
  'contact',
  'phase',
  'ls',
  'clear',
]

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="accent link-u" href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">
    {children}
  </a>
)

function run(raw: string): Line[] | 'clear' {
  const cmd = raw.trim().replace(/\s+/g, ' ')
  const [head, ...rest] = cmd.split(' ')
  const args = rest.join(' ')
  const out = (body: ReactNode, kind: Line['kind'] = 'out'): Line => ({ kind, body })

  if (!cmd) return []
  if (cmd === 'clear' || cmd === 'cls') return 'clear'
  if (cmd === 'help' || cmd === 'shyam --help' || cmd === 'man shyam')
    return [
      out(
        <div className="grid grid-cols-[minmax(0,210px)_1fr] gap-x-4 gap-y-0.5">
          {[
            ['shyam --collaborate', 'engagement models + open the brief form'],
            ['shyam --schedule-call', 'book a meeting (calendar)'],
            ['shyam --code [id]', 'research tools & GitHub repositories'],
            ['shyam --cv', 'download my CV (PDF)'],
            ['shyam --capabilities', 'research capability matrix'],
            ['shyam --publications', 'peer-reviewed output'],
            ['shyam --stack', 'tooling & instrumentation'],
            ['contact', 'direct channels'],
            ['phase <1-5>', 'fly the ecosystem to a phase'],
            ['whoami · ls · clear', ''],
          ].map(([c, d]) => (
            <div key={c} className="contents">
              <span className="accent">{c}</span>
              <span className="text-white/55">{d}</span>
            </div>
          ))}
        </div>,
      ),
    ]
  if (cmd === 'whoami')
    return [
      out(
        <>
          <div className="text-white">{SITE.name}</div>
          <div className="text-white/60">Open to postdoc positions from March 2027</div>
          <div className="text-white/60">Computational Earth & atmospheric scientist · Ph.D. researcher, NIT Rourkela</div>
          <div className="text-white/60">fire-weather forecasting · uncertainty-calibrated ML · quantum ML · multi-sensor EO</div>
        </>,
      ),
    ]
  if (cmd === 'ls')
    return [out(<span className="text-white/70">capabilities/  tools/  engagement/  publications/  cv.pdf  contact.txt</span>)]

  if (head === 'phase') {
    const n = parseInt(args, 10)
    if (n >= 1 && n <= 5) {
      scrollToPhase(n - 1)
      return [out(`→ flying to phase 0${n} · ${PHASES[n - 1].full}`, 'ok')]
    }
    return [out('usage: phase <1-5>', 'err')]
  }

  if (cmd === 'contact' || cmd === 'cat contact.txt')
    return [
      out(
        <div className="grid gap-0.5">
          <span>email    <A href={`mailto:${SITE.email}`}>{SITE.email}</A></span>
          <span>inst     <A href={`mailto:${SITE.instEmail}`}>{SITE.instEmail}</A></span>
          <span>orcid    <A href={SITE.links.orcid}>0000-0002-9964-6199</A></span>
          <span>linkedin <A href={SITE.links.linkedin}>ms-shyam-sunder-797423a9</A></span>
          <span>scholar  <A href={SITE.links.scholar}>Google Scholar</A></span>
        </div>,
      ),
    ]

  if (head === 'shyam' || head === 'sudo') {
    if (cmd.startsWith('sudo')) {
      emit('prefill-contact', { topic: 'Research Collaboration', message: 'We would like to collaborate with Shyam Sunder on…' })
      return [out('[sudo] permission granted. Opening a priority brief ↓', 'ok')]
    }
    switch (rest[0]) {
      case '--collaborate':
        emit('prefill-contact', { topic: 'Research Collaboration' })
        return [
          out(
            <div className="grid gap-0.5">
              {ENGAGEMENTS.map((e) => (
                <span key={e.k}><span className="accent">[{e.k}]</span> {e.title} <span className="text-white/45">— {e.for}</span></span>
              ))}
            </div>,
          ),
          out('✓ brief form pre-filled below — tell me about your project.', 'ok'),
        ]
      case '--schedule-call':
      case '--book':
        emit('open-booking')
        return [out('✓ opening calendar…', 'ok')]
      case '--cv':
      case '--dossier': {
        const a = document.createElement('a')
        a.href = SITE.cv
        a.download = ''
        a.click()
        return [out('✓ downloading CV (PDF)…', 'ok')]
      }
      case '--capabilities':
        return [out(<div className="grid gap-0.5">{CAPABILITIES.map((c) => <span key={c.code}><span className="accent">{c.code}</span> {c.title}</span>)}</div>)]
      case '--publications':
        return [out(<div className="grid gap-0.5">{PUBLICATIONS.map((p) => <span key={p.title}><span className="text-white/45">{p.y}</span> {p.title} <span className="accent">· {p.venue}</span></span>)}</div>)]
      case '--stack':
        return [
          out(
            <div className="grid gap-0.5 text-white/75">
              <span><span className="accent">lang  </span> Python · R · Julia · Fortran · MATLAB · CUDA · Qmod</span>
              <span><span className="accent">ml    </span> PyTorch · TensorFlow · scikit-learn · SHAP/LIME · PINNs · LLM/RAG</span>
              <span><span className="accent">qml   </span> PennyLane · Classiq · Qiskit · Bloqade.jl</span>
              <span><span className="accent">geo   </span> GEE · xarray · SNAP · ENVI · SARPROZ · GDAL · PostGIS · Spark</span>
              <span><span className="accent">field </span> FARO LiDAR · Trimble DGPS/RTK · TDR · SPAD</span>
            </div>,
          ),
        ]
      case '--code':
      case '--tools':
      case '--buy-license': {
        const id = rest[1]
        const p = TOOLS.find((x) => x.id === id)
        if (!p)
          return [
            out(
              <div className="grid gap-0.5">
                {rest[0] === '--buy-license' && <span className="text-white/60">licensing has been retired — these are research tools; public code is free on GitHub.</span>}
                <span className="text-white/60">usage: shyam --code &lt;id&gt;</span>
                {TOOLS.map((x) => (
                  <span key={x.id}>
                    <span className="accent">{x.id.padEnd(14, ' ')}</span> {x.name} <span className="text-white/45">· {x.status}</span>
                  </span>
                ))}
                <span>all repos  <A href={SITE.links.github}>github.com/murushyam</A></span>
              </div>,
            ),
          ]
        if (p.repo) {
          window.open(p.repo, '_blank', 'noopener')
          return [out(`✓ opening ${p.repo.replace('https://', '')}`, 'ok')]
        }
        return [out(`${p.name}: ${p.maturity}`)]
      }
      default:
        return [out(`unknown flag '${rest[0] ?? ''}'. try: help`, 'err')]
    }
  }
  if (head === 'cd') {
    const t = { capabilities: '#capabilities', tools: '#tools', engagement: '#engage', publications: '#evidence' }[args.replace(/\/$/, '')]
    if (t) {
      scrollToTarget(t)
      return [out(`→ ${args}`, 'ok')]
    }
  }
  return [out(`command not found: ${head}. type 'help'`, 'err')]
}

export function Terminal() {
  const [lines, setLines] = useState<Line[]>([
    { kind: 'out', body: <span className="text-white/55">CEN-shell 1.0 · secure channel to M. S. Shyam Sunder</span> },
    { kind: 'out', body: <span className="text-white/55">type <span className="accent">help</span> — or try <span className="accent">shyam --collaborate</span></span> },
  ])
  const [value, setValue] = useState('')
  const [hist, setHist] = useState<string[]>([])
  const [hi, setHi] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [lines])

  const exec = (cmd: string) => {
    const res = run(cmd)
    if (res === 'clear') return setLines([])
    setLines((l): Line[] => [...l, { kind: 'in' as const, body: cmd }, ...res].slice(-120))
    if (cmd.trim()) setHist((h) => [cmd, ...h].slice(0, 50))
    setHi(-1)
  }

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      exec(value)
      setValue('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const n = Math.min(hist.length - 1, hi + 1)
      if (n >= 0) (setHi(n), setValue(hist[n]))
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const n = hi - 1
      setHi(n)
      setValue(n >= 0 ? hist[n] : '')
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const m = COMMANDS.filter((c) => c.startsWith(value))
      if (m.length === 1) setValue(m[0] + ' ')
      else if (m.length > 1) setLines((l) => [...l, { kind: 'out', body: <span className="text-white/55">{m.join('   ')}</span> }])
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  return (
    <div className="glass corner flex h-[460px] flex-col overflow-hidden rounded-2xl" onClick={() => input.current?.focus()}>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
        <span className="hud ml-3 !text-[10px]">shyam@earth-nexus: ~</span>
      </div>
      <div ref={scroller} className="no-scrollbar flex-1 space-y-1.5 overflow-y-auto p-4 font-mono text-[12.5px] leading-relaxed" data-lenis-prevent aria-live="polite">
        {lines.map((l, i) => (
          <div key={i} className={l.kind === 'err' ? 'text-[#ff8a7a]' : l.kind === 'ok' ? 'text-[color:var(--accent)]' : 'text-white/85'}>
            {l.kind === 'in' ? (
              <span><span className="accent">❯</span> <span className="text-white">{l.body}</span></span>
            ) : (
              l.body
            )}
          </div>
        ))}
        <label className="flex items-center gap-2">
          <span className="accent">❯</span>
          <span className="sr-only">Terminal command</span>
          <input
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKey}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            className="flex-1 bg-transparent text-white caret-[color:var(--accent)] outline-none placeholder:text-white/25"
            placeholder="shyam --collaborate"
          />
        </label>
      </div>
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2.5">
        {['shyam --collaborate', 'shyam --schedule-call', 'shyam --code', 'shyam --cv', 'help'].map((c) => (
          <button key={c} onClick={(e) => (e.stopPropagation(), exec(c))} className="chip shrink-0 hover:!border-[color:var(--accent)] hover:text-white">
            {c}
          </button>
        ))}
      </div>
    </div>
  )
}
