// Refreshes the site's live data files. Run by .github/workflows/update-data.yml (schedule or the
// "Update" buttons on the site), or locally: `node scripts/update-data.mjs [all|scholar|news|disasters]`.
//
//   data/scholar.json  Google Scholar profile: totals, citations per year, every listed paper
//   data/news.json     climate / economy / disaster headlines (Google News + Guardian RSS)
//   data/disasters.json deadliest disasters of the last year / decade, and of the decade in India (Wikidata)
//
// A source that fails (Scholar sometimes answers datacentre IPs with a CAPTCHA) keeps its last
// good data and records the error, so the site never shows an empty panel.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const SCHOLAR_USER = 'O2puAlYAAAAJ'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
const DIR = new URL('../data/', import.meta.url)
mkdirSync(DIR, { recursive: true })

const read = (f) => {
  try {
    return JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))
  } catch {
    return null
  }
}
const write = (f, v) => writeFileSync(new URL(f, DIR), JSON.stringify(v, null, 2) + '\n')
const decode = (s = '') =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/<[^>]+>/g, '')
    .trim()

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' } })
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url}`)
  return r.text()
}

/* ------------------------------ Google Scholar ------------------------------ */

async function scholar() {
  const html = await get(`https://scholar.google.com/citations?user=${SCHOLAR_USER}&hl=en&cstart=0&pagesize=100`)
  if (!html.includes('gsc_rsb_std')) throw new Error('Google Scholar returned a CAPTCHA / unexpected page')
  const std = [...html.matchAll(/<td class="gsc_rsb_std">(\d+)<\/td>/g)].map((m) => Number(m[1]))
  const sinceYear = Number((html.match(/<th class="gsc_rsb_sth">Since (\d{4})<\/th>/) || [])[1]) || null

  // Year labels and bars are positioned by `right:`; a bar sits 5px right of its label.
  const labels = [...html.matchAll(/class="gsc_g_t" style="right:(\d+)px">(\d{4})</g)].map((m) => ({ r: Number(m[1]), y: Number(m[2]) }))
  const bars = [...html.matchAll(/class="gsc_g_a" style="right:(\d+)px[^"]*"><span class="gsc_g_al">(\d+)/g)].map((m) => ({ r: Number(m[1]), c: Number(m[2]) }))
  const byYear = labels.map((l) => {
    const b = bars.find((x) => Math.abs(x.r - (l.r + 5)) <= 3)
    return { year: l.y, citations: b ? b.c : 0 }
  })

  const papers = html
    .split('class="gsc_a_tr"')
    .slice(1)
    .map((row) => {
      const a = row.match(/href="([^"]+)" class="gsc_a_at">([\s\S]*?)<\/a>/)
      const gray = [...row.matchAll(/<div class="gs_gray">([\s\S]*?)<\/div>/g)].map((m) => decode(m[1].replace(/<span class="gs_oph">[\s\S]*?<\/span>/g, '')))
      const cites = Number((row.match(/class="gsc_a_ac gs_ibl">(\d*)</) || [])[1] || 0)
      const year = Number((row.match(/gsc_a_h gsc_a_hc gs_ibl">(\d*)</) || [])[1] || 0) || null
      return a && {
        title: decode(a[2]),
        url: 'https://scholar.google.com' + decode(a[1]),
        authors: gray[0] ?? '',
        venue: gray[1] ?? '',
        year,
        citations: cites,
      }
    })
    .filter(Boolean)

  return {
    source: 'Google Scholar',
    profile: `https://scholar.google.com/citations?user=${SCHOLAR_USER}&hl=en`,
    fetchedAt: new Date().toISOString(),
    citations: std[0] ?? 0,
    citationsSince: std[1] ?? 0,
    hIndex: std[2] ?? 0,
    hIndexSince: std[3] ?? 0,
    i10: std[4] ?? 0,
    i10Since: std[5] ?? 0,
    sinceYear,
    byYear,
    papers,
  }
}

/* ----------------------------------- news ----------------------------------- */

const gnews = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`
export const FEEDS = {
  climate: [gnews('climate change OR global warming OR "extreme weather" when:3d'), 'https://www.theguardian.com/environment/climate-crisis/rss'],
  economy: [gnews('"climate finance" OR "disaster losses" OR "climate risk" OR "carbon market" OR "green economy" when:4d')],
  disaster: [gnews('flood OR cyclone OR earthquake OR wildfire OR heatwave OR landslide OR drought when:2d')],
  india: [gnews('India (climate OR heatwave OR flood OR cyclone OR monsoon OR drought OR earthquake OR landslide OR "air pollution") when:3d')],
}

function parseRss(xml, fallbackSource) {
  return xml
    .split(/<item[\s>]/)
    .slice(1)
    .map((it) => {
      const tag = (t) => decode((it.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || '')
      let title = tag('title')
      const source = tag('source') || fallbackSource
      if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3))
      const d = new Date(tag('pubDate') || tag('dc:date'))
      return { title, link: tag('link'), source, date: isNaN(+d) ? null : d.toISOString() }
    })
    .filter((x) => x.title && x.link)
}

async function news() {
  const out = { fetchedAt: new Date().toISOString(), climate: [], economy: [], disaster: [], india: [] }
  for (const [k, urls] of Object.entries(FEEDS)) {
    const seen = new Set()
    for (const u of urls) {
      const items = parseRss(await get(u), u.includes('theguardian') ? 'The Guardian' : '')
      for (const i of items) {
        const key = i.title.toLowerCase().slice(0, 60)
        if (!seen.has(key)) (seen.add(key), out[k].push(i))
      }
    }
    out[k].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    out[k] = out[k].slice(0, 30)
  }
  return out
}

/* -------------------- deadliest disasters (Wikidata, slow) ------------------- */

// keep in sync with wikidataQuery() in app/src/lib/pulse.ts
export function wikidataQuery(days, limit, country) {
  const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10)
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

async function wikidata(days, limit, country) {
  const r = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(wikidataQuery(days, limit, country))}`, {
    headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'murushyam.github.io data bot (https://murushyam.github.io)' },
  })
  if (!r.ok) throw new Error(`Wikidata ${r.status}`)
  return (await r.json()).results.bindings.map((b) => ({
    id: b.e.value.split('/').pop(),
    title: b.eLabel.value,
    deaths: Number(b.deaths.value),
    date: b.date.value,
    type: b.typeLabel?.value ?? '',
    country: b.countryLabel?.value ?? '',
  }))
}

