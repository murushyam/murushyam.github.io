import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useState } from 'react'
import { fetchSites, SITES, SiteNow } from '../../lib/weather'
import { LocationDashboard, SiteChanges } from './Dashboard'
import { Globe } from './Globe'
import { ScholarPanel } from './ScholarPanel'
import { Pick, WeatherMap } from './WeatherMap'

type Tab = 'map' | 'globe' | 'scholar'
const TABS: [Tab, string][] = [
  ['map', 'Live map & analytics'],
  ['globe', '3D globe'],
  ['scholar', 'Citations & code'],
]

export default function WeatherHub() {
  const [tab, setTab] = useState<Tab>('map')
  const [sites, setSites] = useState<SiteNow[] | null>(null)
  const [sitesErr, setSitesErr] = useState<string | null>(null)
  const [pick, setPick] = useState<Pick>({ lat: SITES[0].lat, lon: SITES[0].lon, label: SITES[0].name, siteId: SITES[0].id })
  const [flyTo, setFlyTo] = useState<{ lat: number; lon: number; zoom?: number; n: number } | null>(null)

  // section height changes → re-pin the scroll-driven phase anchors
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 250)
    return () => clearTimeout(id)
  }, [tab, sites])

  useEffect(() => {
    const c = new AbortController()
    const load = () =>
      fetchSites(c.signal)
        .then((s) => (setSites(s), setSitesErr(null)))
        .catch((e) => e?.name !== 'AbortError' && setSitesErr('Live site feed unavailable right now.'))
    load()
    const id = window.setInterval(load, 15 * 60_000)
    return () => (c.abort(), clearInterval(id))
  }, [])

  const selectSite = (s: SiteNow, go = true) => {
    setPick({ lat: s.lat, lon: s.lon, label: s.name, siteId: s.id })
    if (go) setFlyTo({ lat: s.lat, lon: s.lon, zoom: 6, n: Date.now() })
  }

  return (
    <div className="mt-10">
      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-white/10 pb-3" role="tablist" aria-label="Real-time intelligence views">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-[13px] transition ${tab === id ? 'bg-[color:var(--accent)] font-medium text-black' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* keep the map mounted (hidden) so switching tabs doesn't reload it */}
      <div className={tab === 'map' ? 'grid grid-cols-1 gap-5 [&>*]:min-w-0' : 'hidden'} role="tabpanel">
        <WeatherMap sites={sites} pick={pick} onPick={setPick} flyTo={flyTo} />
        <LocationDashboard pick={pick} />
        <SiteChanges sites={sites} error={sitesErr} activeId={pick.siteId} onSelect={(s) => selectSite(s)} />
      </div>

      {tab === 'globe' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr] [&>*]:min-w-0" role="tabpanel">
          <div className="glass corner rounded-2xl p-3 sm:p-4">
            <Globe sites={sites} activeId={pick.siteId} onSelect={(s) => selectSite(s, false)} />
          </div>
          <div className="glass corner flex flex-col gap-2 rounded-2xl p-4 sm:p-5">
            <div className="hud !text-[10px]">Research sites · live</div>
            {(sites ?? []).map((s) => (
              <button
                key={s.id}
                onClick={() => selectSite(s, false)}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${s.id === pick.siteId ? 'border-[color:var(--accent)] bg-[rgb(var(--accent-rgb)/0.08)]' : 'border-white/10 hover:border-white/25'}`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] text-white/90">{s.name}</span>
                  <span className="block truncate font-mono text-[10.5px] text-white/45">{s.biome}</span>
                </span>
                <span className="shrink-0 text-right font-mono text-[12px] text-white">
                  {s.temp.toFixed(1)}°C
                  <span className="block text-[10px] text-white/45">RH {s.rh.toFixed(0)}% · {s.wind.toFixed(1)} m/s</span>
                </span>
              </button>
            ))}
            {!sites && !sitesErr && <div className="h-64 animate-pulse rounded-xl bg-white/[0.03]" />}
            {sitesErr && <p className="font-mono text-[11px] text-[#ff8a7a]">{sitesErr}</p>}
            <button className="btn btn-ghost mt-2 !text-[12.5px]" onClick={() => setTab('map')}>Open selected site on the live map →</button>
          </div>
        </div>
      )}

      {tab === 'scholar' && (
        <div role="tabpanel">
          <ScholarPanel />
        </div>
      )}
    </div>
  )
}
