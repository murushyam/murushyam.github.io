/**
 * Live climate / economy / disaster feed for the /?page=pulse page. Everything here is fetched
 * straight from the browser (each source allows cross-origin requests):
 *
 *   news       Google News + Guardian RSS through rss2json; data/news.json (GitHub Actions) as fallback
 *   disasters  GDACS (UN/EC alerts), USGS (earthquakes), Wikidata (death tolls for year / decade)
 */
import { readDataFile } from './live'

export type NewsItem = { title: string; link: string; source: string; date: string | null }
export type News = { fetchedAt: string; climate: NewsItem[]; economy: NewsItem[]; disaster: NewsItem[]; india?: NewsItem[] }
export type NewsKey = 'climate' | 'economy' | 'disaster' | 'india'

// keep in sync with FEEDS in scripts/update-data.mjs
const gnews = (q: string) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`
const FEEDS: Record<NewsKey, string[]> = {
  climate: [gnews('climate change OR global warming OR "extreme weather" when:3d'), 'https://www.theguardian.com/environment/climate-crisis/rss'],
  economy: [gnews('"climate finance" OR "disaster losses" OR "climate risk" OR "carbon market" OR "green economy" when:4d')],
  disaster: [gnews('flood OR cyclone OR earthquake OR wildfire OR heatwave OR landslide OR drought when:2d')],
  india: [gnews('India (climate OR heatwave OR flood OR cyclone OR monsoon OR drought OR earthquake OR landslide OR "air pollution") when:3d')],
}

export const loadNewsFile = () => readDataFile<News>('news.json')

async function rss(url: string): Promise<NewsItem[]> {
  const r = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`)
  const j = await r.json()
  if (j.status !== 'ok') throw new Error(j.message || 'feed unavailable')
  const guardian = url.includes('theguardian')
  return (j.items as any[]).map((i) => {
    let title: string = i.title ?? ''
    let source = guardian ? 'The Guardian' : ''
    const cut = title.lastIndexOf(' - ')
    if (!guardian && cut > 20) { source = title.slice(cut + 3); title = title.slice(0, cut) }
    const d = i.pubDate ? new Date(i.pubDate.replace(' ', 'T') + 'Z') : null
    return { title, link: i.link, source, date: d && !isNaN(+d) ? d.toISOString() : null }
  })
}

/** Live headlines for one category; merges with `prev` so a rate-limited feed keeps its old items. */
export async function fetchNewsLive(key: NewsKey, prev: NewsItem[] = []): Promise<NewsItem[]> {
  const got = await Promise.allSettled(FEEDS[key].map(rss))
  const fresh = got.flatMap((g) => (g.status === 'fulfilled' ? g.value : []))
  if (!fresh.length) throw new Error(got.find((g) => g.status === 'rejected')?.reason?.message ?? 'no items')
  const seen = new Set<string>()
  return [...fresh, ...prev]
    .filter((i) => { const k = i.title.toLowerCase().slice(0, 60); return seen.has(k) ? false : (seen.add(k), true) })
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, 40)
}

/* --------------------------------- disasters -------------------------------- */

export type Kind = 'earthquake' | 'cyclone' | 'flood' | 'drought' | 'wildfire' | 'volcano' | 'tsunami' | 'landslide' | 'other'
export type Disaster = {
  id: string
  kind: Kind
  title: string
  place: string
  date: string
  level: 'red' | 'orange' | 'yellow' | 'green' | 'info'
  badge: string
  detail?: string
  deaths?: number
  mag?: number
  lat?: number
  lon?: number
  score: number
  url: string
  source: 'GDACS' | 'USGS' | 'Wikidata'
}
export type Window = 'week' | 'month' | 'year' | 'decade'

const DAY = 86400000
const iso = (d: Date) => d.toISOString().slice(0, 10)
const LEVEL_W = { red: 4, orange: 3, yellow: 2, green: 1, info: 0 } as const

const GDACS_KIND: Record<string, Kind> = { EQ: 'earthquake', TC: 'cyclone', FL: 'flood', DR: 'drought', WF: 'wildfire', VO: 'volcano', TS: 'tsunami' }
function shortPlace(s: string) {
  const parts = s.split(',').map((x) => x.trim()).filter(Boolean)
  return parts.length > 3 ? `${parts.slice(0, 3).join(', ')} +${parts.length - 3} more` : parts.join(', ')
}

