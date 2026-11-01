import { useEffect, useRef, useState } from 'react'

/* Dark-surface categorical steps (validated reference palette): slot 1 blue, slot 2 orange. */
export const SERIES = ['#3987e5', '#d95926'] as const

export type Series = { name: string; values: number[]; color: string; kind?: 'line' | 'bar' }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(600)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

function niceTicks(lo: number, hi: number, n = 3) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1]
  if (hi - lo < 1e-6) hi = lo + 1
  const step0 = (hi - lo) / n
  const mag = Math.pow(10, Math.floor(Math.log10(step0)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0
  const out: number[] = []
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 0.5; v += step) out.push(+v.toFixed(6))
  return out
}

/**
 * One measure per chart (no dual axes). Charts in a group share `hover` (index) so the crosshair
 * and tooltip move together across the small multiples.
 */
export function TimeChart({
  title, unit, time, series, nowIndex, hover, setHover, digits = 1, zeroBase = false, height = 132, utcOffset,
}: {
  title: string
  unit: string
  time: number[]
  series: Series[]
  nowIndex: number
  hover: number | null
  setHover: (i: number | null) => void
  digits?: number
  zeroBase?: boolean
  height?: number
  utcOffset: number
}) {
  const [ref, W] = useWidth<HTMLDivElement>()
  const pad = { l: 34, r: 8, t: 8, b: 18 }
  const iw = W - pad.l - pad.r
  const ih = height - pad.t - pad.b
  const N = time.length
  const all = series.flatMap((s) => s.values).filter(Number.isFinite)
  let lo = zeroBase ? 0 : Math.min(...all)
  let hi = Math.max(...all)
  if (!all.length) (lo = 0), (hi = 1)
  const ticks = niceTicks(lo, hi)
  lo = Math.min(lo, ticks[0])
  hi = Math.max(hi, ticks[ticks.length - 1])
  const x = (i: number) => pad.l + (i / Math.max(1, N - 1)) * iw
  const y = (v: number) => pad.t + ih - ((v - lo) / (hi - lo || 1)) * ih
  const localDate = (ms: number) => new Date(ms + utcOffset * 1000)
  const days: number[] = []
  time.forEach((ms, i) => localDate(ms).getUTCHours() === 0 && days.push(i))
  const bw = Math.max(1, iw / N - 1)

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = (e.currentTarget as SVGRectElement).getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left) / r.width) * (N - 1))
    setHover(Math.max(0, Math.min(N - 1, i)))
  }
  const hi_ = hover ?? null
  const tipX = hi_ !== null ? x(hi_) : 0

  return (
    <figure ref={ref} className="relative min-w-0">
      <figcaption className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] font-medium text-white/85">{title} <span className="font-mono text-[10.5px] text-white/40">{unit}</span></span>
        {series.length > 1 && (
          <span className="flex gap-3 font-mono text-[10.5px] text-white/60">
            {series.map((s) => (
              <span key={s.name} className="flex items-center gap-1.5">
                <span className="inline-block h-[2px] w-3 rounded" style={{ background: s.color }} />
                {s.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <svg width={W} height={height} className="block overflow-visible" role="img" aria-label={`${title} time series`}>
        {/* past shading */}
        <rect x={pad.l} y={pad.t} width={Math.max(0, x(nowIndex) - pad.l)} height={ih} fill="rgba(255,255,255,0.025)" />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.07)" />
            <text x={pad.l - 6} y={y(v) + 3} textAnchor="end" className="fill-white/40 font-mono" fontSize={9.5}>{+v.toFixed(2)}</text>
          </g>
        ))}
        {days.map((i) => (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.06)" />
            <text x={x(i) + 3} y={height - 4} className="fill-white/40 font-mono" fontSize={9.5}>
              {iw / Math.max(1, days.length) < 52
                ? localDate(time[i]).getUTCDate()
                : localDate(time[i]).toLocaleDateString([], { weekday: 'short', day: 'numeric', timeZone: 'UTC' })}
            </text>
          </g>
        ))}
        {series.map((s) =>
          s.kind === 'bar' ? (
            <g key={s.name} fill={s.color}>
              {s.values.map((v, i) =>
                Number.isFinite(v) && v > 0 ? <rect key={i} x={x(i) - bw / 2} y={y(v)} width={bw} height={Math.max(0.5, y(lo) - y(v))} rx={Math.min(2, bw / 2)} /> : null,
              )}
            </g>
          ) : (
            <path
              key={s.name}
              d={s.values.reduce((d, v, i) => (Number.isFinite(v) ? d + `${d && Number.isFinite(s.values[i - 1]) ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}` : d), '')}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ),
        )}
        {/* now marker */}
        <line x1={x(nowIndex)} x2={x(nowIndex)} y1={pad.t - 4} y2={pad.t + ih} stroke="var(--accent)" strokeDasharray="2 3" />
        <text x={x(nowIndex) + 3} y={pad.t + 2} className="font-mono" fontSize={9} fill="var(--accent)">now</text>
        {/* crosshair */}
        {hi_ !== null && (
          <g>
            <line x1={tipX} x2={tipX} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,0.45)" />
            {series.map((s) =>
              s.kind !== 'bar' && Number.isFinite(s.values[hi_]) ? (
                <circle key={s.name} cx={tipX} cy={y(s.values[hi_])} r={4} fill={s.color} stroke="#0b1110" strokeWidth={2} />
              ) : null,
            )}
          </g>
        )}
        <rect
          x={pad.l}
          y={0}
          width={iw}
          height={height}
          fill="transparent"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
          style={{ touchAction: 'pan-y' }}
        />
      </svg>
      {hi_ !== null && (
        <div
          className="pointer-events-none absolute top-6 z-10 rounded-lg border border-white/15 bg-black/85 px-2.5 py-1.5 font-mono text-[11px] shadow-xl"
          style={{ left: Math.min(W - 150, Math.max(0, tipX + 10)) }}
        >
          <div className="text-white/50">
            {localDate(time[hi_]).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}
          </div>
          {series.map((s) => (
            <div key={s.name} className="flex items-center gap-2 text-white">
              <span className="inline-block h-2 w-2 rounded-sm" style={{ background: s.color }} />
              <span className="text-white/60">{s.name}</span>
              <span className="ml-auto pl-3">{Number.isFinite(s.values[hi_]) ? s.values[hi_].toFixed(digits) : '—'} {unit}</span>
            </div>
          ))}
        </div>
      )}
    </figure>
  )
}

export function Sparkline({ values, now, w = 96, h = 26, color = SERIES[0] }: { values: number[]; now: number; w?: number; h?: number; color?: string }) {
  const v = values.filter(Number.isFinite)
  if (v.length < 2) return <svg width={w} height={h} />
  const lo = Math.min(...v)
  const hi = Math.max(...v)
  const x = (i: number) => (i / (values.length - 1)) * (w - 4) + 2
  const y = (val: number) => h - 3 - ((val - lo) / (hi - lo || 1)) * (h - 6)
  const d = values.map((val, i) => (Number.isFinite(val) ? `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(val).toFixed(1)}` : '')).join('')
  return (
    <svg width={w} height={h} aria-hidden>
      <rect x={0} y={0} width={x(now)} height={h} fill="rgba(255,255,255,0.04)" />
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
      {Number.isFinite(values[now]) && <circle cx={x(now)} cy={y(values[now])} r={2.5} fill="var(--accent)" />}
    </svg>
  )
}
