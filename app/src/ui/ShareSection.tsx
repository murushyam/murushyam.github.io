import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { SITE } from '../lib/config'
import { SectionHead } from './SectionHead'

const URL_ = 'https://murushyam.github.io/'
const TEXT = `${SITE.name} — computational Earth scientist: physics-guided AI, wildfire & climate research`

const TARGETS = [
  ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${TEXT} ${URL_}`)}`],
  ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(URL_)}`],
  ['X', `https://twitter.com/intent/tweet?url=${encodeURIComponent(URL_)}&text=${encodeURIComponent(TEXT)}`],
  ['Telegram', `https://t.me/share/url?url=${encodeURIComponent(URL_)}&text=${encodeURIComponent(TEXT)}`],
  ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(URL_)}`],
  ['E-mail', `mailto:?subject=${encodeURIComponent(SITE.name)}&body=${encodeURIComponent(`${TEXT}\n${URL_}`)}`],
] as const

/** Closing card: scannable QR code, the address, copy / native share and share targets. */
export function ShareSection() {
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(URL_, { width: 560, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#05140d', light: '#ffffff' } })
      .then(setQr)
      .catch(() => setQr(''))
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(URL_)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this link:', URL_)
    }
  }
  const share = () => navigator.share?.({ title: SITE.name, text: TEXT, url: URL_ }).catch(() => {})

  return (
    <section id="share" className="relative px-5 py-24 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead kicker="Share" title={<>Scan, save <em className="text-white/60">or share</em></>} lede="Point a phone camera at the code to open this site, or send the link to someone who should see it." />
      <div className="reveal glass corner mt-12 grid gap-8 rounded-2xl p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
        <div className="mx-auto w-[220px] rounded-xl bg-white p-2.5 shadow-[0_0_60px_-10px_rgb(var(--accent-rgb)/0.6)]">
          {qr ? <img src={qr} alt={`QR code for ${URL_}`} width={200} height={200} className="block h-auto w-full" /> : <div className="aspect-square" />}
        </div>
        <div className="min-w-0">
          <div className="hud">Website</div>
          <a href={URL_} className="mt-1 block break-all font-display text-[clamp(1.8rem,4vw,3rem)] leading-tight hover:text-[color:var(--accent)]">
            murushyam.github.io
          </a>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={copy}>{copied ? 'Link copied ✓' : 'Copy link'}</button>
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button className="btn btn-ghost" onClick={share}>Share…</button>
            )}
            {qr && <a className="btn btn-ghost" href={qr} download="murushyam-github-io-qr.png">Download QR</a>}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {TARGETS.map(([label, href]) => (
              <a key={label} className="chip !px-3.5 !py-1.5 hover:!border-[color:var(--accent)] hover:text-white" href={href} target="_blank" rel="noopener noreferrer">
                {label} ↗
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