async function disasters() {
  const prev = read('disasters.json') ?? {}
  const out = { fetchedAt: new Date().toISOString() }
  for (const [k, days, limit, country] of [['year', 365, 25], ['decade', 3653, 30], ['india', 3653, 15, 'Q668']]) {
    let last
    for (let i = 0; i < 3 && !out[k]; i++) {
      try { out[k] = await wikidata(days, limit, country) } catch (e) { last = e; await new Promise((r) => setTimeout(r, 8000)) }
    }
    if (!out[k]) {
      if (!prev[k]) throw last
      out[k] = prev[k]
      out.lastError = `${k}: ${last.message}`
    }
  }
  return out
}

/* ------------------------------------ run ----------------------------------- */

const what = process.argv[2] || 'all'
let failed = 0
async function step(name, file, fn) {
  try {
    const v = await fn()
    write(file, v)
    console.log(`✓ ${name}`)
  } catch (e) {
    failed++
    const prev = read(file) ?? {}
    write(file, { ...prev, lastError: `${new Date().toISOString()} ${e.message}` })
    console.error(`✗ ${name}: ${e.message} (kept previous data)`)
  }
}
if (what === 'all' || what === 'scholar') await step('Google Scholar', 'scholar.json', scholar)
if (what === 'all' || what === 'news') await step('News', 'news.json', news)
if (what === 'all' || what === 'news' || what === 'disasters') await step('Disasters (Wikidata)', 'disasters.json', disasters)
if (failed) process.exitCode = 0 // a stale-but-valid file is better than a red run; errors are logged in the JSON
