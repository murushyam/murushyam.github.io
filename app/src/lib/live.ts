/**
 * Data files kept fresh by .github/workflows/update-data.yml (data/scholar.json, data/news.json),
 * and the hook that lets the site owner run that workflow from an "Update" button.
 *
 * Visitors just re-read the files. If the owner is signed in to /admin/ on this browser ("Keep me
 * signed in"), the button dispatches the workflow, waits for it, and reads the fresh file straight
 * from the GitHub API (GitHub Pages takes another minute to republish it).
 */

const REPO = 'murushyam/murushyam.github.io'
const WORKFLOW = 'update-data.yml'
const API = `https://api.github.com/repos/${REPO}`

export async function readDataFile<T>(name: string): Promise<T | null> {
  try {
    const r = await fetch(`/data/${name}?v=${Date.now()}`, { cache: 'no-store' })
    return r.ok ? ((await r.json()) as T) : null
  } catch {
    return null
  }
}

export function adminToken(): string | null {
  try {
    return localStorage.getItem('gh_admin_token')
  } catch {
    return null
  }
}

const gh = async (path: string, token: string, init: RequestInit = {}) => {
  const r = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) },
    cache: 'no-store',
  })
  if (!r.ok) {
    let msg = `${r.status}`
    try { msg = (await r.json()).message || msg } catch { /* not JSON */ }
    if (r.status === 403 || r.status === 404) msg = `${msg}. Give your admin token "Actions: Read and write" permission.`
    throw new Error(msg)
  }
  return r.status === 204 ? null : r.json()
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Runs the update workflow and returns the freshly written data file. */
export async function runUpdate<T>(what: 'scholar' | 'news', file: string, onStep: (s: string) => void): Promise<T> {
  const token = adminToken()
  if (!token) throw new Error('not-admin')
  const since = Date.now() - 5000
  onStep('Starting the GitHub update job…')
  await gh(`/actions/workflows/${WORKFLOW}/dispatches`, token, { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { what } }) })
  let runId: number | null = null
  for (let i = 0; i < 60; i++) {
    await sleep(i < 3 ? 2500 : 4000)
    const runs = await gh(`/actions/workflows/${WORKFLOW}/runs?event=workflow_dispatch&per_page=5`, token)
    const run = (runs.workflow_runs as any[]).find((x) => (runId ? x.id === runId : Date.parse(x.created_at) >= since))
    if (!run) { onStep('Waiting for GitHub to start the job…'); continue }
    runId = run.id
    if (run.status !== 'completed') { onStep(run.status === 'in_progress' ? 'Fetching fresh data on GitHub…' : 'Job queued on GitHub…'); continue }
    if (run.conclusion !== 'success') throw new Error(`Update job ${run.conclusion}. See github.com/${REPO}/actions`)
    onStep('Reading the new data…')
    const f = await gh(`/contents/data/${file}?ref=main&t=${Date.now()}`, token)
    const text = new TextDecoder().decode(Uint8Array.from(atob(String(f.content).replace(/\n/g, '')), (c) => c.charCodeAt(0)))
    return JSON.parse(text) as T
  }
  throw new Error('The update job took too long. It may still finish; reload in a few minutes.')
}
