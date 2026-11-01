import { SITE } from '../lib/config'

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-black/40 px-5 py-10 backdrop-blur-xl sm:px-10 lg:pl-48 lg:pr-16">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="font-display text-3xl italic">From flames to recovery.</div>
          <div className="mt-2 max-w-md text-[13px] text-white/55">
            The ecosystem you just scrolled through is generated procedurally in real time — GLSL shaders, instanced geometry and GPU particles, no 3D models.
          </div>
        </div>
        <div className="flex flex-col gap-1 font-mono text-[11px] text-white/45 md:items-end">
          <span>© {new Date().getFullYear()} {SITE.name}</span>
          <a className="link-u hover:text-white" href="/classic/">Classic portfolio →</a>
          <span>Telemetry shown in the HUD is simulated from the phase model.</span>
        </div>
      </div>
    </footer>
  )
}
