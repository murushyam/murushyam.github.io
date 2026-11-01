/**
 * Live meteorological data layer (Open-Meteo forecast, marine & air-quality APIs — free, keyless, CORS-enabled).
 *
 *  fetchGrid   – a cols×rows lattice over the map view, hourly for −24 h … +72 h, used by the
 *                Windy-style flow/heat layer (wind, waves, temperature, rain, humidity).
 *  fetchPoint  – full hourly profile for one location → analytics dashboard.
 *  fetchSites  – current conditions + 24 h change for the research sites.
 */

export type Site = { id: string; name: string; region: string; lat: number; lon: number; biome: string }

export const SITES: Site[] = [
  { id: 'chennai', name: 'Chennai coast', region: 'Bay of Bengal, Tamil Nadu', lat: 13.09, lon: 80.274, biome: 'Coastal / marine boundary layer' },
  { id: 'similipal', name: 'Similipal Biosphere Reserve', region: 'Mayurbhanj, Odisha', lat: 21.86, lon: 86.34, biome: 'Tropical moist deciduous' },
  { id: 'rourkela', name: 'NIT Rourkela', region: 'Sundargarh, Odisha', lat: 22.25, lon: 84.9, biome: 'Home institution' },
  { id: 'bandhavgarh', name: 'Bandhavgarh National Park', region: 'Umaria, Madhya Pradesh', lat: 23.7, lon: 81.03, biome: 'Tropical dry deciduous' },
  { id: 'uttarakhand', name: 'Garhwal Himalaya', region: 'Uttarakhand', lat: 30.34, lon: 78.4, biome: 'Subtropical conifer (2022 burn scars)' },
  { id: 'california', name: 'Sierra Nevada foothills', region: 'California, USA', lat: 37.77, lon: -119.5, biome: 'Chaparral & mixed conifer' },
  { id: 'peloponnese', name: 'Peloponnese', region: 'Southern Greece', lat: 37.5, lon: 22.0, biome: 'Mediterranean sclerophyll' },
  { id: 'amazon', name: 'Eastern Amazon', region: 'Pará, Brazil', lat: -3.46, lon: -52.21, biome: 'Tropical rainforest edge' },
]

const FORECAST = 'https://api.open-meteo.com/v1/forecast'
const MARINE = 'https://marine-api.open-meteo.com/v1/marine'
const AIR = 'https://air-quality-api.open-meteo.com/v1/air-quality'

type Num = number | null
type OMHourly = Record<string, Num[] | string[]> & { time: string[] }
type OMResp = { latitude: number; longitude: number; elevation?: number; timezone?: string; utc_offset_seconds?: number; hourly: OMHourly }