async function gdacs(days: number, onlyRed = false): Promise<Disaster[]> {
  const to = new Date(), from = new Date(Date.now() - days * DAY)
  const r = await fetch(`https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?fromdate=${iso(from)}&todate=${iso(to)}&alertlevel=red;orange`) // a lone "red" answers without CORS headers in some browsers
  if (!r.ok) throw new Error(`GDACS ${r.status}`)
  const j = await r.json()
  return (j.features as any[])
    .filter((f) => f.properties.eventtype !== 'EQ' && (!onlyRed || f.properties.alertlevel === 'Red')) // earthquakes come from USGS
    .map((f) => {
      const p = f.properties
      const level = String(p.alertlevel).toLowerCase() as Disaster['level']
      const kind = GDACS_KIND[p.eventtype] ?? 'other'
      const name = kind === 'drought' ? 'Drought' : String(p.name || p.description || p.eventtype).replace(/^(Tropical Cyclone|Flood|Forest fires?|Volcano)\s+(in\s+)?/i, '')
      return {
        id: `gdacs-${p.eventtype}-${p.eventid}`,
        ...(f.geometry?.type === 'Point' ? { lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] } : {}),
        kind,
        title: kind === 'drought' ? `Drought — ${shortPlace(p.country || '')}` : `${kind === 'cyclone' ? 'Cyclone' : kind === 'flood' ? 'Flood' : kind === 'wildfire' ? 'Wildfire' : kind === 'volcano' ? 'Volcano' : ''} ${name}`.trim(),
        place: shortPlace(p.country || ''),
        // long-running events (droughts, floods) are dated by their latest update, not their start
        date: p.todate || p.fromdate,
        level,
        badge: `${level[0].toUpperCase()}${level.slice(1)} alert`,
        detail: [p.severitydata?.severitytext, p.todate && p.todate.slice(0, 10) !== String(p.fromdate).slice(0, 10) ? `since ${new Date(p.fromdate).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}` : ''].filter(Boolean).join(' · '),
        score: LEVEL_W[level] * 10 + (kind === 'drought' ? -3 : 0),
        url: p.url?.report || 'https://www.gdacs.org/',
        source: 'GDACS' as const,
      }
    })
}

async function usgs(url: string): Promise<Disaster[]> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`USGS ${r.status}`)
  const j = await r.json()
  return (j.features as any[]).map((f) => {
    const p = f.properties
    const level = (p.alert as Disaster['level']) || (p.mag >= 7 ? 'orange' : p.mag >= 6 ? 'yellow' : 'info')
    return {
      id: `usgs-${f.id}`,
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
      kind: (p.tsunami ? 'tsunami' : 'earthquake') as Kind,
      title: `M ${p.mag.toFixed(1)} earthquake`,
      place: p.place ?? '',
      date: new Date(p.time).toISOString(),
      level,
      badge: `M ${p.mag.toFixed(1)}`,
      detail: [p.alert ? `PAGER ${p.alert}` : '', p.tsunami ? 'tsunami flag' : '', p.felt ? `${p.felt.toLocaleString()} felt reports` : ''].filter(Boolean).join(' · '),
      mag: p.mag,
      score: LEVEL_W[level] * 10 + (p.mag - 5) * 4,
      url: p.url,
      source: 'USGS' as const,
    }
  })
}

type WdRow = { id: string; title: string; deaths: number; date: string; type: string; country: string }
type WdFile = { fetchedAt: string; year?: WdRow[]; decade?: WdRow[]; india?: WdRow[] }

// keep in sync with wikidataQuery() in scripts/update-data.mjs
function wikidataQuery(days: number, limit: number, country?: string) {
  const from = new Date(Date.now() - days * DAY).toISOString().slice(0, 10)
  return `SELECT ?e ?eLabel (MAX(?d) AS ?deaths) (MIN(?date0) AS ?date) (SAMPLE(?tl) AS ?typeLabel) (SAMPLE(?cl) AS ?countryLabel) WHERE {
  hint:Query hint:optimizer "None" .
  { ?e wdt:P585 ?date0 } UNION { ?e wdt:P580 ?date0 }
  FILTER(?date0 >= "${from}T00:00:00Z"^^xsd:dateTime && ?date0 <= NOW())
  ?e wdt:P1120 ?d . FILTER(?d >= 10)
  ${country ? `?e wdt:P17 wd:${country} .` : ''}
  ?e wdt:P31 ?type .
  FILTER EXISTS { VALUES ?root { wd:Q8065 wd:Q7944 wd:Q8068 wd:Q8092 wd:Q169950 wd:Q8070 wd:Q167903 } ?type wdt:P279* ?root }
  OPTIONAL { ?e wdt:P17 ?country . ?country rdfs:label ?cl FILTER(LANG(?cl)="en") }
  OPTIONAL { ?type rdfs:label ?tl FILTER(LANG(?tl)="en") }
  ?e rdfs:label ?eLabel FILTER(LANG(?eLabel)="en")
} GROUP BY ?e ?eLabel ORDER BY DESC(?deaths) LIMIT ${limit}`
}

