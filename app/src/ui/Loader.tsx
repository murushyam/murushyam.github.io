import { useEffect, useState } from 'react'

export function Loader({ done }: { done: boolean }) {
  const [gone, setGone] = useState(false)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (done) {
      const t = setTimeout(() => setGone(true), 900)
      return () => clearTimeout(t)
    }
    const i = setInterval(() => setN((v) => Math.min(96, v + Math.random() * 14)), 90)
    return () => clearInterval(i)
  }, [done])
  if (gone) return null
  return (
    <div
      className={`fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#05080a] transition-opacity duration-700 ${done ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      role="status"
      aria-live="polite"
    >
      <div className="hud mb-4">Initialising biosphere · compiling shaders</div>
      <div className="h-px w-56 overflow-hidden bg-white/10">
        <div className="h-full bg-[color:var(--accent)] transition-[width] duration-200" style={{ width: `${done ? 100 : n}%` }} />
      </div>
      <div className="mt-3 font-mono text-[11px] text-white/50 tabular-nums">{(done ? 100 : n).toFixed(0).padStart(3, '0')}%</div>
    </div>
  )
}