async function om(base: string, lats: number[], lons: number[], params: string, signal?: AbortSignal): Promise<OMResp[]> {
  const url = `${base}?latitude=${lats.map((v) => v.toFixed(3)).join(',')}&longitude=${lons.map((v) => v.toFixed(3)).join(',')}&${params}`
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`)
  const j = await r.json()
  return Array.isArray(j) ? j : [j]
}

const wrapLon = (l: number) => ((((l + 180) % 360) + 360) % 360) - 180
const n = (v: Num | undefined) => (v === null || v === undefined ? NaN : v)
const parseUtc = (s: string) => Date.parse(s + 'Z')

/* ───────────────────────── grid ───────────────────────── */

export type FieldKey = 'temp' | 'rh' | 'precip' | 'wind_u' | 'wind_v' | 'wave_h' | 'wave_u' | 'wave_v'

export type Grid = {
  west: number
  south: number
  east: number
  north: number
  cols: number
  rows: number
  times: number[] // epoch ms (UTC)
  nowIndex: number // fractional index of "now"
  fields: Record<FieldKey, Float32Array> // [t * N + j * cols + i]
  hasWaves: boolean
  fetchedAt: number
}

const gridCache = new Map<string, Grid>()

export async function fetchGrid(
  b: { west: number; south: number; east: number; north: number },
  cols: number,
  rows: number,
  signal?: AbortSignal,
): Promise<Grid> {
  const key = [b.west, b.south, b.east, b.north].map((v) => v.toFixed(2)).join('|') + `|${cols}x${rows}`
  const hit = gridCache.get(key)
  if (hit && Date.now() - hit.fetchedAt < 20 * 60_000) return hit

  const lats: number[] = []
  const lons: number[] = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      lats.push(b.south + ((b.north - b.south) * j) / (rows - 1))
      lons.push(wrapLon(b.west + ((b.east - b.west) * i) / (cols - 1)))
    }
  const common = 'past_days=1&forecast_days=3&timezone=GMT'
  const [atm, sea] = await Promise.allSettled([
    om(FORECAST, lats, lons, `hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&${common}`, signal),
    om(MARINE, lats, lons, `hourly=wave_height,wave_direction&${common}`, signal),
  ])
  if (atm.status === 'rejected') throw atm.reason
  const A = atm.value
  const times = A[0].hourly.time.map(parseUtc)
  const T = times.length
  const N = cols * rows
  const mk = () => new Float32Array(T * N).fill(NaN)
  const f: Record<FieldKey, Float32Array> = {
    temp: mk(), rh: mk(), precip: mk(), wind_u: mk(), wind_v: mk(), wave_h: mk(), wave_u: mk(), wave_v: mk(),
  }
  const D2R = Math.PI / 180
  for (let p = 0; p < N; p++) {
    const h = A[p]?.hourly
    if (!h) continue
    const tt = h.temperature_2m as Num[]
    const rh = h.relative_humidity_2m as Num[]
    const pr = h.precipitation as Num[]
    const ws = h.wind_speed_10m as Num[]
    const wd = h.wind_direction_10m as Num[]
    for (let t = 0; t < T; t++) {
      const k = t * N + p
      f.temp[k] = n(tt[t])
      f.rh[k] = n(rh[t])
      f.precip[k] = n(pr[t])
      const s = n(ws[t])
      const d = n(wd[t]) * D2R // meteorological "from" direction → flow vector points the other way
      f.wind_u[k] = -s * Math.sin(d)
      f.wind_v[k] = -s * Math.cos(d)
    }
  }
  let hasWaves = false
  if (sea.status === 'fulfilled') {
    const S = sea.value
    const off = Math.round((parseUtc(S[0].hourly.time[0]) - times[0]) / 3_600_000)
    for (let p = 0; p < N; p++) {
      const h = S[p]?.hourly
      if (!h) continue
      const wh = h.wave_height as Num[]
      const wdir = h.wave_direction as Num[]
      for (let t = 0; t < wh.length; t++) {
        const ti = t + off
        if (ti < 0 || ti >= T) continue
        const hgt = n(wh[t])
        if (!Number.isFinite(hgt)) continue
        hasWaves = true
        const k = ti * N + p
        const d = n(wdir[t]) * D2R
        f.wave_h[k] = hgt
        f.wave_u[k] = -hgt * Math.sin(d)
        f.wave_v[k] = -hgt * Math.cos(d)
      }
    }
  }
  const nowIndex = Math.min(T - 1, Math.max(0, (Date.now() - times[0]) / 3_600_000))
  const g: Grid = { ...b, cols, rows, times, nowIndex, fields: f, hasWaves, fetchedAt: Date.now() }
  gridCache.set(key, g)
  return g
}

/** NaN-aware bilinear sample of field `k` at fractional grid coords (gx, gy) and time t. */
export function sampleGrid(g: Grid, k: FieldKey, gx: number, gy: number, t: number): number {
  if (gx < 0 || gy < 0 || gx > g.cols - 1 || gy > g.rows - 1) return NaN
  const N = g.cols * g.rows
  const T = g.times.length
  const t0 = Math.max(0, Math.min(T - 1, Math.floor(t)))
  const t1 = Math.min(T - 1, t0 + 1)
  const ft = Math.max(0, Math.min(1, t - t0))
  const i0 = Math.min(g.cols - 2, Math.floor(gx))
  const j0 = Math.min(g.rows - 2, Math.floor(gy))
  const fx = gx - i0
  const fy = gy - j0
  const a = g.fields[k]
  let s = 0
  let w = 0
  const add = (i: number, j: number, wt: number) => {
    if (wt <= 0) return
    const p = j * g.cols + i
    const v0 = a[t0 * N + p]
    const v1 = a[t1 * N + p]
    const v = v0 + (v1 - v0) * ft
    if (Number.isFinite(v)) {
      s += v * wt
      w += wt
    }
  }
  add(i0, j0, (1 - fx) * (1 - fy))
  add(i0 + 1, j0, fx * (1 - fy))
  add(i0, j0 + 1, (1 - fx) * fy)
  add(i0 + 1, j0 + 1, fx * fy)
  return w > 0.35 ? s / w : NaN
}

/* ───────────────────────── point analytics ───────────────────────── */

export type PointSeries = {
  lat: number
  lon: number
  elevation: number
  timezone: string
  utcOffset: number // seconds
  time: number[] // epoch ms
  nowIndex: number
  temp: number[]
  dew: number[]
  rh: number[]
  vpd: number[]
  precip: number[]
  precipProb: number[]
  wind: number[]
  gust: number[]
  windDir: number[]
  pressure: number[]
  cloud: number[]
  radiation: number[]
  soil: number[]
  waveH: number[]
  wavePeriod: number[]
  sst: number[]
  pm25: number[]
  aod: number[]
  ffwi: number[]
  hdw: number[]
  hasMarine: boolean
  hasAir: boolean
}

/** Fosberg Fire Weather Index (T °C, RH %, wind m/s) → 0–100. */
export function fosberg(tC: number, rh: number, ws: number) {
  if (![tC, rh, ws].every(Number.isFinite)) return NaN
  const T = tC * 1.8 + 32
  const H = rh
  const U = ws * 2.23694
  const m = H < 10 ? 0.03229 + 0.281073 * H - 0.000578 * H * T
    : H <= 50 ? 2.22749 + 0.160107 * H - 0.01478 * T
      : 21.0606 + 0.005565 * H * H - 0.00035 * H * T - 0.483199 * H
  const x = Math.max(0, m) / 30
  const eta = 1 - 2 * x + 1.5 * x * x - 0.5 * x * x * x
  return Math.min(100, Math.max(0, (eta * Math.sqrt(1 + U * U)) / 0.3002))
}

const pointCache = new Map<string, { at: number; data: PointSeries }>()

export async function fetchPoint(lat: number, lon: number, signal?: AbortSignal): Promise<PointSeries> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`
  const hit = pointCache.get(key)
  if (hit && Date.now() - hit.at < 15 * 60_000) return hit.data
  const L = [lat]
  const O = [wrapLon(lon)]
  // timezone=auto → local wall-clock strings + utc_offset_seconds; converted back to true epoch below
  const common = 'past_days=2&forecast_days=6&timezone=auto'
  const [atm, sea, air] = await Promise.allSettled([
    om(FORECAST, L, O,
      'hourly=temperature_2m,dew_point_2m,relative_humidity_2m,vapour_pressure_deficit,precipitation,precipitation_probability,' +
      'wind_speed_10m,wind_gusts_10m,wind_direction_10m,pressure_msl,cloud_cover,shortwave_radiation,soil_moisture_0_to_1cm' +
      `&wind_speed_unit=ms&${common}`, signal),
    om(MARINE, L, O, `hourly=wave_height,wave_period,sea_surface_temperature&${common}`, signal),
    om(AIR, L, O, `hourly=pm2_5,aerosol_optical_depth&${common}`, signal),
  ])
  if (atm.status === 'rejected') throw atm.reason
  const a = atm.value[0]
  const h = a.hourly
  const epoch = (r: OMResp, s: string) => parseUtc(s) - (r.utc_offset_seconds ?? 0) * 1000
  const time = h.time.map((s) => epoch(a, s))
  const idx = new Map(time.map((t, i) => [t, i]))
  const col = (k: string) => (h[k] as Num[] | undefined)?.map(n) ?? time.map(() => NaN)
  const align = (r: PromiseSettledResult<OMResp[]>, k: string) => {
    const out = time.map(() => NaN)
    if (r.status !== 'fulfilled') return out
    const rr = r.value[0]
    const hh = rr.hourly
    hh.time.forEach((s, i) => {
      const j = idx.get(epoch(rr, s))
      if (j !== undefined) out[j] = n((hh[k] as Num[])[i])
    })
    return out
  }
  const temp = col('temperature_2m')
  const rh = col('relative_humidity_2m')
  const vpd = col('vapour_pressure_deficit')
  const wind = col('wind_speed_10m')
  const waveH = align(sea, 'wave_height')
  const pm25 = align(air, 'pm2_5')
  const data: PointSeries = {
    lat, lon,
    elevation: a.elevation ?? NaN,
    timezone: a.timezone ?? 'GMT',
    utcOffset: a.utc_offset_seconds ?? 0,
    time,
    nowIndex: Math.min(time.length - 1, Math.max(0, Math.floor((Date.now() - time[0]) / 3_600_000))),
    temp,
    dew: col('dew_point_2m'),
    rh,
    vpd,
    precip: col('precipitation'),
    precipProb: col('precipitation_probability'),
    wind,
    gust: col('wind_gusts_10m'),
    windDir: col('wind_direction_10m'),
    pressure: col('pressure_msl'),
    cloud: col('cloud_cover'),
    radiation: col('shortwave_radiation'),
    soil: col('soil_moisture_0_to_1cm'),
    waveH,
    wavePeriod: align(sea, 'wave_period'),
    sst: align(sea, 'sea_surface_temperature'),
    pm25,
    aod: align(air, 'aerosol_optical_depth'),
    ffwi: temp.map((t, i) => fosberg(t, rh[i], wind[i])),
    hdw: vpd.map((v, i) => v * 10 * wind[i]), // surface Hot-Dry-Windy proxy: VPD (hPa) × wind (m/s)
    hasMarine: waveH.some(Number.isFinite),
    hasAir: pm25.some(Number.isFinite),
  }
  pointCache.set(key, { at: Date.now(), data })
  return data
}

