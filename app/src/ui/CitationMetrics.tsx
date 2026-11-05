import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { adminToken, readDataFile, runUpdate } from '../lib/live'
import { fetchScholar, GScholar, Scholar } from '../lib/scholar'

type State = {
  gs: GScholar | null
  oa: Scholar | null
  busy: boolean
  step: string
  note: string
  update: () => void
}
const Ctx = createContext<State | null>(null)

/** Loads the Google Scholar snapshot + live OpenAlex once and shares them with every citation widget. */
export function ScholarProvider({ children }: { children: ReactNode }) {
  const [gs, setGs] = useState<GScholar | null>(null)
  const [oa, setOa] = useState<Scholar | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState('')
  const [note, setNote] = useState('')

  const reload = useCallback(async () => {
    const [g, o] = await Promise.allSettled([readDataFile<GScholar>('scholar.json'), fetchScholar()])
    if (g.status === 'fulfilled' && g.value) setGs(g.value)
    if (o.status === 'fulfilled') setOa(o.value)
    return g.status === 'fulfilled' && !!g.value
  }, [])

  useEffect(() => { reload() }, [reload])

  const update = useCallback(async () => {
    if (busy) return
    setBusy(true); setNote('')
    try {
      if (adminToken()) {
        const fresh = await runUpdate<GScholar>('scholar', 'scholar.json', setStep)
        setGs(fresh)
        fetchScholar().then(setOa).catch(() => {})
        setNote(fresh.lastError ? `Google Scholar refused this run (${fresh.lastError.replace(/^\S+ /, '')}); showing the last good snapshot.` : 'Updated from Google Scholar just now.')
      } else {
        setStep('Reloading…')
        const ok = await reload()
        setNote(ok ? 'Reloaded. Google Scholar is re-read automatically every 6 hours.' : 'Could not reach the data file; try again shortly.')
      }
    } catch (e) {
      setNote(`Update failed: ${(e as Error).message}`)
    } finally {
      setBusy(false); setStep('')
    }
  }, [busy, reload])

  return <Ctx.Provider value={{ gs, oa, busy, step, note, update }}>{children}</Ctx.Provider>
}

export const useScholar = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useScholar outside ScholarProvider')
  return c
}

const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000)
  return m < 60 ? `${Math.max(1, m)} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`
}

export function UpdateButton({ className = '' }: { className?: string }) {
  const { busy, step, update } = useScholar()
  return (
    <button className={`btn btn-ghost !px-3 !py-1.5 !text-[12px] ${className}`} onClick={update} disabled={busy} title={adminToken() ? 'Runs a fresh Google Scholar update on GitHub' : 'Reload the latest snapshot'}>
      <span className={busy ? 'inline-block animate-spin' : ''}>↻</span> {busy ? step || 'Updating…' : 'Update'}
    </button>
  )
}

/** Stat tiles + citations-per-year bars, Google Scholar first, OpenAlex for comparison. */
export function CitationMetrics() {
  const { gs, oa, note } = useScholar()
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...(gs?.byYear ?? []).map((r) => r.citations))
  const Tile = ({ v, k, sub }: { v: number | string; k: string; sub?: string }) => (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3">
      <div className="font-display text-[30px] leading-none text-white">{v}</div>
      <div className="mt-1.5 font-mono text-[10.5px] text-white/60">{k}</div>
      {sub && <div className="mt-0.5 font-mono text-[10px] text-white/35">{sub}</div>}
    </div>
  )
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a className="hud link-u hover:text-white" href={gs?.profile ?? 'https://scholar.google.com/citations?user=O2puAlYAAAAJ'} target="_blank" rel="noopener noreferrer">
          Google Scholar ↗
        </a>
        <UpdateButton />
      </div>
      {gs ? (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <Tile v={gs.citations} k="Citations" sub={gs.sinceYear ? `${gs.citationsSince} since ${gs.sinceYear}` : undefined} />
            <Tile v={gs.hIndex} k="h-index" sub={gs.sinceYear ? `${gs.hIndexSince} since ${gs.sinceYear}` : undefined} />
            <Tile v={gs.i10} k="i10-index" sub={gs.sinceYear ? `${gs.i10Since} since ${gs.sinceYear}` : undefined} />
          </div>
          {gs.byYear.length > 0 && (
            <div className="mt-4 flex h-[92px] items-end gap-1.5" role="img" aria-label="Citations per year">
              {gs.byYear.map((r, i) => (
                <div key={r.year} className="relative flex h-full flex-1 flex-col justify-end" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                  {hover === i && (
                    <div className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/15 bg-black/85 px-2 py-1 font-mono text-[10.5px]">
                      {r.year}: {r.citations} citations
                    </div>
                  )}
                  <div className="rounded-t bg-[color:var(--accent)] transition-opacity" style={{ height: `${(r.citations / max) * 70}px`, minHeight: r.citations ? 2 : 0, opacity: hover === null || hover === i ? 0.9 : 0.45 }} />
                  <div className="mt-1 text-center font-mono text-[9.5px] text-white/45">{r.year}</div>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 font-mono text-[10px] leading-relaxed text-white/40">
            Google Scholar, checked {ago(gs.fetchedAt)}
            {oa && <> · OpenAlex (live): {oa.citations} citations, h-index {oa.hIndex}. OpenAlex indexes fewer citing papers, so it runs lower.</>}
          </p>
        </>
      ) : (
        <div className="mt-4 h-40 animate-pulse rounded-xl bg-white/[0.03]" />
      )}
      {note && <p className="mt-2 font-mono text-[11px] text-[color:var(--accent)]">{note}</p>}
    </div>
  )
}
