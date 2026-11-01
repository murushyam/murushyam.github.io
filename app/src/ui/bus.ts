/** Tiny cross-component event bus (terminal → modal / form, CTA → modal). */
type Events = {
  'open-booking': void
  'prefill-contact': { topic: string; message?: string }
}

export function emit<K extends keyof Events>(name: K, detail?: Events[K]) {
  window.dispatchEvent(new CustomEvent(`cen:${name}`, { detail }))
}

export function on<K extends keyof Events>(name: K, fn: (detail: Events[K]) => void) {
  const h = (e: Event) => fn((e as CustomEvent).detail)
  window.addEventListener(`cen:${name}`, h)
  return () => window.removeEventListener(`cen:${name}`, h)
}
