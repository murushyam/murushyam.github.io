import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { SITE } from '../lib/config'
import { Disaster, fetchDisasters, fetchNewsLive, Kind, loadNewsFile, News, NewsItem, NewsKey, Window, WINDOWS } from '../lib/pulse'

/* Climate & Disaster Pulse — /?page=pulse. Seven panels side by side, scrolled horizontally:
   three live news columns, then the highest-impact disasters this week / month / year / decade. */

const NEWS_COLS: { id: NewsKey; label: string; sub: string }[] = [
  { id: 'climate', label: 'Climate change', sub: 'Science, policy and extreme weather' },
  { id: 'economy', label: 'Climate economy', sub: 'Finance, losses, insurance and carbon markets' },
  { id: 'disaster', label: 'Disaster news', sub: 'Floods, cyclones, quakes, fires, heat' },
]

const KIND: Record<Kind, { code: string; label: string }> = {
  earthquake: { code: 'EQ', label: 'Earthquake' },
  cyclone: { code: 'TC', label: 'Cyclone / storm' },
  flood: { code: 'FL', label: 'Flood' },
  drought: { code: 'DR', label: 'Drought' },
  wildfire: { code: 'WF', label: 'Wildfire' },
  volcano: { code: 'VO', label: 'Volcano' },
  tsunami: { code: 'TS', label: 'Tsunami' },
  landslide: { code: 'LS', label: 'Landslide' },
  other: { code: '··', label: 'Other' },
}
const LEVEL: Record<Disaster['level'], string> = { red: '#ff5a4f', orange: '#ff9a3d', yellow: '#ffd25a', green: '#5fd68a', info: '#8fc6ff' }

const ago = (iso: string | null) => {
  if (!iso) return ''
  const m = (Date.now() - Date.parse(iso)) / 60000
  if (m < 60) return `${Math.max(1, Math.round(m))} min ago`
  if (m < 48 * 60) return `${Math.round(m / 60)} h ago`
  const d = m / 1440
  return d < 60 ? `${Math.round(d)} days ago` : new Date(iso).toLocaleDateString([], { month: 'short', year: 'numeric' })
}

type DState = { items: Disaster[]; errors: string[]; loading: boolean; at?: number }

