import { useEffect, useState } from 'react'
import { cachedGitHub, cachedScholar, fetchGitHub, fetchScholar, GitHub, Scholar } from '../../lib/scholar'
import { SERIES } from './Charts'

function CitesByYear({ rows }: { rows: Scholar['byYear'] }) {
  const [hover, setHover] = useState<number | null>(null)
  if (!rows.length) return null
  const max = Math.max(1, ...rows.map((r) => r.citations))
  const H = 110
  return (
    <figure className="mt-5">
      <figcaption className="mb-2 flex items-baseline justify-between text-[12.5px] font-medium text-white/85">
        Citations per year <span className="font-mono text-[10.5px] text-white/40">OpenAlex counts_by_year</span>
      </figcaption>
      <div className="flex h-[130px] items-end gap-[2px]" role="img" aria-label="Citations per year bar chart">
        {rows.map((r, i) => (
          <div key={r.year} className="relative flex h-full flex-1 flex-col justify-end" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            {hover === i && (
              <div className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/15 bg-black/85 px-2 py-1 font-mono text-[10.5px] text-white">
                {r.year}: {r.citations} citations · {r.works} works
              </div>
            )}
            <div className="rounded-t" style={{ height: `${(r.citations / max) * H}px`, minHeight: r.citations ? 2 : 0, background: SERIES[0], opacity: hover === null || hover === i ? 1 : 0.55 }} />
            <div className="mt-1 text-center font-mono text-[9.5px] text-white/45">{String(r.year).slice(2)}</div>
          </div>
        ))}
      </div>
    </figure>
  )
}

export function ScholarPanel() {
  const [s, setS] = useState<Scholar | null>(cachedScholar)
  const [g, setG] = useState<GitHub | null>(cachedGitHub)
  const [sErr, setSErr] = useState<string | null>(null)
  const [gErr, setGErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = () => {
    setBusy(true)
    setSErr(null)
    setGErr(null)
    const c = new AbortController()
    Promise.allSettled([
      fetchScholar(c.signal).then(setS).catch(() => setSErr('OpenAlex is unreachable right now — showing the last cached snapshot if any.')),
      fetchGitHub(c.signal).then(setG).catch(() => setGErr('GitHub API unavailable (rate-limited) — showing the last cached snapshot if any.')),
    ]).finally(() => setBusy(false))
    return c
  }
  useEffect(() => {
    const c = refresh()
    return () => c.abort()
  }, [])

  const Stat = ({ v, k }: { v: number | string; k: string }) => (
    <div className="rounded-xl border border-white/10 bg-black/35 p-3">
      <div className="font-display text-[30px] leading-none text-white">{v}</div>
      <div className="mt-1.5 font-mono text-[10.5px] text-white/55">{k}</div>
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.05fr_1fr] [&>*]:min-w-0">
      <div className="glass corner rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="hud !text-[10px]">Scholarly impact · OpenAlex (ORCID 0000-0002-9964-6199)</span>
          <button className="btn btn-ghost !px-3 !py-1.5 !text-[12px]" onClick={refresh} disabled={busy}>
            {busy ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
        {sErr && <p className="mt-3 font-mono text-[11px] text-[#ff8a7a]">{sErr}</p>}
        {s ? (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Stat v={s.citations} k="Citations" />
              <Stat v={s.works} k="Indexed works" />
              <Stat v={s.hIndex} k="h-index" />
              <Stat v={s.i10} k="i10-index" />
            </div>
            <CitesByYear rows={s.byYear} />
            <div className="mt-5 text-[12.5px] font-medium text-white/85">Most-cited works</div>
            <ol className="mt-2 divide-y divide-white/5">
              {s.top.slice(0, 6).map((w) => (
                <li key={w.id} className="flex items-start gap-3 py-2.5">
                  <span className="w-9 shrink-0 text-right font-display text-xl leading-none text-white">{w.citations}</span>
                  <span className="min-w-0">
                    <a href={w.doi ?? w.id} target="_blank" rel="noopener noreferrer" className="text-[13px] leading-snug text-white/85 hover:text-[color:var(--accent)]">
                      {w.title}
                    </a>
                    <span className="mt-0.5 block font-mono text-[10.5px] text-white/45">{w.venue} · {w.year}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 font-mono text-[10px] text-white/40">
              Fetched {new Date(s.fetchedAt).toLocaleString()} · Works from 2019 onward (older records merged into the OpenAlex profile belong to other authors) · OpenAlex can lag Google Scholar.{' '}
              <a className="accent hover:underline" href={s.openalexUrl} target="_blank" rel="noopener noreferrer">Source ↗</a>
            </p>
          </>
        ) : (
          !sErr && <div className="mt-4 h-72 animate-pulse rounded-xl bg-white/[0.03]" />
        )}
      </div>

      <div className="glass corner rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="hud !text-[10px]">Open-source activity · GitHub</span>
          <a href="https://github.com/murushyam" target="_blank" rel="noopener noreferrer" className="font-mono text-[11px] text-[color:var(--accent)] hover:underline">@murushyam ↗</a>
        </div>
        {gErr && <p className="mt-3 font-mono text-[11px] text-[#ff8a7a]">{gErr}</p>}
        {g ? (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Stat v={g.publicRepos} k="Public repositories" />
              <Stat v={g.followers} k="Followers" />
            </div>
            <div className="mt-5 text-[12.5px] font-medium text-white/85">Recently pushed</div>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              {g.repos.map((r) => (
                <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border border-white/10 bg-black/30 p-3 transition hover:border-[color:var(--accent)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[12px] font-semibold text-white group-hover:text-[color:var(--accent)]">{r.name}</span>
                    <span className="shrink-0 font-mono text-[10.5px] text-white/45">★ {r.stars}</span>
                  </div>
                  {r.description && <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-white/60">{r.description}</p>}
                  <div className="mt-2 flex justify-between font-mono text-[10px] text-white/40">
                    <span>{r.language}</span>
                    <span>{r.updatedAt}</span>
                  </div>
                </a>
              ))}
            </div>
            <p className="mt-3 font-mono text-[10px] text-white/40">Fetched {new Date(g.fetchedAt).toLocaleString()}</p>
          </>
        ) : (
          !gErr && <div className="mt-4 h-72 animate-pulse rounded-xl bg-white/[0.03]" />
        )}
      </div>
    </div>
  )
}
