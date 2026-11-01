import { useState } from 'react'
import { checkoutUrl } from '../lib/config'
import { PRODUCTS, type Product } from '../lib/content'
import { ProductDemo } from './ProductDemo'
import { SectionHead } from './SectionHead'

function ProductCard({ p, i }: { p: Product; i: number }) {
  const [tier, setTier] = useState(0)
  const t = p.tiers[tier]
  const co = checkoutUrl(p.id, p.name, t.name)
  return (
    <article className="reveal glass corner flex flex-col rounded-2xl p-5 sm:p-6" data-delay={(i % 2) * 0.08}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <div className="hud">{p.type}</div>
          <h3 className="mt-2 font-display text-[2.1rem] leading-none tracking-tight">{p.name}</h3>
          <div className="mt-1.5 text-sm italic text-white/60">{p.tagline}</div>
        </div>
        <span className="chip shrink-0 !border-[color:var(--accent)]/40 !text-[color:var(--accent)]">{p.status}</span>
      </header>

      <div className="mt-5">
        <ProductDemo kind={p.demo} name={p.name} />
      </div>

      <p className="mt-5 text-[14.5px] leading-relaxed text-white/75">{p.capability}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {p.stack.map((s) => (
          <span key={s} className="chip">{s}</span>
        ))}
      </div>

      <div className="mt-6 border-t border-white/10 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="hud">Licensing</div>
          <div role="tablist" aria-label={`${p.name} licensing tiers`} className="flex rounded-full border border-white/10 bg-black/30 p-0.5">
            {p.tiers.map((x, k) => (
              <button key={x.name} role="tab" aria-selected={k === tier} onClick={() => setTier(k)}
                className={`rounded-full px-3 py-1 text-[12px] transition ${k === tier ? 'bg-[color:var(--accent)] text-black' : 'text-white/65 hover:text-white'}`}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <div>
            <div className="font-display text-4xl leading-none">{t.price}</div>
            <div className="mt-1 font-mono text-[10.5px] text-white/45">{t.note}</div>
          </div>
          <ul className="grid gap-1 text-[13px] text-white/75 sm:pl-6">
            {t.features.map((f) => (
              <li key={f} className="flex gap-2">
                <span className="accent">✓</span> {f}
              </li>
            ))}
          </ul>
        </div>
        <a href={co.href} target={co.external ? '_blank' : undefined} rel={co.external ? 'noopener noreferrer' : undefined}
          className="btn btn-primary mt-5 w-full justify-center" data-product={p.id} data-tier={t.name}>
          {t.cta} <span aria-hidden>→</span>
        </a>
      </div>
    </article>
  )
}

export function Storefront() {
  return (
    <section id="tools" className="relative px-5 py-28 sm:px-10 lg:pl-48 lg:pr-16">
      <SectionHead
        kicker="02 · The storefront"
        title={<>Commercial software, <em className="text-white/60">APIs & geospatial tools</em></>}
        lede="Research-grade algorithms, hardened into products. Free for academic work; licensed, hosted or deployed on-prem for agencies and industry."
      />
      <div className="mt-14 grid gap-5 lg:grid-cols-2">
        {PRODUCTS.map((p, i) => (
          <ProductCard key={p.id} p={p} i={i} />
        ))}
      </div>
      <p className="reveal mt-6 font-mono text-[11px] text-white/45">
        Commercial tiers check out via Stripe / LemonSqueezy where enabled; academic and enterprise licences are arranged directly by e-mail.
      </p>
    </section>
  )
}
