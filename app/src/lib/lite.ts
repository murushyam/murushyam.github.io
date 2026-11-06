/**
 * Lite mode: no 3D forest, no pandas/butterflies, no smooth-scroll or reveal animations, no glass
 * blur, and the live weather map loads only on request. Chosen with the header button (remembered
 * in localStorage) or `?lite=1` / `?lite=0`; on first visit it is switched on automatically for
 * data-saver connections and low-memory devices.
 */
const KEY = 'site_lite'

function detect(): boolean {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search).get('lite')
  if (q === '1' || q === '0') return q === '1'
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === '1' || saved === '0') return saved === '1'
  } catch {
    /* storage blocked */
  }
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  return !!nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2)
}

export const lite = detect()
if (lite && typeof document !== 'undefined') document.documentElement.classList.add('lite')

/** Switch modes. The 3D scene is only built at start-up, so this reloads the page. */
export function setLite(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* storage blocked: fall back to the URL flag */
  }
  const u = new URL(window.location.href)
  u.searchParams.delete('lite')
  try {
    if (localStorage.getItem(KEY) !== (on ? '1' : '0')) u.searchParams.set('lite', on ? '1' : '0')
  } catch {
    u.searchParams.set('lite', on ? '1' : '0')
  }
  window.location.replace(u.toString())
}
