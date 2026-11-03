import { useState } from 'react'
import { YOUTUBE } from '../lib/content'
import { SectionHead } from './SectionHead'

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

/**
 * Channel promo: a "screen" that plays the chosen video in place (the YouTube iframe only loads on
 * click), a hover-tilt playlist, the full uploads playlist and a pulsing Subscribe button.
 */
export function YouTubeSection() {
  const yt = YOUTUBE
  const [sel, setSel] = useState(0)
  const [playing, setPlaying] = useState<'video' | 'all' | null>(null)
  if (!yt?.url) return null
  const videos = yt.videos ?? []
  const v = videos[sel]
  const uploads = yt.channelId?.startsWith('UC') ? `UU${yt.channelId.slice(2)}` : ''
  const subscribe = `${yt.url}?sub_confirmation=1`
  const src =
    playing === 'all' && uploads
      ? `https://www.youtube-nocookie.com/embed/videoseries?list=${uploads}&autoplay=1`
      : v
        ? `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`
        : ''

  return (
    <section id="youtube" className="relative px-5 py-24 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead
        kicker="Watch · YouTube"
        title={<>{yt.name.split(' · ')[0]} <em className="text-white/60">on YouTube</em></>}
        lede={yt.tagline}
      />
      <div className="reveal mt-12 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        {/* screen */}
        <div className="glass corner relative overflow-hidden rounded-2xl">
          <div className="relative aspect-video w-full bg-black">
            {playing && src ? (
              <iframe className="absolute inset-0 h-full w-full" src={src} title={v?.title ?? yt.name} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            ) : v ? (
              <button className="group absolute inset-0 block w-full" onClick={() => setPlaying('video')} aria-label={`Play ${v.title}`}>
                <img src={thumb(v.id)} alt="" className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-100" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <span className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ff0033] text-3xl text-white animate-[ringpulse_1.6s_ease-out_infinite] transition group-hover:scale-110">▶</span>
                <span className="absolute inset-x-0 bottom-0 p-5 text-left">
                  <span className="hud !text-white/70">Now showing</span>
                  <span className="mt-1 block font-display text-[clamp(1.3rem,2.4vw,2rem)] leading-tight text-white">{v.title}</span>
                </span>
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2 p-4">
            <a className="btn !bg-[#ff0033] !text-white hover:!shadow-[0_0_40px_-6px_#ff0033]" href={subscribe} target="_blank" rel="noopener noreferrer">
              <span aria-hidden>●</span> Subscribe
            </a>
            {uploads && <button className="btn btn-ghost" onClick={() => setPlaying('all')}>Play all uploads</button>}
            <a className="btn btn-ghost" href={yt.url} target="_blank" rel="noopener noreferrer">Open channel ↗</a>
          </div>
        </div>

        {/* playlist */}
        <ol className="grid content-start gap-3">
          {videos.map((x, i) => (
            <li key={x.id}>
              <button
                onClick={() => { setSel(i); setPlaying('video') }}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect()
                  const rx = ((e.clientY - r.top) / r.height - 0.5) * -8
                  const ry = ((e.clientX - r.left) / r.width - 0.5) * 10
                  e.currentTarget.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`
                }}
                onPointerLeave={(e) => (e.currentTarget.style.transform = '')}
                className={`glass group grid w-full grid-cols-[128px_1fr] items-center gap-3 rounded-xl p-2 text-left transition-[transform,border-color] duration-200 ${i === sel ? '!border-[#ff0033]/60' : 'hover:!border-white/25'}`}
              >
                <span className="relative block overflow-hidden rounded-lg">
                  <img src={thumb(x.id)} alt="" loading="lazy" className="aspect-video w-full object-cover transition duration-500 group-hover:scale-110" />
                  <span className="absolute inset-0 grid place-items-center bg-black/30 text-white opacity-0 transition group-hover:opacity-100">▶</span>
                </span>
                <span className="line-clamp-3 pr-2 text-[13.5px] leading-snug text-white/85">{x.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
