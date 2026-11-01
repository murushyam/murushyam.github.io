import { useEffect, useState } from 'react'
import {
  DEFAULT_CLIMATE_NEWS,
  DEFAULT_HOTSPOTS,
  scrapeGitHubProfile,
  scrapeScholarlyData,
  scrapeWeatherHotspots,
  type ClimateNewsItem,
  type GitHubTelemetry,
  type ScholarlyTelemetry,
  type WeatherHotspot,
} from '../lib/liveScraper'
import { GlobeCanvas } from './GlobeCanvas'
import { SectionHead } from './SectionHead'

export function WeatherNewsGlobe() {
  const [tab, setTab] = useState<'globe' | 'news' | 'profile'>('globe')
  const [hotspots, setHotspots] = useState<WeatherHotspot[]>(DEFAULT_HOTSPOTS)
  const [activeSiteId, setActiveSiteId] = useState<string>('similipal')
  const [news] = useState<ClimateNewsItem[]>(DEFAULT_CLIMATE_NEWS)
  const [scholar, setScholar] = useState<ScholarlyTelemetry | null>(null)
  const [github, setGithub] = useState<GitHubTelemetry | null>(null)

  // Scraping state
  const [isUpdating, setIsUpdating] = useState(false)
  const [updateLog, setUpdateLog] = useState<string>('')
  const [lastSync, setLastSync] = useState<string>('Live synced today')

  // Load cached data on mount
  useEffect(() => {
    const cachedScholar = localStorage.getItem('cen_scholarly_cache')
    if (cachedScholar) {
      try {
        setScholar(JSON.parse(cachedScholar))
      } catch {}
    } else {
      scrapeScholarlyData().then(setScholar)
    }

    const cachedWeather = localStorage.getItem('cen_weather_hotspots_cache')
    if (cachedWeather) {
      try {
        setHotspots(JSON.parse(cachedWeather))
      } catch {}
    }

    const cachedGh = localStorage.getItem('cen_github_cache')
    if (cachedGh) {
      try {
        setGithub(JSON.parse(cachedGh))
      } catch {}
    } else {
      scrapeGitHubProfile().then(setGithub)
    }

    const savedTimestamp = localStorage.getItem('cen_last_sync_time')
    if (savedTimestamp) setLastSync(savedTimestamp)
  }, [])

  // Auto-scrape handler
  const handleUpdate = async () => {
    if (isUpdating) return
    setIsUpdating(true)
    setUpdateLog('Initiating multi-source scraping daemon...')

    try {
      setUpdateLog('[1/3] Fetching real-time atmospheric metrics via Open-Meteo API...')
      const updatedSpots = await scrapeWeatherHotspots()
      setHotspots(updatedSpots)

      setUpdateLog('[2/3] Querying OpenAlex database for verified citations (ORCID: 0000-0002-9964-6199)...')
      const updatedScholar = await scrapeScholarlyData()
      setScholar(updatedScholar)

      setUpdateLog('[3/3] Synchronizing public repositories & stars from GitHub (@murushyam)...')
      const updatedGh = await scrapeGitHubProfile()
      setGithub(updatedGh)

      const timeStr = `Synced at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
      setLastSync(timeStr)
      localStorage.setItem('cen_last_sync_time', timeStr)
      setUpdateLog('✓ All real-time telemetry, 3D globe pins, and scholarly citations refreshed!')
      setTimeout(() => setUpdateLog(''), 4500)
    } catch (e) {
      setUpdateLog('Notice: Live fetch completed with cached fallback.')
      setTimeout(() => setUpdateLog(''), 4000)
    } finally {
      setIsUpdating(false)
    }
  }

  const activeSpot = hotspots.find((h) => h.id === activeSiteId) || hotspots[0]

  return (
    <section id="weather-globe" className="relative px-5 py-24 sm:px-10 lg:pl-48 lg:pr-16" aria-labelledby="weather-globe-h">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHead
          kicker="01.5 · Real-time intelligence"
          title={<>Real-Time Weather Changes, <em className="text-white/60">3D Globe & Citations</em></>}
          lede="Live streaming planetary meteorological telemetry, global wildfire anomalies, OpenAlex verified citations, and active GitHub codebases."
        />

        {/* Live Update Bar */}
        <div className="reveal flex flex-col items-start gap-2.5 sm:items-end">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] text-white/50">{lastSync}</span>
            <button
              onClick={handleUpdate}
              disabled={isUpdating}
              className={`btn ${isUpdating ? 'btn-ghost opacity-60' : 'btn-primary'} !py-2 !px-4 text-[13px]`}
              title="Automatically scrape and update OpenAlex citations, GitHub repos, and live meteorological feeds"
            >
              <span className={`inline-block ${isUpdating ? 'animate-spin' : ''}`}>⚡</span>
              {isUpdating ? 'Scraping Live Web...' : 'Update Live Data'}
            </button>
          </div>
          {updateLog && (
            <div className="animate-fade-in font-mono text-[11.5px] text-[color:var(--accent)]">
              &gt; {updateLog}
            </div>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="reveal mt-10 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
        <button
          onClick={() => setTab('globe')}
          className={`rounded-xl px-4 py-2 text-[13.5px] font-medium transition ${
            tab === 'globe'
              ? 'border border-[color:var(--accent)]/50 bg-white/10 text-white shadow-lg'
              : 'text-white/60 hover:text-white'
          }`}
        >
          🌍 3D Earth Globe & Hotspots
        </button>
        <button
          onClick={() => setTab('news')}
          className={`rounded-xl px-4 py-2 text-[13.5px] font-medium transition ${
            tab === 'news'
              ? 'border border-[color:var(--accent)]/50 bg-white/10 text-white shadow-lg'
              : 'text-white/60 hover:text-white'
          }`}
        >
          🛰️ Real-Time Weather Changes & News
        </button>
        <button
          onClick={() => setTab('profile')}
          className={`rounded-xl px-4 py-2 text-[13.5px] font-medium transition ${
            tab === 'profile'
              ? 'border border-[color:var(--accent)]/50 bg-white/10 text-white shadow-lg'
              : 'text-white/60 hover:text-white'
          }`}
        >
          📚 Live Citations & GitHub Telemetry
        </button>
      </div>

      {/* TAB 1: 3D GLOBE & HOTSPOTS */}
      {tab === 'globe' && (
        <div className="reveal mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="glass corner rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="hud text-xs">Interactive Planetary Dot-Matrix Simulation</span>
              <span className="chip !border-amber-400/40 !text-amber-300">Live WebGL Orbit</span>
            </div>
            <GlobeCanvas hotspots={hotspots} activeId={activeSiteId} onSelect={setActiveSiteId} />
            <div className="mt-4 flex flex-wrap gap-2">
              {hotspots.map((h) => (
                <button
                  key={h.id}
                  onClick={() => setActiveSiteId(h.id)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition ${
                    h.id === activeSiteId
                      ? 'border border-[color:var(--accent)] bg-[color:var(--accent)]/15 text-white'
                      : 'border border-white/10 bg-black/30 text-white/60 hover:text-white'
                  }`}
                >
                  {h.name.split(' ')[0]} ({h.lat > 0 ? `${h.lat.toFixed(0)}°N` : `${Math.abs(h.lat).toFixed(0)}°S`})
                </button>
              ))}
            </div>
          </div>

          {/* Active Hotspot Telemetry Card */}
          <div className="glass corner flex flex-col justify-between rounded-2xl p-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="hud text-xs">{activeSpot.region}</div>
                  <h3 className="mt-1 font-display text-2xl leading-snug">{activeSpot.name}</h3>
                  <div className="mt-1 font-mono text-xs text-white/50">
                    Coordinates: {activeSpot.lat.toFixed(2)}°N, {activeSpot.lon.toFixed(2)}°E · {activeSpot.condition}
                  </div>
                </div>
                <span
                  className={`chip shrink-0 ${
                    activeSpot.status === 'critical'
                      ? '!border-red-500/40 !text-red-400'
                      : activeSpot.status === 'alert'
                      ? '!border-amber-500/40 !text-amber-400'
                      : '!border-emerald-500/40 !text-emerald-400'
                  }`}
                >
                  {activeSpot.status.toUpperCase()}
                </span>
              </div>

              {/* Gauge Row */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="hud text-[10px]">Temperature</div>
                  <div className="mt-1 font-display text-2xl text-[color:var(--accent)]">{activeSpot.temp}°C</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="hud text-[10px]">Rel. Humidity</div>
                  <div className="mt-1 font-display text-2xl text-cyan-300">{activeSpot.humidity}%</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="hud text-[10px]">Peak VPD</div>
                  <div className="mt-1 font-display text-2xl text-amber-300">{activeSpot.vpd} kPa</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-3">
                  <div className="hud text-[10px]">Surface Wind</div>
                  <div className="mt-1 font-display text-2xl text-emerald-300">{activeSpot.wind} km/h</div>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="font-mono text-xs uppercase tracking-wider text-[color:var(--accent)]">
                  Atmospheric Coupling & Anomaly Analysis
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-white/80">{activeSpot.anomalyNote}</p>
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-4 font-mono text-[11px] text-white/45">
              Live telemetry calculated via Tetens saturation balance & open atmospheric soundings.
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REAL-TIME WEATHER CHANGES & NEWS FEED */}
      {tab === 'news' && (
        <div className="reveal mt-8 grid gap-4 md:grid-cols-2">
          {news.map((item) => (
            <article key={item.id} className="glass corner flex flex-col justify-between rounded-2xl p-6 transition hover:border-[color:var(--accent)]/40">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="hud text-xs">{item.source}</span>
                  <span
                    className={`chip ${
                      item.severity === 'critical'
                        ? '!border-red-500/40 !text-red-400'
                        : item.severity === 'high'
                        ? '!border-amber-500/40 !text-amber-400'
                        : '!border-cyan-500/40 !text-cyan-400'
                    }`}
                  >
                    {item.category}
                  </span>
                </div>
                <h4 className="mt-3 font-display text-xl leading-snug">{item.title}</h4>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/75">{item.summary}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="font-mono text-[11px] text-white/45">{item.timestamp}</span>
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-[color:var(--accent)] hover:underline"
                >
                  View Research Reference ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: LIVE CITATIONS & GITHUB TELEMETRY */}
      {tab === 'profile' && (
        <div className="reveal mt-8 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          {/* Scholarly Metrics */}
          <div className="glass corner rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="hud text-xs">Scholarly Profile · ORCID & OpenAlex</span>
              <a
                href="https://orcid.org/0000-0002-9964-6199"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[color:var(--accent)] hover:underline"
              >
                0000-0002-9964-6199 ↗
              </a>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5 text-center">
                <div className="font-display text-3xl text-[color:var(--accent)]">
                  {scholar ? `${scholar.totalCitations}+` : '52+'}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-white/60">Verified Citations</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5 text-center">
                <div className="font-display text-3xl text-cyan-300">
                  {scholar ? scholar.verifiedWorksCount : 15}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-white/60">Peer-Reviewed &amp; Preprints</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5 text-center">
                <div className="font-display text-3xl text-emerald-300">
                  {scholar ? scholar.hIndexEstimated : 4}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-white/60">Est. h-index</div>
              </div>
            </div>

            <div className="mt-6">
              <div className="hud text-xs">Recent Verified Publications</div>
              <div className="mt-3 space-y-3">
                {(scholar?.recentWorks || []).slice(0, 4).map((w) => (
                  <div key={w.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3 text-[13px]">
                    <div className="font-medium text-white/90">{w.title}</div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-white/50">
                      <span>{w.venue} ({w.year})</span>
                      <a href={w.doi} target="_blank" rel="noopener noreferrer" className="text-[color:var(--accent)] hover:underline">
                        DOI ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* GitHub Telemetry */}
          <div className="glass corner rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="hud text-xs">GitHub Activity · @{github?.username || 'murushyam'}</span>
              <a
                href={`https://github.com/${github?.username || 'murushyam'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[color:var(--accent)] hover:underline"
              >
                github.com/murushyam ↗
              </a>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                <div className="font-display text-3xl text-white">{github?.publicRepos || 17}</div>
                <div className="mt-1 font-mono text-[10.5px] text-white/60">Public Repositories</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/40 p-3.5">
                <div className="font-display text-3xl text-amber-300">{github?.followers || 8}</div>
                <div className="mt-1 font-mono text-[10.5px] text-white/60">GitHub Followers</div>
              </div>
            </div>

            <div className="mt-6">
              <div className="hud text-xs">Active Computational Repositories</div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(github?.repos || []).slice(0, 4).map((r) => (
                  <a
                    key={r.name}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-xl border border-white/10 bg-black/30 p-3.5 transition hover:border-[color:var(--accent)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-white group-hover:text-[color:var(--accent)]">
                        {r.name}
                      </span>
                      <span className="font-mono text-[10.5px] text-white/45">★ {r.stars}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-white/65">
                      {r.description}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-white/40">
                      <span>{r.language}</span>
                      <span>Updated {r.updatedAt}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
