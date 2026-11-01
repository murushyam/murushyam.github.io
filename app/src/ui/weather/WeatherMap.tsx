import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { compass, fetchGrid, fmt, fromBearing, Grid, Place, searchPlaces, SiteNow } from '../../lib/weather'
import { FlowLayer } from './FlowLayer'
import { cssGradient, LAYERS, LayerId } from './scales'

export type Pick = { lat: number; lon: number; label: string; siteId?: string }

const COLS = 14
const ROWS = 10
const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

const fmtTime = (ms: number) =>
  new Date(ms).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function WeatherMap({ sites, pick, onPick, flyTo }: {
  sites: SiteNow[] | null
  pick: Pick
  onPick: (p: Pick) => void
  flyTo: { lat: number; lon: number; zoom?: number; n: number } | null
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const el = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const flow = useRef<FlowLayer | null>(null)
  const gridRef = useRef<Grid | null>(null)
  const pinLayer = useRef<L.LayerGroup | null>(null)
  const pickMarker = useRef<L.Marker | null>(null)
  const onPickRef = useRef(onPick)
  onPickRef.current = onPick

  const [layerId, setLayerId] = useState<LayerId>('wind')
  const [grid, setGrid] = useState<Grid | null>(null)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hover, setHover] = useState<{ x: number; y: number; text: string; sub: string } | null>(null)
  const [active, setActive] = useState(!coarse)
  const [wheel, setWheel] = useState(false)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [reload, setReload] = useState(0)
  const layer = LAYERS.find((l) => l.id === layerId)!
  const layerRef = useRef(layer)
  layerRef.current = layer

  /* ── map init ── */
  useEffect(() => {
    const map = L.map(el.current!, {
      center: [13.09, 80.274],
      zoom: 5,
      minZoom: 3,
      maxZoom: 11,
      zoomControl: false,
      worldCopyJump: true,
      scrollWheelZoom: false,
      maxBounds: [[-85, -400], [85, 400]],
      attributionControl: true,
    })
    mapRef.current = map
    const sub = 'Basemap &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors · Weather <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0)'
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
    L.tileLayer(`${esri}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, { attribution: sub, maxZoom: 16 }).addTo(map)
    const labels = map.createPane('labels')
    labels.style.zIndex = '420'
    labels.style.pointerEvents = 'none'
    L.tileLayer(`${esri}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, { pane: 'labels', maxZoom: 16 }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    pinLayer.current = L.layerGroup().addTo(map)
    flow.current = new FlowLayer(map, layerRef.current, coarse ? 0.35 : 1)
    if (coarse) {
      map.dragging.disable()
      map.touchZoom.disable()
    }

    map.on('click', (e: L.LeafletMouseEvent) => {
      setWheel(true)
      map.scrollWheelZoom.enable()
      onPickRef.current({ lat: e.latlng.lat, lon: L.Util.wrapNum(e.latlng.lng, [-180, 180], true), label: 'Selected location' })
    })
    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      const p = flow.current?.probe(e.latlng)
      if (!p || !Number.isFinite(p.value)) return setHover(null)
      const l = layerRef.current
      const dirTxt = Number.isFinite(p.u) && Math.hypot(p.u, p.v) > 0.05 ? ` · from ${compass(fromBearing(p.u, p.v))}` : ''
      setHover({
        x: e.containerPoint.x,
        y: e.containerPoint.y,
        text: `${fmt(p.value, l.digits)} ${l.unit}`,
        sub: `${e.latlng.lat.toFixed(2)}°, ${L.Util.wrapNum(e.latlng.lng, [-180, 180], true).toFixed(2)}°${dirTxt}`,
      })
    })
    map.on('mouseout', () => setHover(null))

    // pause the animation when the map is off-screen
    const io = new IntersectionObserver(([en]) => flow.current?.setVisible(en.isIntersecting), { threshold: 0.02 })
    io.observe(el.current!)
    // container can be hidden (tab switch) or resized without a window resize
    const ro = new ResizeObserver(() => el.current && el.current.clientWidth > 0 && map.invalidateSize())
    ro.observe(el.current!)
    return () => {
      ro.disconnect()
      io.disconnect()
      flow.current?.destroy()
      map.remove()
      mapRef.current = null
    }
  }, [])

  /* ── data: refetch the lattice whenever the view leaves the fetched (padded) bounds ── */
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    let ctrl: AbortController | null = null
    let timer = 0
    const need = () => {
      const g = gridRef.current
      if (!g) return true
      const b = map.getBounds()
      const lonSpan = b.getEast() - b.getWest()
      const gSpan = g.east - g.west
      const inside = b.getSouth() >= g.south && b.getNorth() <= g.north && b.getWest() >= g.west && b.getEast() <= g.east
      return !inside || lonSpan < gSpan / 3.2 // zoomed in a lot → finer lattice
    }
    const load = (force = false) => {
      if (!force && !need()) return
      ctrl?.abort()
      ctrl = new AbortController()
      const b = map.getBounds().pad(0.25)
      let west = b.getWest()
      let east = b.getEast()
      if (east - west > 360) {
        west = -180
        east = 180
      }
      const bb = { west, east, south: Math.max(-80, b.getSouth()), north: Math.min(80, b.getNorth()) }
      setLoading(true)
      setError(null)
      fetchGrid(bb, COLS, ROWS, ctrl.signal)
        .then((g) => {
          const first = !gridRef.current
          gridRef.current = g
          flow.current?.setGrid(g)
          setGrid(g)
          if (first) setT(g.nowIndex)
          setLoading(false)
        })
        .catch((e) => {
          if (e?.name === 'AbortError') return
          setError('Live weather feed unavailable right now.')
          setLoading(false)
        })
    }
    const onMove = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => load(), 450)
    }
    load(true)
    map.on('moveend', onMove)
    return () => {
      map.off('moveend', onMove)
      clearTimeout(timer)
      ctrl?.abort()
    }
  }, [reload])

  useEffect(() => flow.current?.setLayer(layer), [layer])
  useEffect(() => flow.current?.setTime(t), [t, grid])

  /* ── timeline playback ── */
  useEffect(() => {
    if (!playing || !grid) return
    const id = window.setInterval(() => setT((v) => (v + 0.25 >= grid.times.length - 1 ? 0 : v + 0.25)), 70)
    return () => clearInterval(id)
  }, [playing, grid])

  /* ── site pins (live temperature) ── */
  useEffect(() => {
    const g = pinLayer.current
    if (!g) return
    g.clearLayers()
    sites?.forEach((s) => {
      const html = `<div class="wx-pin${pick.siteId === s.id ? ' is-on' : ''}"><b>${fmt(s.temp, 0)}°</b><span>${s.name}</span></div>`
      L.marker([s.lat, s.lon], { icon: L.divIcon({ className: '', html, iconSize: [0, 0] }), keyboard: true, title: s.name, riseOnHover: true })
        .on('click', (e) => {
          L.DomEvent.stopPropagation(e)
          onPickRef.current({ lat: s.lat, lon: s.lon, label: s.name, siteId: s.id })
        })
        .addTo(g)
    })
  }, [sites, pick.siteId])

  /* ── selected point marker ── */
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    pickMarker.current?.remove()
    if (pick.siteId) return
    pickMarker.current = L.marker([pick.lat, pick.lon], {
      icon: L.divIcon({ className: '', html: '<div class="wx-pick"></div>', iconSize: [0, 0] }),
      interactive: false,
    }).addTo(map)
  }, [pick])

  useEffect(() => {
    if (flyTo && mapRef.current) mapRef.current.flyTo([flyTo.lat, flyTo.lon], flyTo.zoom ?? Math.max(6, mapRef.current.getZoom()), { duration: 1.2 })
  }, [flyTo])

  /* ── touch devices: explicit "explore" mode so the page can still scroll ── */
  useEffect(() => {
    const map = mapRef.current
    if (!map || !coarse) return
    if (active) {
      map.dragging.enable()
      map.touchZoom.enable()
    } else {
      map.dragging.disable()
      map.touchZoom.disable()
    }
  }, [active])

  const disableWheel = useCallback(() => {
    setWheel(false)
    mapRef.current?.scrollWheelZoom.disable()
  }, [])

  /* ── place search ── */
  useEffect(() => {
    if (q.trim().length < 2) return setResults([])
    const c = new AbortController()
    const id = setTimeout(() => searchPlaces(q, c.signal).then(setResults).catch(() => {}), 300)
    return () => {
      clearTimeout(id)
      c.abort()
    }
  }, [q])

  const choose = (p: Place) => {
    setQ('')
    setResults([])
    mapRef.current?.flyTo([p.lat, p.lon], 7, { duration: 1.2 })
    onPick({ lat: p.lat, lon: p.lon, label: [p.name, p.admin, p.country].filter(Boolean).join(', ') })
  }

  const T = grid?.times.length ?? 0
  const curMs = grid ? grid.times[0] + t * 3_600_000 : Date.now()
  const lo = layer.stops[0][0]
  const hi = layer.stops[layer.stops.length - 1][0]
  // local-midnight ticks (works for half-hour time zones such as IST)
  const dayTicks = grid
    ? grid.times.map((ms, i) => ({ ms, i })).filter(({ ms, i }) => i > 0 && new Date(ms).getDate() !== new Date(grid.times[i - 1]).getDate())
    : []

  return (
    <div
      ref={wrap}
      className="wx-map relative h-[72svh] min-h-[460px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0a0f14]"
      onMouseLeave={disableWheel}
      {...(active && (wheel || coarse) ? { 'data-lenis-prevent': '' } : {})}
    >
      <div ref={el} className="absolute inset-0" aria-label="Live weather map" role="application" />

      {/* search */}
      <div className="absolute left-3 top-3 z-[1000] w-[min(320px,calc(100%-88px))]">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a place…"
          aria-label="Search a place"
          className="w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-[13px] text-white outline-none backdrop-blur-md placeholder:text-white/40 focus:border-[color:var(--accent)]"
        />
        {results.length > 0 && (
          <ul className="mt-1 overflow-hidden rounded-xl border border-white/10 bg-black/80 backdrop-blur-md">
            {results.map((r) => (
              <li key={`${r.lat},${r.lon}`}>
                <button onClick={() => choose(r)} className="block w-full px-3.5 py-2 text-left text-[13px] text-white/85 hover:bg-white/10">
                  {r.name} <span className="text-white/45">{[r.admin, r.country].filter(Boolean).join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* layer switcher */}
      <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-1 rounded-xl border border-white/10 bg-black/60 p-1 backdrop-blur-md" role="radiogroup" aria-label="Map layer">
        {LAYERS.map((l) => {
          const off = l.id === 'waves' && grid && !grid.hasWaves
          return (
            <button
              key={l.id}
              role="radio"
              aria-checked={l.id === layerId}
              onClick={() => setLayerId(l.id)}
              title={off ? 'No ocean in view' : l.label}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${l.id === layerId ? 'bg-[color:var(--accent)] font-medium text-black' : 'text-white/75 hover:bg-white/10'} ${off ? 'opacity-40' : ''}`}
            >
              <span className="w-3 text-center font-mono" aria-hidden>{l.icon}</span>
              <span className="max-sm:hidden">{l.label}</span>
            </button>
          )
        })}
      </div>

      {/* hover probe */}
      {hover && (
        <div className="pointer-events-none absolute z-[1000] -translate-x-1/2 rounded-lg border border-white/15 bg-black/80 px-2.5 py-1.5 text-center backdrop-blur" style={{ left: hover.x, top: hover.y - 54 }}>
          <div className="font-mono text-[13px] font-semibold text-white">{hover.text}</div>
          <div className="font-mono text-[10px] text-white/55">{hover.sub}</div>
        </div>
      )}

      {/* status */}
      {(loading || error) && (
        <div className="absolute left-1/2 top-3 z-[1000] -translate-x-1/2 rounded-full border border-white/10 bg-black/70 px-3 py-1.5 font-mono text-[11px] text-white/75 backdrop-blur max-sm:top-16">
          {error ? (
            <>
              {error}{' '}
              <button className="accent underline" onClick={() => setReload((r) => r + 1)}>Retry</button>
            </>
          ) : (
            <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--accent)]" />Loading live model fields…</span>
          )}
        </div>
      )}

      {/* touch: explore gate */}
      {coarse && !active && (
        <button onClick={() => setActive(true)} className="absolute inset-0 z-[999] grid place-items-center bg-black/25">
          <span className="btn btn-primary">Tap to explore the map</span>
        </button>
      )}
      {coarse && active && (
        <button onClick={() => setActive(false)} className="btn btn-ghost absolute left-3 top-16 z-[1000] !px-3 !py-1.5 !text-[12px]">Done</button>
      )}
      {!coarse && !wheel && (
        <div className="pointer-events-none absolute bottom-[108px] left-3 z-[1000] rounded-full bg-black/55 px-3 py-1 font-mono text-[10.5px] text-white/55">
          Click the map to pick a location & enable scroll-zoom
        </div>
      )}

      {/* timeline + legend */}
      <div className="absolute inset-x-3 bottom-3 z-[1000] flex flex-col gap-2 rounded-xl border border-white/10 bg-black/65 p-2.5 backdrop-blur-md sm:right-[64px]">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPlaying((p) => !p)}
            disabled={!grid}
            aria-label={playing ? 'Pause' : 'Play forecast'}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[color:var(--accent)] text-[12px] text-black"
          >
            {playing ? '❚❚' : '▶'}
          </button>
          <div className="relative min-w-0 flex-1">
            <input
              type="range"
              min={0}
              max={Math.max(1, T - 1)}
              step={0.25}
              value={t}
              onChange={(e) => (setPlaying(false), setT(Number(e.target.value)))}
              aria-label="Forecast time"
              className="wx-range w-full"
              disabled={!grid}
            />
            {grid && (
              <div className="pointer-events-none relative h-3 font-mono text-[9.5px] text-white/40">
                {dayTicks.map(({ ms, i }) => (
                  <span key={ms} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(i / (T - 1)) * 100}%` }}>
                    {new Date(ms).toLocaleDateString([], { weekday: 'short', day: 'numeric' })}
                  </span>
                ))}
                <span className="absolute top-[-14px] h-2 w-px bg-[color:var(--accent)]" style={{ left: `${(grid.nowIndex / (T - 1)) * 100}%` }} />
              </div>
            )}
          </div>
          <div className="hidden shrink-0 text-right sm:block">
            <div className="font-mono text-[12px] text-white">{fmtTime(curMs)}</div>
            <button className="font-mono text-[10px] text-[color:var(--accent)] hover:underline" onClick={() => grid && (setPlaying(false), setT(grid.nowIndex))}>
              {grid && Math.abs(t - grid.nowIndex) < 0.5 ? 'now' : '↺ jump to now'}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-white/60">
          <span className="sm:hidden text-white">{fmtTime(curMs)}</span>
          <span className="max-sm:hidden">{layer.label}</span>
          <span>{lo}</span>
          <span className="h-2 min-w-0 flex-1 rounded-full" style={{ background: cssGradient(layer) }} />
          <span>{hi}{hi === 32 || hi === 11 ? '+' : ''} {layer.unit}</span>
        </div>
      </div>
    </div>
  )
}
