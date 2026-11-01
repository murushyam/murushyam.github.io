import { useEffect, useMemo, useState } from 'react'
import { compass, fetchPoint, fmt, PointSeries, SiteNow } from '../../lib/weather'
import { SERIES, Sparkline, TimeChart } from './Charts'
import type { Pick } from './WeatherMap'

const Tile = ({ k, v, unit, sub, tone }: { k: string; v: string; unit?: string; sub?: string; tone?: 'warn' | 'crit' | 'ok' }) => (
  <div className="rounded-xl border border-white/10 bg-black/35 p-3">
    <div className="hud !text-[9.5px]">{k}</div>
    <div className="mt-1 flex items-baseline gap-1">
      <span className="font-display text-[28px] leading-none text-white">{v}</span>
      {unit && <span className="font-mono text-[11px] text-white/50">{unit}</span>}
    </div>
    {sub && (
      <div className="mt-1 flex items-center gap-1.5 font-mono text-[10.5px] text-white/55">
        {tone && <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${tone === 'crit' ? 'bg-[#d03b3b]' : tone === 'warn' ? 'bg-[#fab219]' : 'bg-[#0ca30c]'}`} />}
        {sub}
      </div>
    )}
  </div>
)

const ffwiClass = (v: number): [string, 'ok' | 'warn' | 'crit'] =>
  !Number.isFinite(v) ? ['—', 'ok'] : v >= 50 ? ['Extreme', 'crit'] : v >= 30 ? ['High', 'warn'] : v >= 15 ? ['Moderate', 'warn'] : ['Low', 'ok']
const pmClass = (v: number): [string, 'ok' | 'warn' | 'crit'] =>
  !Number.isFinite(v) ? ['—', 'ok'] : v > 55 ? ['Unhealthy', 'crit'] : v > 35 ? ['Poor', 'warn'] : v > 15 ? ['Moderate', 'warn'] : ['Good', 'ok']

export function LocationDashboard({ pick }: { pick: Pick }) {
  const [data, setData] = useState<PointSeries | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [hover, setHover] = useState<number | null>(null)

  useEffect(() => {
    const c = new AbortController()
    setErr(null)
    fetchPoint(pick.lat, pick.lon, c.signal)
      .then(setData)
      .catch((e) => e?.name !== 'AbortError' && setErr('Could not load the forecast for this location.'))
    return () => c.abort()
  }, [pick.lat, pick.lon])

  const daily = useMemo(() => {
    if (!data) return []
    const off = data.utcOffset * 1000
    const groups = new Map<string, number[]>()
    data.time.forEach((ms, i) => {
      if (i < data.nowIndex - (new Date(ms + off).getUTCHours())) return
      const k = new Date(ms + off).toISOString().slice(0, 10)
      if (!groups.has(k)) groups.set(k, [])
      groups.get(k)!.push(i)
    })
    const pick = (a: number[], idx: number[]) => idx.map((i) => a[i]).filter(Number.isFinite)
    const mx = (a: number[]) => (a.length ? Math.max(...a) : NaN)
    const mn = (a: number[]) => (a.length ? Math.min(...a) : NaN)
    return [...groups.entries()]
      .filter(([, idx]) => idx.length >= 12)
      .slice(0, 6)
      .map(([day, idx]) => ({
        day,
        tmin: mn(pick(data.temp, idx)),
        tmax: mx(pick(data.temp, idx)),
        rain: pick(data.precip, idx).reduce((a, b) => a + b, 0),
        gust: mx(pick(data.gust, idx)),
        wave: mx(pick(data.waveH, idx)),
        vpd: mx(pick(data.vpd, idx)),
        ffwi: mx(pick(data.ffwi, idx)),
      }))
  }, [data])

  const k = data?.nowIndex ?? 0
  const at = (a: number[] | undefined) => (a ? a[k] : NaN)
  const d24 = (a: number[] | undefined) => (a ? a[k] - a[k - 24] : NaN)
  const sign = (v: number, d = 1) => (Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(d)}` : '—')
  const [ffwiTxt, ffwiTone] = ffwiClass(at(data?.ffwi))
  const [pmTxt, pmTone] = pmClass(at(data?.pm25))
  const tz = data ? `UTC${data.utcOffset >= 0 ? '+' : '−'}${Math.floor(Math.abs(data.utcOffset) / 3600)}${Math.abs(data.utcOffset) % 3600 ? ':' + String((Math.abs(data.utcOffset) % 3600) / 60).padStart(2, '0') : ''}` : ''
  const common = data ? { time: data.time, nowIndex: data.nowIndex, hover, setHover, utcOffset: data.utcOffset } : null

  return (
    <div className="glass corner rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="hud !text-[10px]">Location analytics · hourly, −48 h → +6 days</div>
          <h3 className="mt-1 truncate font-display text-[28px] leading-tight">{pick.label}</h3>
          <div className="font-mono text-[11px] text-white/50">
            {pick.lat.toFixed(3)}°, {pick.lon.toFixed(3)}°{data && Number.isFinite(data.elevation) ? ` · ${data.elevation.toFixed(0)} m a.s.l.` : ''}{tz && ` · times in local ${tz}`}
          </div>
        </div>
        <div className="font-mono text-[10.5px] text-white/40">Open-Meteo (ECMWF/GFS/ICON blend) · CAMS · marine</div>
      </div>

      {err && <p className="mt-6 font-mono text-[12px] text-[#ff8a7a]">{err}</p>}
      {!data && !err && <div className="mt-6 h-[420px] animate-pulse rounded-xl bg-white/[0.03]" />}

      {data && common && (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
            <Tile k="Air temperature" v={fmt(at(data.temp))} unit="°C" sub={`${sign(d24(data.temp))} °C vs 24 h ago`} />
            <Tile k="Humidity · VPD" v={fmt(at(data.rh), 0)} unit="%" sub={`VPD ${fmt(at(data.vpd), 2)} kPa`} />
            <Tile k="Wind · gust" v={fmt(at(data.wind))} unit="m/s" sub={`gust ${fmt(at(data.gust))} · from ${compass(at(data.windDir))}`} />
            {data.hasMarine ? (
              <Tile k="Significant waves" v={fmt(at(data.waveH), 2)} unit="m" sub={`period ${fmt(at(data.wavePeriod))} s · SST ${fmt(at(data.sst))} °C`} />
            ) : (
              <Tile k="Pressure (MSL)" v={fmt(at(data.pressure), 0)} unit="hPa" sub={`${sign(d24(data.pressure))} hPa / 24 h`} />
            )}
            <Tile k="Fire weather (FFWI)" v={fmt(at(data.ffwi), 0)} unit="/100" sub={ffwiTxt} tone={ffwiTone} />
            <Tile k="PM₂.₅" v={fmt(at(data.pm25), 0)} unit="µg/m³" sub={data.hasAir ? `${pmTxt} · AOD ${fmt(at(data.aod), 2)}` : 'n/a'} tone={data.hasAir ? pmTone : undefined} />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 lg:grid-cols-2 [&>*]:min-w-0">
            <TimeChart {...common} title="Temperature & dew point" unit="°C" series={[
              { name: 'Air', values: data.temp, color: SERIES[0] },
              { name: 'Dew point', values: data.dew, color: SERIES[1] },
            ]} />
            <TimeChart {...common} title="Wind speed & gusts" unit="m/s" zeroBase series={[
              { name: 'Mean', values: data.wind, color: SERIES[0] },
              { name: 'Gust', values: data.gust, color: SERIES[1] },
            ]} />
            <TimeChart {...common} title="Precipitation" unit="mm/h" zeroBase series={[{ name: 'Rain', values: data.precip, color: SERIES[0], kind: 'bar' }]} />
            {data.hasMarine ? (
              <TimeChart {...common} title="Significant wave height" unit="m" digits={2} zeroBase series={[{ name: 'Waves', values: data.waveH, color: SERIES[0] }]} />
            ) : (
              <TimeChart {...common} title="Vapour-pressure deficit" unit="kPa" digits={2} zeroBase series={[{ name: 'VPD', values: data.vpd, color: SERIES[0] }]} />
            )}
            <TimeChart {...common} title="Fosberg fire-weather index" unit="0–100" digits={0} zeroBase series={[{ name: 'FFWI', values: data.ffwi, color: SERIES[0] }]} />
            {data.hasAir ? (
              <TimeChart {...common} title="Fine particulate matter (PM₂.₅)" unit="µg/m³" digits={0} zeroBase series={[{ name: 'PM₂.₅', values: data.pm25, color: SERIES[0] }]} />
            ) : (
              <TimeChart {...common} title="Solar radiation" unit="W/m²" digits={0} zeroBase series={[{ name: 'Shortwave', values: data.radiation, color: SERIES[0] }]} />
            )}
          </div>

          <div className="mt-7 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse font-mono text-[11.5px]">
              <caption className="hud mb-2 text-left !text-[10px]">Daily outlook</caption>
              <thead>
                <tr className="text-left text-white/45">
                  {['Day', 'T min', 'T max', 'Rain', 'Max gust', data.hasMarine ? 'Max waves' : 'Max VPD', 'Peak FFWI'].map((h) => (
                    <th key={h} className="border-b border-white/10 py-1.5 pr-3 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {daily.map((d) => {
                  const [, tone] = ffwiClass(d.ffwi)
                  return (
                    <tr key={d.day} className="text-white/85">
                      <td className="border-b border-white/5 py-1.5 pr-3">{new Date(d.day + 'T12:00Z').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                      <td className="border-b border-white/5 py-1.5 pr-3">{fmt(d.tmin)} °C</td>
                      <td className="border-b border-white/5 py-1.5 pr-3">{fmt(d.tmax)} °C</td>
                      <td className="border-b border-white/5 py-1.5 pr-3">{fmt(d.rain)} mm</td>
                      <td className="border-b border-white/5 py-1.5 pr-3">{fmt(d.gust)} m/s</td>
                      <td className="border-b border-white/5 py-1.5 pr-3">{data.hasMarine ? `${fmt(d.wave, 2)} m` : `${fmt(d.vpd, 2)} kPa`}</td>
                      <td className="border-b border-white/5 py-1.5 pr-3">
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${tone === 'crit' ? 'bg-[#d03b3b]' : tone === 'warn' ? 'bg-[#fab219]' : 'bg-[#0ca30c]'}`} />
                          {fmt(d.ffwi, 0)} · {ffwiClass(d.ffwi)[0]}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 font-mono text-[10px] leading-relaxed text-white/40">
              FFWI = Fosberg (1978) index from surface T, RH and wind — a screening indicator, not an operational danger rating. Model forecasts, not observations.
            </p>
          </div>
        </>
      )}
    </div>
  )
}

/** Research-site board: what changed in the last 24 h, live. */
export function SiteChanges({ sites, error, activeId, onSelect }: { sites: SiteNow[] | null; error: string | null; activeId?: string; onSelect: (s: SiteNow) => void }) {
  const arrow = (v: number, d = 1, unit = '') =>
    Number.isFinite(v) ? (
      <span className={Math.abs(v) < 0.05 ? 'text-white/45' : v > 0 ? 'text-[#ec835a]' : 'text-[#86b6ef]'}>
        {v > 0 ? '▲' : v < 0 ? '▼' : '•'} {Math.abs(v).toFixed(d)}{unit}
      </span>
    ) : '—'
  return (
    <div className="glass corner rounded-2xl p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="hud !text-[10px]">Real-time weather changes · research sites</div>
          <h3 className="mt-1 font-display text-[24px] leading-tight">Last 24 hours, live</h3>
        </div>
        <span className="font-mono text-[10px] text-white/40">Δ = now − 24 h ago</span>
      </div>
      {error && <p className="mt-4 font-mono text-[12px] text-[#ff8a7a]">{error}</p>}
      {!sites && !error && <div className="mt-4 h-64 animate-pulse rounded-xl bg-white/[0.03]" />}
      {sites && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse font-mono text-[11.5px]">
            <thead>
              <tr className="text-left text-white/45">
                {['Site', 'T now', 'ΔT', 'RH', 'ΔRH', 'Wind', 'Rain 24 h', 'FFWI', 'T −24 h → +24 h'].map((h) => (
                  <th key={h} className="border-b border-white/10 py-1.5 pr-3 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => {
                const [label, tone] = ffwiClass(s.ffwi)
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelect(s)}
                    className={`cursor-pointer transition hover:bg-white/[0.04] ${s.id === activeId ? 'bg-[rgb(var(--accent-rgb)/0.08)]' : ''}`}
                  >
                    <td className="border-b border-white/5 py-2 pr-3">
                      <button className="text-left" onClick={() => onSelect(s)}>
                        <span className="block font-sans text-[13px] text-white/90">{s.name}</span>
                        <span className="block text-[10px] text-white/40">{s.region}</span>
                      </button>
                    </td>
                    <td className="border-b border-white/5 py-2 pr-3 text-white">{fmt(s.temp)} °C</td>
                    <td className="border-b border-white/5 py-2 pr-3">{arrow(s.dTemp24, 1, '°')}</td>
                    <td className="border-b border-white/5 py-2 pr-3 text-white/85">{fmt(s.rh, 0)}%</td>
                    <td className="border-b border-white/5 py-2 pr-3">{arrow(s.dRh24, 0, '%')}</td>
                    <td className="border-b border-white/5 py-2 pr-3 text-white/85">{fmt(s.wind)} m/s</td>
                    <td className="border-b border-white/5 py-2 pr-3 text-white/85">{fmt(s.precip24)} mm</td>
                    <td className="border-b border-white/5 py-2 pr-3">
                      <span className="inline-flex items-center gap-1.5 text-white/85">
                        <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${tone === 'crit' ? 'bg-[#d03b3b]' : tone === 'warn' ? 'bg-[#fab219]' : 'bg-[#0ca30c]'}`} />
                        {fmt(s.ffwi, 0)} {label}
                      </span>
                    </td>
                    <td className="border-b border-white/5 py-2 pr-3"><Sparkline values={s.spark} now={s.sparkNow} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
