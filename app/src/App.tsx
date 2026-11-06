import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Component, lazy, ReactNode, Suspense, useEffect, useState } from 'react'
import { reducedMotion } from './lib/env'
import { lite } from './lib/lite'
import { initSmoothScroll } from './lib/scroll'
import { BookingModal } from './ui/BookingModal'
import { Capabilities } from './ui/Capabilities'
import { ScholarProvider } from './ui/CitationMetrics'
import { Console } from './ui/Console'
import { Critters } from './ui/Critters'
import { CustomSections } from './ui/CustomSections'
import { Downloads } from './ui/Downloads'
import { Engagement } from './ui/Engagement'
import { Evidence } from './ui/Evidence'
import { Footer } from './ui/Footer'
import { Hero } from './ui/Hero'
import { HoverPreview } from './ui/HoverPreview'
import { Hud } from './ui/Hud'
import { Loader } from './ui/Loader'
import { PhaseBanner } from './ui/PhaseBanner'
import { ShareSection } from './ui/ShareSection'
import { Storefront } from './ui/Storefront'
import { WeatherNewsGlobe } from './ui/WeatherNewsGlobe'
import { YouTubeSection } from './ui/YouTubeSection'

const Experience = lazy(() => import('./scene/Experience'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [webgl] = useState(hasWebGL)
  const [sceneFailed, setSceneFailed] = useState(false)

  useEffect(() => {
    const dispose = initSmoothScroll()
    // section reveal choreography
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        if (reducedMotion) return
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: 1.1,
          ease: 'power3.out',
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 88%' },
        })
      })
    })
    const t = setTimeout(() => setReady(true), 3500) // never block content on the GPU
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    return () => {
      ctx.revert()
      dispose()
      clearTimeout(t)
      window.removeEventListener('load', refresh)
    }
  }, [])

  const fallback = lite || !webgl || sceneFailed
  const hideUi = new URLSearchParams(window.location.search).get('ui') === '0'

  return (
    <>
      <a href="#capabilities" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] btn btn-primary">
        Skip to content
      </a>
      {fallback ? (
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_70%_20%,#1f4a3a_0%,#0b1512_45%,#05080a_100%)]" aria-hidden />
      ) : (
        <SceneBoundary onError={() => setSceneFailed(true)}>
          <Suspense fallback={null}>
            <Experience onReady={() => setReady(true)} />
          </Suspense>
        </SceneBoundary>
      )}
      <div className="scrim" aria-hidden />
      {!lite && <Loader done={ready || fallback} />}
      <Hud />
      <ScholarProvider>
      <main className={`relative z-10 ${hideUi ? 'invisible' : ''}`}>
        <Hero />
        <PhaseBanner index={1} />
        <Capabilities />
        <PhaseBanner index={2} />
        <Storefront />
        <Downloads />
        <PhaseBanner index={3} />
        <Engagement />
        <Evidence />
        <CustomSections />
        <PhaseBanner index={4} />
        <Console />
        <WeatherNewsGlobe />
        <YouTubeSection />
        <ShareSection />
      </main>
      </ScholarProvider>
      <Footer />
      <BookingModal />
      <HoverPreview />
      {!hideUi && !lite && <Critters />}
    </>
  )
}