async function wikidataLive(days: number, limit: number, country?: string): Promise<WdRow[]> {
  const ctl = new AbortController()
  const t = setTimeout(() => ctl.abort(), 45000)
  try {
    const r = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(wikidataQuery(days, limit, country))}`, {
      headers: { Accept: 'application/sparql-results+json' },
      signal: ctl.signal,
    })
    if (!r.ok) throw new Error(`Wikidata ${r.status}`)
    const j = await r.json()
    return (j.results.bindings as any[]).map((b) => ({
      id: b.e.value.split('/').pop(),
      title: b.eLabel.value,
      deaths: Number(b.deaths.value),
      date: b.date.value,
      type: b.typeLabel?.value ?? '',
      country: b.countryLabel?.value ?? '',
    }))
  } catch (e) {
    throw new Error(ctl.signal.aborted ? 'Wikidata timed out' : (e as Error).message)
  } finally {
    clearTimeout(t)
  }
}

const kindOf = (t: string): Kind =>
  /earthquake/i.test(t) ? 'earthquake' : /flood/i.test(t) ? 'flood' : /cyclone|hurricane|typhoon|storm/i.test(t) ? 'cyclone' : /fire/i.test(t) ? 'wildfire' : /tsunami/i.test(t) ? 'tsunami' : /landslide|mudslide/i.test(t) ? 'landslide' : /volcan/i.test(t) ? 'volcano' : /drought/i.test(t) ? 'drought' : 'other'

function fromWd(row: WdRow): Disaster {
  const level: Disaster['level'] = row.deaths >= 1000 ? 'red' : row.deaths >= 100 ? 'orange' : 'yellow'
  return {
    id: `wd-${row.id}`,
    kind: kindOf(`${row.type} ${row.title}`),
    title: row.title,
    place: row.country,
    date: row.date,
    level,
    badge: `${row.deaths.toLocaleString()} deaths`,
    detail: row.type,
    deaths: row.deaths,
    score: LEVEL_W[level] * 10 + Math.log10(row.deaths) * 6,
    url: `https://www.wikidata.org/wiki/${row.id}`,
    source: 'Wikidata',
  }
}

/**
 * Deadliest events from Wikidata. The SPARQL query takes 15–60 s, so the page first shows the copy
 * GitHub Actions saved in data/disasters.json and only asks Wikidata live when "Update" is clicked
 * (falling back to the saved copy if Wikidata is too slow).
 */
export async function wikidata(key: 'year' | 'decade' | 'india', live: boolean, notes: string[] = []): Promise<Disaster[]> {
  const [days, limit, country] = key === 'year' ? [365, 25] : key === 'decade' ? [3653, 30] : [3653, 15, 'Q668']
  if (live) {
    try {
      return (await wikidataLive(days as number, limit as number, country as string | undefined)).map(fromWd)
    } catch (e) {
      notes.push(`${(e as Error).message}, showing the saved list`)
    }
  }
  const f = await readDataFile<WdFile>('disasters.json')
  const rows = f?.[key]
  if (!rows) throw new Error('no saved Wikidata list')
  return rows.map(fromWd)
}

const USGS = 'https://earthquake.usgs.gov'
const usgsQuery = (days: number, minMag: number, limit: number) =>
  `${USGS}/fdsnws/event/1/query?format=geojson&starttime=${iso(new Date(Date.now() - days * DAY))}&minmagnitude=${minMag}&orderby=magnitude&limit=${limit}`

export const WINDOWS: { id: Window; label: string; sub: string }[] = [
  { id: 'week', label: 'This week', sub: 'Last 7 days · GDACS red/orange alerts, USGS significant quakes' },
  { id: 'month', label: 'This month', sub: 'Last 30 days · GDACS red/orange alerts, USGS significant quakes' },
  { id: 'year', label: 'This year', sub: 'Last 12 months · deadliest events (Wikidata), GDACS red alerts, M7+ quakes' },
  { id: 'decade', label: 'This decade', sub: 'Last 10 years · deadliest events (Wikidata) and M7.5+ quakes' },
]

