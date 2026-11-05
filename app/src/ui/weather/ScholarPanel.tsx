import { useEffect, useState } from 'react'
import { cachedGitHub, fetchGitHub, GitHub } from '../../lib/scholar'
import { CitationMetrics, useScholar } from '../CitationMetrics'

export function ScholarPanel() {
  const { gs } = useScholar()
  const [g, setG] = useState<GitHub | null>(cachedGitHub)
  const [gErr, setGErr] = useState<string | null>(null)
  useEffect(() => {
    const c = new AbortController()
    fetchGitHub(c.signal).then(setG).catch(() => setGErr('GitHub API unavailable (rate-limited) — showing the last cached snapshot if any.'))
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
        <CitationMetrics />
        {gs && (
          <>
            <div className="mt-5 text-[12.5px] font-medium text-white/85">Every paper on Google Scholar</div>
            <ol className="mt-2 divide-y divide-white/5">
              {gs.papers.map((w) => (
                <li key={w.url} className="flex items-start gap-3 py-2.5">
                  <span className="w-9 shrink-0 text-right font-display text-xl leading-none text-white">{w.citations}</span>
                  <span className="min-w-0">
                    <a href={w.url} target="_blank" rel="noopener noreferrer" className="text-[13px] leading-snug text-white/85 hover:text-[color:var(--accent)]">{w.title}</a>
                    <span className="mt-0.5 block font-mono text-[10.5px] text-white/45">{[w.venue, w.year].filter(Boolean).join(' · ')}</span>
                  </span>
                </li>
              ))}
            </ol>
          </>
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
