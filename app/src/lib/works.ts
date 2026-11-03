import { CAPABILITIES, PUBLICATIONS, TOOLS } from './content'

/** One uniform view over capabilities, tools and publications for hover previews and showcase pages. */
export type Work = {
  key: string
  kind: 'Capability' | 'Research tool' | 'Publication'
  title: string
  subtitle: string
  abstract: string
  highlights: string[]
  details: string
  tags: string[]
  images: string[]
  links: { label: string; href: string }[]
  section: string
}

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60)

export const workHref = (key: string) => `/?work=${encodeURIComponent(key)}`

export function allWorks(): Work[] {
  const caps: Work[] = CAPABILITIES.map((c) => ({
    key: `cap:${c.code.toLowerCase()}`,
    kind: 'Capability',
    title: c.title,
    subtitle: `${c.metric.k} · ${c.metric.v}`,
    abstract: c.abstract || c.lede,
    highlights: c.highlights?.length ? c.highlights : [...c.impact],
    details: c.details || '',
    tags: [...c.frameworks],
    images: c.images ?? [],
    links: c.links ?? [],
    section: '#capabilities',
  }))
  const tools: Work[] = TOOLS.map((t) => ({
    key: `tool:${t.id}`,
    kind: 'Research tool',
    title: t.name,
    subtitle: `${t.type} · ${t.status}`,
    abstract: t.abstract || t.tagline,
    highlights: t.highlights?.length ? t.highlights : [t.maturity],
    details: t.details || t.capability,
    tags: [...t.stack],
    images: t.images ?? [],
    links: [...(t.repo ? [{ label: 'Repository on GitHub', href: t.repo }] : []), ...(t.related ?? []), ...(t.links ?? [])],
    section: '#tools',
  }))
  const pubs: Work[] = PUBLICATIONS.map((p) => ({
    key: `pub:${p.id || slug(p.title)}`,
    kind: 'Publication',
    title: p.title,
    subtitle: `${p.venue} · ${p.y}`,
    abstract: p.abstract || `Published in ${p.venue} (${p.y}).`,
    highlights: p.highlights ?? [],
    details: p.details || '',
    tags: [p.venue, String(p.y)],
    images: p.images ?? [],
    links: [...(p.url ? [{ label: 'Read the paper', href: p.url }] : []), ...(p.links ?? [])],
    section: '#evidence',
  }))
  return [...caps, ...tools, ...pubs]
}

export const findWork = (key: string) => allWorks().find((w) => w.key === key)
