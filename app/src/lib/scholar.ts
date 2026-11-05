/**
 * Live scholarly + code telemetry. Numbers come straight from OpenAlex and GitHub —
 * no floors, no invented fallbacks. If an API is unreachable the UI says so.
 */

const ORCID = '0000-0002-9964-6199'
const GITHUB_USER = 'murushyam'
const CAREER_START = 2019

export type Work = { id: string; title: string; year: number; venue: string; citations: number; doi: string | null }
export type Scholar = {
  name: string
  works: number
  citations: number
  hIndex: number
  i10: number
  byYear: { year: number; works: number; citations: number }[]
  top: Work[]
  openalexUrl: string
  fetchedAt: number
}

export type Repo = { name: string; description: string; stars: number; forks: number; updatedAt: string; url: string; language: string }
export type GitHub = { username: string; publicRepos: number; followers: number; repos: Repo[]; fetchedAt: number }

const store = {
  get<T>(k: string): T | null {
    try {
      const v = localStorage.getItem(k)
      return v ? (JSON.parse(v) as T) : null
    } catch {
      return null
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v))
    } catch {
      /* storage unavailable */
    }
  },
}

export const cachedScholar = () => store.get<Scholar>('cen_scholar_v3')
export const cachedGitHub = () => store.get<GitHub>('cen_github_v2')

export async function fetchScholar(signal?: AbortSignal): Promise<Scholar> {
  const a = await fetch(`https://api.openalex.org/authors/orcid:${ORCID}`, { signal }).then((r) => {
    if (!r.ok) throw new Error(`OpenAlex ${r.status}`)
    return r.json()
  })
  const id = String(a.id).split('/').pop()
  const w = await fetch(
    `https://api.openalex.org/works?filter=author.id:${id}&sort=cited_by_count:desc&per_page=50&select=id,title,publication_year,cited_by_count,doi,primary_location`,
    { signal },
  ).then((r) => (r.ok ? r.json() : { results: [] }))
  // OpenAlex's author disambiguation has merged a few unrelated, decades-old records into this
  // profile (e.g. 1993 / 2002 monographs). Restrict to the actual research career and derive the
  // metrics from those works rather than trusting the profile-level totals.
  const own: Work[] = (w.results ?? [])
    .filter((x: any) => (x.publication_year ?? 0) >= CAREER_START)
    .map((x: any) => ({
      id: x.id,
      title: x.title ?? 'Untitled',
      year: x.publication_year,
      venue: x.primary_location?.source?.display_name ?? '—',
      citations: x.cited_by_count ?? 0,
      doi: x.doi ?? null,
    }))
  const cites = own.map((x) => x.citations).sort((p, q) => q - p)
  const thisYear = new Date().getFullYear()
  const yearMap = new Map<number, { works: number; citations: number }>(
    (a.counts_by_year ?? []).map((c: any) => [c.year, { works: c.works_count ?? 0, citations: c.cited_by_count ?? 0 }]),
  )
  const s: Scholar = {
    name: a.full_name || a.display_name,
    works: own.length,
    citations: cites.reduce((p, q) => p + q, 0),
    hIndex: cites.filter((c, i) => c >= i + 1).length,
    i10: cites.filter((c) => c >= 10).length,
    byYear: Array.from({ length: thisYear - CAREER_START + 1 }, (_, i) => CAREER_START + i).map((year) => ({
      year,
      works: own.filter((x) => x.year === year).length,
      citations: yearMap.get(year)?.citations ?? 0,
    })),
    top: own,
    openalexUrl: String(a.id),
    fetchedAt: Date.now(),
  }
  store.set('cen_scholar_v3', s)
  return s
}

export async function fetchGitHub(signal?: AbortSignal): Promise<GitHub> {
  const [u, r] = await Promise.all([
    fetch(`https://api.github.com/users/${GITHUB_USER}`, { signal }),
    fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=30`, { signal }),
  ])
  if (!u.ok || !r.ok) throw new Error('GitHub API unavailable (rate limit?)')
  const user = await u.json()
  const repos = (await r.json()) as any[]
  const g: GitHub = {
    username: GITHUB_USER,
    publicRepos: user.public_repos ?? 0,
    followers: user.followers ?? 0,
    repos: repos
      .filter((x) => !x.fork)
      .slice(0, 6)
      .map((x) => ({
        name: x.name,
        description: x.description ?? '',
        stars: x.stargazers_count ?? 0,
        forks: x.forks_count ?? 0,
        updatedAt: new Date(x.pushed_at ?? x.updated_at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }),
        url: x.html_url,
        language: x.language ?? '—',
      })),
    fetchedAt: Date.now(),
  }
  store.set('cen_github_v2', g)
  return g
}

/* ---------------- Google Scholar snapshot (data/scholar.json, refreshed by GitHub Actions) ---------------- */

export type GScholarPaper = { title: string; url: string; authors: string; venue: string; year: number | null; citations: number }
export type GScholar = {
  source: string
  profile: string
  fetchedAt: string
  citations: number
  citationsSince: number
  hIndex: number
  hIndexSince: number
  i10: number
  i10Since: number
  sinceYear: number | null
  byYear: { year: number; citations: number }[]
  papers: GScholarPaper[]
  lastError?: string
}

const words = (s: string) => new Set(s.toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length > 2).slice(0, 12))

/** Finds the Scholar entry for a paper title (titles on the site are often shortened). */
export function matchPaper(title: string, papers: GScholarPaper[] | undefined) {
  if (!papers?.length) return null
  const a = words(title)
  let best: GScholarPaper | null = null
  let score = 0
  for (const p of papers) {
    const b = words(p.title)
    let hit = 0
    for (const w of a) if (b.has(w)) hit++
    const s = hit / Math.max(1, Math.min(a.size, b.size))
    if (s > score) { score = s; best = p }
  }
  return score >= 0.6 ? best : null
}
