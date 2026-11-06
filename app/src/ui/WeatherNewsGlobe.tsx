import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { lite } from '../lib/lite'
import { SectionHead } from './SectionHead'

const WeatherHub = lazy(() => import('./weather/WeatherHub'))

/**
 * Real-time intelligence: Windy-style live wind/wave/temperature map (Leaflet + canvas flow field),
 * per-location analytics, live research-site changes, 3D globe and live citation metrics.
 * The heavy bundle (Leaflet, globe) is only fetched when the section approaches the viewport.
 */
export function WeatherNewsGlobe() {
  const ref = useRef<HTMLElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (lite) return // lite version: the map (Leaflet + globe) loads only when asked
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: '900px 0px' })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])

  return (
    <section ref={ref} id="weather-globe" className="relative px-4 py-24 sm:px-10 lg:pl-48 lg:pr-16" aria-labelledby="weather-globe-h">
      <SectionHead
        kicker="Extra · Real-time intelligence"
        title={<span id="weather-globe-h">Live weather, waves <em className="text-white/60">& research telemetry</em></span>}
        lede="Live model fields from Open-Meteo, animated like a forecast desk: wind, waves, temperature, rain and humidity, with a 4-day timeline. Click anywhere for a full analytics dashboard, or follow my research sites as conditions change."
      />
      {near ? (
        <Suspense fallback={<div className="mt-10 h-[72svh] min-h-[460px] animate-pulse rounded-2xl border border-white/10 bg-white/[0.02]" />}>
          <WeatherHub />
        </Suspense>
      ) : (
        <div className="mt-10 flex h-[72svh] min-h-[460px] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02]">
          {lite && (
            <button className="btn btn-primary" onClick={() => setNear(true)}>
              Load live weather map
            </button>
          )}
        </div>
      )}
    </section>
  )
}