/* ───────────────────────── research sites ───────────────────────── */

export type SiteNow = Site & {
  temp: number
  rh: number
  wind: number
  vpd: number
  precip24: number
  dTemp24: number // now − 24 h ago
  dRh24: number
  dWind24: number
  maxTempNext24: number
  ffwi: number
  spark: number[] // temperature −24 h … +24 h
  sparkNow: number
}

export async function fetchSites(signal?: AbortSignal): Promise<SiteNow[]> {
  const R = await om(
    FORECAST,
    SITES.map((s) => s.lat),
    SITES.map((s) => s.lon),
    'hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,vapour_pressure_deficit&wind_speed_unit=ms&past_days=1&forecast_days=2&timezone=GMT',
    signal,
  )
  return SITES.map((s, i) => {
    const h = R[i].hourly
    const time = h.time.map(parseUtc)
    const k = Math.min(time.length - 1, Math.max(24, Math.floor((Date.now() - time[0]) / 3_600_000)))
    const T = (h.temperature_2m as Num[]).map(n)
    const RH = (h.relative_humidity_2m as Num[]).map(n)
    const W = (h.wind_speed_10m as Num[]).map(n)
    const P = (h.precipitation as Num[]).map(n)
    const V = (h.vapour_pressure_deficit as Num[]).map(n)
    const sum = (a: number[]) => a.reduce((x, y) => x + (Number.isFinite(y) ? y : 0), 0)
    const spark = T.slice(k - 24, k + 25)
    return {
      ...s,
      temp: T[k], rh: RH[k], wind: W[k], vpd: V[k],
      precip24: sum(P.slice(k - 24, k)),
      dTemp24: T[k] - T[k - 24],
      dRh24: RH[k] - RH[k - 24],
      dWind24: W[k] - W[k - 24],
      maxTempNext24: Math.max(...T.slice(k, k + 24).filter(Number.isFinite)),
      ffwi: fosberg(T[k], RH[k], W[k]),
      spark,
      sparkNow: 24,
    }
  })
}

/* ───────────────────────── geocoding ───────────────────────── */

export type Place = { name: string; admin?: string; country?: string; lat: number; lon: number }

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  if (q.trim().length < 2) return []
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`, { signal })
  if (!r.ok) return []
  const j = await r.json()
  return (j.results ?? []).map((p: any) => ({ name: p.name, admin: p.admin1, country: p.country, lat: p.latitude, lon: p.longitude }))
}

/* ───────────────────────── helpers ───────────────────────── */

export const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
export const compass = (deg: number) => (Number.isFinite(deg) ? COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16] : '—')
/** flow vector (towards) → meteorological "from" bearing */
export const fromBearing = (u: number, v: number) => ((Math.atan2(-u, -v) * 180) / Math.PI + 360) % 360
export const fmt = (v: number, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '—')
