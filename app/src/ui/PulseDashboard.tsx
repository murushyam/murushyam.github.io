import { type ReactNode, useCallback, useEffect, useState } from 'react'
import {
  Disaster, distanceKm, fetchPlaceNews, placeNewsPage, geocode, Kind, localWeather, LocalWeather, NewsItem, Place, reverseGeocode, Window,
} from '../lib/pulse'

/* Overview at the top of the Pulse page: global and India at a glance, then the visitor's own place. */

export const KIND: Record<Kind, { code: string; label: string; color: string }> = {
  earthquake: { code: 'EQ', label: 'Earthquake', color: '#c9a2ff' },
  cyclone: { code: 'TC', label: 'Cyclone / storm', color: '#8fc6ff' },
  flood: { code: 'FL', label: 'Flood', color: '#4fb3ff' },
  drought: { code: 'DR', label: 'Drought', color: '#e0b46a' },
  wildfire: { code: 'WF', label: 'Wildfire', color: '#ff7a3d' },
  volcano: { code: 'VO', label: 'Volcano', color: '#ff5a7a' },
  tsunami: { code: 'TS', label: 'Tsunami', color: '#5fe0d0' },
  landslide: { code: 'LS', label: 'Landslide', color: '#b58a6a' },
  other: { code: '··', label: 'Other', color: '#9aa4a8' },
}
export const LEVEL: Record<Disaster['level'], string> = { red: '#ff5a4f', orange: '#ff9a3d', yellow: '#ffd25a', green: '#5fd68a', info: '#8fc6ff' }

export const ago = (iso: string | null) => {
  if (!iso) return ''
  const m = (Date.now() - Date.parse(iso)) / 60000
  if (m < 60) return `${Math.max(1, Math.round(m))} min ago`
  if (m < 48 * 60) return `${Math.round(m / 60)} h ago`
  const d = m / 1440
  return d < 60 ? `${Math.round(d)} days ago` : new Date(iso).toLocaleDateString([], { month: 'short', year: 'numeric' })
}

