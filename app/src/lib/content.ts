/*
 * Every claim on this page should be checkable against the CV, ORCID, OpenAlex or GitHub.
 * Word things exactly as they happened (e.g. "presented at", not "keynote").
 *
 * The text itself lives in /content.json at the repository root, so it can be edited from
 * /admin/ without a rebuild. The copy bundled at build time is the fallback; loadContent()
 * swaps in the live file before the first render (ES module exports are live bindings).
 */
import bundled from '../../../content.json'

/** Optional showcase fields shared by every work (hover preview + /?work= page). */
export type Showcase = {
  abstract?: string
  highlights?: string[]
  details?: string
  images?: string[]
  links?: { label: string; href: string }[]
}

export type Capability = Showcase & {
  code: string
  title: string
  lede: string
  frameworks: string[]
  impact: string[]
  metric: { k: string; v: string; note: string }
  accent: 'canopy' | 'rain' | 'flare' | string
}

export type Tool = Showcase & {
  id: string
  name: string
  type: string
  tagline: string
  capability: string
  stack: string[]
  status: string
  /** one honest sentence on maturity */
  maturity: string
  demo?: 'fts' | 'qrc' | 'spectral' | 'vision' | ''
  repo?: string
  related?: { label: string; href: string }[]
}

export type Engagement = {
  k: string
  title: string
  for: string
  body: string
  bullets: string[]
  cta: string
  subject: string
}

export type Publication = Showcase & {
  id?: string
  y: number
  venue: string
  title: string
  url?: string
  /** journal quartile, e.g. "Q1" */
  quartile?: string
  /** where the quartile comes from, e.g. "JCR 2024 · Computer Science, Interdisciplinary Applications" */
  quartileNote?: string
}

export type Download = {
  id: string
  name: string
  version?: string
  platform: string
  description: string
  file: string
  size?: string
  updated?: string
  notes?: string
}

export type YouTube = {
  name: string
  url: string
  channelId: string
  tagline: string
  videos: { id: string; title: string }[]
}

export type CustomSection = {
  id: string
  kicker: string
  title: string
  lede?: string
  cards: { title: string; text: string; link?: string; linkLabel?: string }[]
}

export type Content = {
  OPEN_TO: string
  HERO_STATS: { value: string; label: string; detail: string }[]
  CAPABILITIES: Capability[]
  TOOLS: Tool[]
  ENGAGEMENTS: Engagement[]
  PUBLICATIONS: Publication[]
  DOWNLOADS: Download[]
  RECOGNITION: string[]
  MANUSCRIPTS_NOTE: string
  CUSTOM_SECTIONS: CustomSection[]
  YOUTUBE: YouTube
}

export let OPEN_TO: string
export let HERO_STATS: Content['HERO_STATS']
export let CAPABILITIES: Capability[]
export let TOOLS: Tool[]
export let ENGAGEMENTS: Engagement[]
export let PUBLICATIONS: Publication[]
export let DOWNLOADS: Download[]
export let RECOGNITION: string[]
export let MANUSCRIPTS_NOTE: string
export let CUSTOM_SECTIONS: CustomSection[]
export let YOUTUBE: YouTube

function apply(c: Partial<Content>) {
  const d = bundled as Content
  OPEN_TO = c.OPEN_TO ?? d.OPEN_TO
  HERO_STATS = c.HERO_STATS ?? d.HERO_STATS
  CAPABILITIES = c.CAPABILITIES ?? d.CAPABILITIES
  TOOLS = c.TOOLS ?? d.TOOLS
  ENGAGEMENTS = c.ENGAGEMENTS ?? d.ENGAGEMENTS
  PUBLICATIONS = c.PUBLICATIONS ?? d.PUBLICATIONS
  DOWNLOADS = c.DOWNLOADS ?? d.DOWNLOADS ?? []
  RECOGNITION = c.RECOGNITION ?? d.RECOGNITION
  MANUSCRIPTS_NOTE = c.MANUSCRIPTS_NOTE ?? d.MANUSCRIPTS_NOTE
  CUSTOM_SECTIONS = c.CUSTOM_SECTIONS ?? d.CUSTOM_SECTIONS ?? []
  YOUTUBE = c.YOUTUBE ?? d.YOUTUBE
}
apply({})

/** Fetches the live /content.json; keeps the bundled copy if it is slow or missing. */
export async function loadContent(timeoutMs = 2500) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(`/content.json?v=${Date.now()}`, { cache: 'no-store', signal: ctrl.signal })
    if (r.ok) apply(await r.json())
  } catch {
    /* offline or slow: bundled content stays */
  } finally {
    clearTimeout(t)
  }
}