export function Pulse() {
  const [news, setNews] = useState<News | null>(null)
  const [newsBusy, setNewsBusy] = useState<Partial<Record<NewsKey, boolean>>>({})
  const [newsErr, setNewsErr] = useState<Partial<Record<NewsKey, string>>>({})
  const [dis, setDis] = useState<Record<Window, DState>>({
    week: { items: [], errors: [], loading: true },
    month: { items: [], errors: [], loading: true },
    year: { items: [], errors: [], loading: true },
    decade: { items: [], errors: [], loading: true },
  })
  const [active, setActive] = useState(0)
  const rail = useRef<HTMLDivElement>(null)

  useEffect(() => { document.title = `Climate & Disaster Pulse · ${SITE.name}` }, [])

  const loadDisasters = useCallback(async (w: Window, live = false) => {
    setDis((d) => ({ ...d, [w]: { ...d[w], loading: true } }))
    const r = await fetchDisasters(w, live)
    setDis((d) => ({ ...d, [w]: { ...r, loading: false, at: Date.now() } }))
  }, [])

  const updateNews = useCallback(async (k: NewsKey) => {
    setNewsBusy((b) => ({ ...b, [k]: true }))
    setNewsErr((e) => ({ ...e, [k]: undefined }))
    try {
      const prev = news?.[k] ?? []
      const items = await fetchNewsLive(k, prev)
      setNews((n) => ({ ...(n ?? { climate: [], economy: [], disaster: [] }), [k]: items, fetchedAt: new Date().toISOString() }))
    } catch (e) {
      setNewsErr((x) => ({ ...x, [k]: `Live feed busy (${(e as Error).message}). Showing the last saved headlines.` }))
    } finally {
      setNewsBusy((b) => ({ ...b, [k]: false }))
    }
  }, [news])

  const updateAll = async () => {
    WINDOWS.forEach((w) => loadDisasters(w.id, true))
    for (const c of NEWS_COLS) await updateNews(c.id) // one feed at a time: rss2json rate-limits bursts
  }

  useEffect(() => {
    loadNewsFile().then((n) => n && setNews(n))
    WINDOWS.forEach((w) => loadDisasters(w.id))
  }, [loadDisasters])

  /* horizontal scrolling: arrows, keys, wheel, active chip */
  const panels = [...NEWS_COLS.map((c) => c.label), ...WINDOWS.map((w) => w.label)]
  const go = (i: number) => {
    const el = rail.current?.children[Math.max(0, Math.min(panels.length - 1, i))] as HTMLElement | undefined
    el?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })
  }
  useEffect(() => {
    const r = rail.current!
    const onScroll = () => {
      const kids = Array.from(r.children) as HTMLElement[]
      const x = r.scrollLeft + 24
      let i = 0
      kids.forEach((k, j) => { if (k.offsetLeft - r.offsetLeft <= x) i = j })
      if (r.scrollLeft + r.clientWidth >= r.scrollWidth - 4) i = kids.length - 1
      setActive(i)
    }
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const list = (e.target as HTMLElement).closest<HTMLElement>('[data-vscroll]')
      if (list && list.scrollHeight > list.clientHeight) {
        const down = e.deltaY > 0
        const canScroll = down ? list.scrollTop + list.clientHeight < list.scrollHeight - 1 : list.scrollTop > 0
        if (canScroll) return
      }
      e.preventDefault()
      r.scrollBy({ left: e.deltaY * 1.2 })
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1) }
    }
    r.addEventListener('scroll', onScroll, { passive: true })
    r.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      r.removeEventListener('scroll', onScroll)
      r.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  })

  const anyBusy = Object.values(newsBusy).some(Boolean) || Object.values(dis).some((d) => d.loading)

  return (
    <div className="flex h-[100svh] flex-col overflow-hidden bg-[radial-gradient(ellipse_at_20%_0%,#3a1d12_0%,#120c0a_40%,#05080a_100%)] text-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/40 px-4 py-3 backdrop-blur-xl sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <a href="/" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 font-mono text-[11px] hover:border-[color:var(--accent)]" title="Back to portfolio">MSS</a>
          <div className="min-w-0">
            <h1 className="truncate font-display text-[1.6rem] leading-none sm:text-[2rem]">Climate & Disaster Pulse</h1>
            <div className="hud mt-1 !text-[9.5px]">Live · GDACS · USGS · Wikidata · Google News · The Guardian</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href="/" className="btn btn-ghost !py-2 !text-[13px]">← Portfolio</a>
          <button className="btn btn-primary !py-2 !text-[13px]" onClick={updateAll} disabled={anyBusy}>
            <span className={anyBusy ? 'inline-block animate-spin' : ''}>↻</span> {anyBusy ? 'Updating…' : 'Update all'}
          </button>
        </div>
      </header>

      <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-2.5 sm:px-8" aria-label="Sections">
        {panels.map((p, i) => (
          <button key={p} onClick={() => go(i)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] transition ${active === i ? 'border-[color:var(--accent)] bg-[color:var(--accent)] font-medium text-black' : 'border-white/15 text-white/70 hover:text-white'}`}>
            {i === 3 && <span className="mr-1.5 opacity-60">|</span>}{p}
          </button>
        ))}
      </nav>

      <div className="relative min-h-0 flex-1">
        <button aria-label="Previous section" onClick={() => go(active - 1)} disabled={active === 0}
          className="absolute left-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/60 text-lg backdrop-blur disabled:opacity-25 md:grid">←</button>
        <button aria-label="Next section" onClick={() => go(active + 1)} disabled={active === panels.length - 1}
          className="absolute right-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/60 text-lg backdrop-blur disabled:opacity-25 md:grid">→</button>

        <div ref={rail} className="no-scrollbar flex h-full snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-4 sm:px-8 md:px-16">
          {NEWS_COLS.map((c) => (
            <Panel key={c.id} title={c.label} sub={c.sub} busy={!!newsBusy[c.id]} onUpdate={() => updateNews(c.id)}
              meta={news?.fetchedAt ? `Headlines ${ago(news.fetchedAt)}` : ''} error={newsErr[c.id]}>
              {news ? <NewsList items={news[c.id]} /> : <Skeleton />}
            </Panel>
          ))}
          {WINDOWS.map((w) => {
            const d = dis[w.id]
            return (
              <Panel key={w.id} title={w.label} sub={w.sub} busy={d.loading} onUpdate={() => loadDisasters(w.id, true)} accent
                meta={d.at ? `Checked ${new Date(d.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                error={d.errors.length ? `Note: ${d.errors.join(' · ')}` : undefined}>
                {d.loading && !d.items.length ? <Skeleton /> : <DisasterList items={d.items} />}
              </Panel>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Panel({ title, sub, meta, error, busy, onUpdate, accent, children }: {
  title: string; sub: string; meta: string; error?: string; busy: boolean; onUpdate: () => void; accent?: boolean; children: ReactNode
}) {
  return (
    <section className={`glass flex h-full w-[88vw] shrink-0 snap-start flex-col overflow-hidden rounded-2xl sm:w-[440px] ${accent ? '!border-[#ff9a3d]/25' : ''}`}>
      <header className="border-b border-white/10 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[1.7rem] leading-none">{title}</h2>
            <p className="mt-1.5 text-[12px] leading-snug text-white/55">{sub}</p>
          </div>
          <button onClick={onUpdate} disabled={busy} className="btn btn-ghost shrink-0 !px-3 !py-1.5 !text-[12px]">
            <span className={busy ? 'inline-block animate-spin' : ''}>↻</span> {busy ? 'Updating' : 'Update'}
          </button>
        </div>
        {meta && <div className="mt-2 font-mono text-[10px] text-white/40">{meta}</div>}
        {error && <div className="mt-1.5 font-mono text-[10.5px] leading-snug text-[#ffb08a]">{error}</div>}
      </header>
      <div data-vscroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">{children}</div>
    </section>
  )
}

function NewsList({ items }: { items: NewsItem[] }) {
  if (!items.length) return <p className="p-3 text-[13px] text-white/50">No headlines right now. Try Update.</p>
  return (
    <ol>
      {items.map((n) => (
        <li key={n.link}>
          <a href={n.link} target="_blank" rel="noopener noreferrer" className="group block rounded-xl px-3 py-2.5 transition hover:bg-white/[0.05]">
            <div className="font-mono text-[10px] text-white/45">{[n.source, ago(n.date)].filter(Boolean).join(' · ')}</div>
            <div className="mt-0.5 text-[14px] leading-snug text-white/90 group-hover:text-white">{n.title}</div>
          </a>
        </li>
      ))}
    </ol>
  )
}

function DisasterList({ items }: { items: Disaster[] }) {
  if (!items.length) return <p className="p-3 text-[13px] text-white/50">No high-impact events reported for this window.</p>
  const counts = items.reduce<Record<string, number>>((m, d) => ((m[d.kind] = (m[d.kind] ?? 0) + 1), m), {})
  return (
    <>
      <div className="flex flex-wrap gap-1.5 px-2 pb-2 pt-1">
        {Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
          <span key={k} className="chip">{KIND[k as Kind].label} · {n}</span>
        ))}
      </div>
      <ol className="space-y-2">
        {items.map((d, i) => (
          <li key={d.id}>
            <a href={d.url} target="_blank" rel="noopener noreferrer"
              className="group grid grid-cols-[40px_1fr] gap-3 rounded-xl border border-white/[0.07] bg-black/25 p-3 transition hover:border-white/25"
              style={{ borderLeft: `3px solid ${LEVEL[d.level]}` }}>
              <span className="grid h-10 w-10 place-items-center rounded-lg font-mono text-[12px] font-semibold text-black" style={{ background: LEVEL[d.level] }} title={KIND[d.kind].label}>
                {KIND[d.kind].code}
              </span>
              <span className="min-w-0">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[10px] text-white/40">#{i + 1} · {ago(d.date)}</span>
                  <span className="shrink-0 font-mono text-[11px] font-semibold" style={{ color: LEVEL[d.level] }}>{d.badge}</span>
                </span>
                <span className="mt-0.5 block text-[14px] leading-snug text-white/90 group-hover:text-white">{d.title}</span>
                {d.place && d.place !== d.title && <span className="block truncate text-[12px] text-white/55">{d.place}</span>}
                <span className="mt-1 block font-mono text-[10px] text-white/35">{[d.detail, d.source].filter(Boolean).join(' · ')}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </>
  )
}

const Skeleton = () => (
  <div className="space-y-2 p-1">
    {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-white/[0.04]" />)}
  </div>
)