export function NewsList({ items, limit }: { items: NewsItem[]; limit?: number }) {
  if (!items.length) return <p className="p-3 text-[13px] text-white/50">No headlines right now. Try Update.</p>
  return (
    <ol>
      {items.slice(0, limit).map((n) => (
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

export const Skeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-2 p-1">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-white/[0.04]" />)}
  </div>
)

type DMap = Record<Window, { items: Disaster[]; loading: boolean }>
const isIndia = (d: Disaster) => /\bindia\b/i.test(`${d.place} ${d.title}`)
const uniq = (xs: Disaster[]) => [...new Map(xs.map((d) => [d.id, d])).values()]
const deadliest = (xs: Disaster[]) => xs.filter((d) => d.deaths).sort((a, b) => b.deaths! - a.deaths!)[0]

export function PulseDashboard({ dis, india, indiaWd, indiaBusy, onIndiaUpdate, saved }: {
  dis: DMap; india?: NewsItem[]; saved: NewsItem[]; indiaWd: Disaster[] | null; indiaBusy: boolean; onIndiaUpdate: () => void
}) {
  const week = dis.week.items, month = dis.month.items
  const yearAll = uniq([...dis.year.items, ...month])
  const decadeAll = uniq([...dis.decade.items, ...dis.year.items])
  const quake = month.filter((d) => d.mag).sort((a, b) => b.mag! - a.mag!)[0]
  const topYear = deadliest(dis.year.items)
  const topDecade = deadliest(dis.decade.items)
  const loading = (w: Window) => dis[w].loading && !dis[w].items.length

  const inMonth = month.filter(isIndia)
  const inYear = yearAll.filter(isIndia)
  const inDecade = uniq([...(indiaWd ?? []), ...decadeAll.filter(isIndia)])
  const indiaWorst = inDecade.filter((d) => d.deaths).sort((a, b) => b.deaths! - a.deaths!).slice(0, 3)
  const indiaTop = deadliest(inDecade)
  const indiaRecent = uniq([...inMonth, ...inYear]).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 4)

  return (
    <section aria-label="Overview" className="grid gap-4 px-4 pt-5 sm:px-8 md:px-16 xl:grid-cols-[1.15fr_1fr]">
      {/* ------------------------------- global ------------------------------- */}
      <Card title="World" kicker="Global overview" tone="#7cf0b0">
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Stat label="Alerts · 7 days" loading={loading('week')} value={week.length}
            sub={`${week.filter((d) => d.level === 'red').length} red · ${week.filter((d) => d.level === 'orange').length} orange`} />
          <Stat label="Strongest quake · 30 d" loading={loading('month')} value={quake ? `M ${quake.mag!.toFixed(1)}` : '—'} sub={quake?.place} href={quake?.url} />
          <Stat label="Deadliest · 12 months" loading={loading('year')} value={topYear ? topYear.deaths!.toLocaleString() : '—'} sub={topYear?.title} href={topYear?.url} color={LEVEL.red} />
          <Stat label="Deadliest · 10 years" loading={loading('decade')} value={topDecade ? topDecade.deaths!.toLocaleString() : '—'} sub={topDecade?.title} href={topDecade?.url} color={LEVEL.red} />
        </div>
        <KindBar items={month} />
        <div className="mt-3">
          <div className="hud mb-1.5 !text-[9.5px]">Most severe right now</div>
          {loading('week') ? <Skeleton rows={3} /> : <MiniList items={week.slice(0, 3)} />}
        </div>
      </Card>

      {/* -------------------------------- India ------------------------------- */}
      <Card title="India" kicker="Country focus" tone="#ff9a3d"
        action={<UpdateBtn busy={indiaBusy} onClick={onIndiaUpdate} />}>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Events · 30 d" loading={loading('month')} value={inMonth.length} sub="GDACS / USGS" />
          <Stat label="Major · 12 mo" loading={loading('year')} value={inYear.length} sub="incl. Wikidata tolls" />
          <Stat label="Deadliest · 10 y" loading={!indiaWd && loading('decade')} value={indiaTop ? indiaTop.deaths!.toLocaleString() : '—'} sub={indiaTop?.title} href={indiaTop?.url} color={LEVEL.red} />
        </div>
        {indiaRecent.length > 0 && (
          <div className="mt-3">
            <div className="hud mb-1.5 !text-[9.5px]">Latest in India</div>
            <MiniList items={indiaRecent} />
          </div>
        )}
        {indiaWorst.length > 0 && (
          <div className="mt-3">
            <div className="hud mb-1.5 !text-[9.5px]">Deadliest in India · 10 years</div>
            <MiniList items={indiaWorst} />
          </div>
        )}
        <div className="mt-3">
          <div className="hud mb-1 !text-[9.5px]">India headlines</div>
          <div className="max-h-[260px] overflow-y-auto overscroll-contain">
            {india ? <NewsList items={india} limit={10} /> : <Skeleton rows={4} />}
          </div>
        </div>
      </Card>

      <div className="xl:col-span-2">
        <YourPlace near={uniq([...week, ...month])} saved={saved} />
      </div>
    </section>
  )
}

/* ------------------------------- your location ------------------------------ */

const PLACE_KEY = 'pulse_place'
const WMO: [number, string][] = [[0, 'Clear'], [3, 'Cloudy'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'], [77, 'Snow'], [82, 'Showers'], [86, 'Snow showers'], [99, 'Thunderstorm']]
const sky = (c: number) => (WMO.find(([k]) => c <= k) ?? [0, ''])[1]
const aqiTone = (a: number) => (a <= 50 ? '#5fd68a' : a <= 100 ? '#ffd25a' : a <= 150 ? '#ff9a3d' : a <= 200 ? '#ff5a4f' : '#c46cff')

function YourPlace({ near, saved }: { near: Disaster[]; saved: NewsItem[] }) {
  const [place, setPlace] = useState<Place | null>(() => {
    try { return JSON.parse(localStorage.getItem(PLACE_KEY) || 'null') } catch { return null }
  })
  const [q, setQ] = useState('')
  const [wx, setWx] = useState<LocalWeather | null>(null)
  const [news, setNews] = useState<NewsItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(async (p: Place) => {
    setBusy(true); setErr(''); setWx(null); setNews(null)
    const [w, n] = await Promise.allSettled([localWeather(p), fetchPlaceNews(p)])
    if (w.status === 'fulfilled') setWx(w.value)
    if (n.status === 'fulfilled') setNews(n.value)
    else {
      // live feed rate-limited: fall back to saved headlines that mention the place
      const words = [p.name, p.region].filter((w) => w && w.length > 2).map((w) => w.toLowerCase())
      setNews(saved.filter((i) => words.some((w) => i.title.toLowerCase().includes(w))))
      setErr('The live local news feed is busy right now, so this shows saved headlines that mention this place. Try Update in a few minutes, or open the full Google News search below.')
    }
    setBusy(false)
  }, [])

  const choose = (p: Place) => {
    setPlace(p)
    try { localStorage.setItem(PLACE_KEY, JSON.stringify(p)) } catch { /* ignore */ }
    load(p)
  }

  useEffect(() => { if (place) load(place) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const search = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!q.trim()) return
    setBusy(true); setErr('')
    try { choose(await geocode(q.trim())); setQ('') } catch (x) { setErr((x as Error).message); setBusy(false) }
  }
  const locate = () => {
    if (!navigator.geolocation) return setErr('This browser cannot share its location. Type a place instead.')
    setBusy(true); setErr('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try { choose(await reverseGeocode(+pos.coords.latitude.toFixed(3), +pos.coords.longitude.toFixed(3))) }
        catch { setErr('Could not name your location. Type a place instead.'); setBusy(false) }
      },
      () => { setErr('Location permission was declined. Type a place instead.'); setBusy(false) },
      { timeout: 12000, maximumAge: 600000 },
    )
  }

  const nearby = place
    ? near.filter((d) => d.lat != null && d.lon != null)
        .map((d) => ({ d, km: distanceKm(place, { lat: d.lat!, lon: d.lon! }) }))
        .filter((x) => x.km <= 1500)
        .sort((a, b) => a.km - b.km)
        .slice(0, 6)
    : []

  return (
    <Card title={place ? place.name : 'Your location'} kicker={place ? [place.region, place.country].filter(Boolean).join(', ') || 'Your location' : 'News & weather where you are'} tone="#8fc6ff"
      action={place && <UpdateBtn busy={busy} onClick={() => load(place)} />}>
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="City, district or state — e.g. Rourkela, Kerala, Tokyo"
          aria-label="Place to follow"
          className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-[14px] outline-none placeholder:text-white/35 focus:border-[color:var(--accent)]" />
        <button type="submit" className="btn btn-primary !py-2 !text-[13px]" disabled={busy}>Show news</button>
        <button type="button" onClick={locate} className="btn btn-ghost !py-2 !text-[13px]" disabled={busy}>📍 Use my location</button>
      </form>
      {err && <p className="mt-2 font-mono text-[11px] text-[#ffb08a]">{err}</p>}

      {!place ? (
        <p className="mt-3 text-[13px] text-white/50">Pick a place to see its weather right now, disasters reported within 1,500 km this month and the latest local climate and disaster news. Your choice stays in this browser only.</p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="space-y-3">
            {wx ? (
              <div className="grid grid-cols-3 gap-2">
                <Stat label={sky(wx.code) || 'Now'} value={`${Math.round(wx.temp)}°C`} sub={`feels ${Math.round(wx.feels)}° · ${Math.round(wx.tmin)}–${Math.round(wx.tmax)}°`} />
                <Stat label="Rain today" value={`${wx.rainToday.toFixed(1)} mm`} sub={`RH ${wx.rh}% · wind ${Math.round(wx.wind)} km/h`} />
                <Stat label="Air quality" value={wx.aqi != null ? String(Math.round(wx.aqi)) : '—'} sub="US AQI" color={wx.aqi != null ? aqiTone(wx.aqi) : undefined} />
              </div>
            ) : busy ? <Skeleton rows={1} /> : null}
            <div>
              <div className="hud mb-1.5 !text-[9.5px]">Disasters within 1,500 km · 30 days</div>
              {nearby.length ? (
                <MiniList items={nearby.map((x) => x.d)} extra={(d) => `${Math.round(nearby.find((x) => x.d === d)!.km).toLocaleString()} km`} />
              ) : (
                <p className="rounded-xl border border-white/[0.07] bg-black/20 p-3 text-[13px] text-white/50">No GDACS or USGS alerts near {place.name} in the last 30 days.</p>
              )}
            </div>
          </div>
          <div>
            <div className="hud mb-1 !text-[9.5px]">Local climate & disaster news · 14 days</div>
            <div className="max-h-[340px] overflow-y-auto overscroll-contain rounded-xl border border-white/[0.07] bg-black/20">
              {news ? (news.length ? <NewsList items={news} /> : <p className="p-3 text-[13px] text-white/50">No recent local headlines found for {place.name}.</p>) : <Skeleton rows={4} />}
            </div>
            <a href={placeNewsPage(place)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-mono text-[11px] text-[color:var(--accent)] hover:underline">All {place.name} climate & disaster news on Google News ↗</a>
          </div>
        </div>
      )}
    </Card>
  )
}

/* --------------------------------- pieces --------------------------------- */

function Card({ title, kicker, tone, action, children }: { title: string; kicker: string; tone: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="glass rounded-2xl p-4 sm:p-5" style={{ borderTop: `2px solid ${tone}` }}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="hud !text-[9.5px]" style={{ color: tone }}>{kicker}</div>
          <h2 className="truncate font-display text-[1.9rem] leading-none">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}

function UpdateBtn({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={busy} className="btn btn-ghost shrink-0 !px-3 !py-1.5 !text-[12px]">
      <span className={busy ? 'inline-block animate-spin' : ''}>↻</span> {busy ? 'Updating' : 'Update'}
    </button>
  )
}

function Stat({ label, value, sub, href, color, loading }: { label: string; value: ReactNode; sub?: string; href?: string; color?: string; loading?: boolean }) {
  const body = (
    <>
      <div className="font-mono text-[9.5px] uppercase tracking-wider text-white/45">{label}</div>
      {loading ? <div className="mt-1.5 h-7 w-16 animate-pulse rounded bg-white/[0.06]" /> : (
        <div className="mt-1 font-display text-[1.75rem] leading-none tabular-nums" style={{ color }}>{value}</div>
      )}
      {sub && !loading && <div className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-white/55">{sub}</div>}
    </>
  )
  const cls = 'block min-w-0 rounded-xl border border-white/[0.07] bg-black/25 p-3'
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className={`${cls} transition hover:border-white/25`}>{body}</a> : <div className={cls}>{body}</div>
}

function KindBar({ items }: { items: Disaster[] }) {
  if (!items.length) return null
  const counts = Object.entries(items.reduce<Record<string, number>>((m, d) => ((m[d.kind] = (m[d.kind] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1])
  return (
    <div className="mt-3">
      <div className="hud mb-1.5 !text-[9.5px]">Event mix · 30 days ({items.length})</div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-white/5">
        {counts.map(([k, n]) => <span key={k} title={`${KIND[k as Kind].label}: ${n}`} style={{ width: `${(n / items.length) * 100}%`, background: KIND[k as Kind].color }} />)}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
        {counts.map(([k, n]) => (
          <span key={k} className="flex items-center gap-1.5 text-[11.5px] text-white/65">
            <i className="h-2 w-2 rounded-full" style={{ background: KIND[k as Kind].color }} />{KIND[k as Kind].label} {n}
          </span>
        ))}
      </div>
    </div>
  )
}

function MiniList({ items, extra }: { items: Disaster[]; extra?: (d: Disaster) => string }) {
  return (
    <ul className="space-y-1.5">
      {items.map((d) => (
        <li key={d.id}>
          <a href={d.url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2 transition hover:border-white/25">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md font-mono text-[10px] font-semibold text-black" style={{ background: LEVEL[d.level] }}>{KIND[d.kind].code}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] text-white/90">{d.title}</span>
              <span className="block truncate font-mono text-[10px] text-white/45">{[d.place && !d.title.includes(d.place) && d.place, ago(d.date), extra?.(d)].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="shrink-0 font-mono text-[11px] font-semibold" style={{ color: LEVEL[d.level] }}>{d.badge}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