/** Highest-impact events for a time window, most severe first. Partial results if a source fails. */
export async function fetchDisasters(w: Window, live = false): Promise<{ items: Disaster[]; errors: string[] }> {
  const notes: string[] = []
  const jobs: Promise<Disaster[]>[] =
    w === 'week' ? [gdacs(7), usgs(`${USGS}/earthquakes/feed/v1.0/summary/significant_week.geojson`), usgs(usgsQuery(7, 5.8, 10))]
    : w === 'month' ? [gdacs(30), usgs(`${USGS}/earthquakes/feed/v1.0/summary/significant_month.geojson`), usgs(usgsQuery(30, 6.3, 12))]
    : w === 'year' ? [wikidata('year', live, notes), gdacs(365, true), usgs(usgsQuery(365, 7, 15))]
    : [wikidata('decade', live, notes), usgs(usgsQuery(3653, 7.5, 20))]
  const res = await Promise.allSettled(jobs)
  const errors = [...notes, ...res.flatMap((r) => (r.status === 'rejected' ? [String(r.reason?.message ?? r.reason)] : []))]
  const seen = new Set<string>()
  const items = res
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .filter((d) => (seen.has(d.id) ? false : (seen.add(d.id), true)))
    // a quake already listed by Wikidata (with its death toll) beats the bare USGS entry for the same day
    .filter((d, _, all) => d.source !== 'USGS' || !all.some((x) => x.source === 'Wikidata' && x.kind === 'earthquake' && Math.abs(Date.parse(x.date) - Date.parse(d.date)) < 2 * DAY))
    .sort((a, b) => b.score - a.score)
  return { items, errors }
}

/* ------------------------------ your location ------------------------------ */

export type Place = { name: string; region: string; country: string; lat: number; lon: number }

/** Place name → coordinates (Open-Meteo geocoding, no key). */
export async function geocode(q: string): Promise<Place> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`)
  const j = await r.json()
  const g = j.results?.[0]
  if (!g) throw new Error(`Couldn't find "${q}"`)
  return { name: g.name, region: g.admin1 ?? '', country: g.country ?? '', lat: g.latitude, lon: g.longitude }
}

/** Browser location → nearest town (BigDataCloud client reverse-geocoding, no key). */
export async function reverseGeocode(lat: number, lon: number): Promise<Place> {
  const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`)
  const j = await r.json()
  return { name: j.city || j.locality || j.principalSubdivision || 'Your location', region: j.principalSubdivision ?? '', country: j.countryName ?? '', lat, lon }
}

export type LocalWeather = { temp: number; feels: number; rh: number; wind: number; code: number; rainToday: number; tmax: number; tmin: number; aqi?: number }
export async function localWeather(p: Place): Promise<LocalWeather> {
  const [w, a] = await Promise.allSettled([
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=1&timezone=auto`).then((r) => r.json()),
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&current=us_aqi`).then((r) => r.json()),
  ])
  if (w.status === 'rejected') throw w.reason
  const c = w.value.current, d = w.value.daily
  return {
    temp: c.temperature_2m, feels: c.apparent_temperature, rh: c.relative_humidity_2m, wind: c.wind_speed_10m, code: c.weather_code,
    rainToday: d.precipitation_sum[0], tmax: d.temperature_2m_max[0], tmin: d.temperature_2m_min[0],
    aqi: a.status === 'fulfilled' ? a.value.current?.us_aqi : undefined,
  }
}

const placeQuery = (p: Place) => {
  const where = p.region && p.region !== p.name ? `("${p.name}" OR "${p.region}")` : `"${p.name}"`
  return `${where} (climate OR weather OR rain OR flood OR heatwave OR cyclone OR storm OR earthquake OR drought OR wildfire OR pollution) when:14d`
}
/** Google News web search for the same query (opens in a new tab; always works). */
export const placeNewsPage = (p: Place) => `https://news.google.com/search?q=${encodeURIComponent(placeQuery(p))}&hl=en-IN&gl=IN&ceid=IN:en`

/** Climate / weather / disaster headlines mentioning a place, newest first. */
export async function fetchPlaceNews(p: Place): Promise<NewsItem[]> {
  const items = await rss(gnews(placeQuery(p)))
  return items.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, 25)
}

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
