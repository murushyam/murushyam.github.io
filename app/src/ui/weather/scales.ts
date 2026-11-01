import type { FieldKey } from '../../lib/weather'

export type LayerId = 'wind' | 'waves' | 'temp' | 'rain' | 'rh'

type Stop = [number, string]
export type Layer = {
  id: LayerId
  label: string
  icon: string
  unit: string
  scalar: FieldKey | 'wind_speed' | 'wave_h'
  vector: 'wind' | 'wave'
  stops: Stop[]
  digits: number
}

// Meteorological conventions (as on Windy / ECMWF charts) – monotonic in lightness where possible.
export const LAYERS: Layer[] = [
  {
    id: 'wind', label: 'Wind', icon: '〰', unit: 'm/s', scalar: 'wind_speed', vector: 'wind', digits: 1,
    stops: [[0, '#2b3d73'], [2, '#2d5f9a'], [4, '#2b8ca3'], [6, '#2fa77c'], [8, '#6abd45'], [11, '#d6c638'], [14, '#e5913a'], [18, '#d64b45'], [24, '#a3307a'], [32, '#6b2e9c']],
  },
  {
    id: 'waves', label: 'Waves', icon: '≈', unit: 'm', scalar: 'wave_h', vector: 'wave', digits: 2,
    stops: [[0, '#1c2c57'], [0.5, '#22478a'], [1, '#2a6fb5'], [1.5, '#3597c4'], [2, '#4fb8b8'], [3, '#8fd08f'], [4, '#e2c457'], [6, '#e0733a'], [8, '#c13a4e'], [11, '#7e2a7c']],
  },
  {
    id: 'temp', label: 'Temperature', icon: '°', unit: '°C', scalar: 'temp', vector: 'wind', digits: 1,
    stops: [[-20, '#5a2e8c'], [-8, '#4256b3'], [0, '#3c86c7'], [8, '#3fb0c0'], [15, '#5fbf8a'], [21, '#a8c95a'], [26, '#e3c24f'], [31, '#e58b3a'], [36, '#d4483f'], [42, '#9c2445'], [48, '#5e1532']],
  },
  {
    id: 'rain', label: 'Rain', icon: '☂', unit: 'mm/h', scalar: 'precip', vector: 'wind', digits: 1,
    stops: [[0, '#00000000'], [0.1, '#1f3f6b80'], [0.5, '#2b6db0'], [1.5, '#3a9be0'], [3, '#57c8e8'], [6, '#7be0a8'], [10, '#e8d45a'], [20, '#e8763a'], [40, '#d03b8a']],
  },
  {
    id: 'rh', label: 'Humidity', icon: '%', unit: '%', scalar: 'rh', vector: 'wind', digits: 0,
    stops: [[0, '#8a3b1c'], [20, '#b8662e'], [35, '#d1a15a'], [50, '#a9b98a'], [65, '#5fa8a0'], [80, '#3a7fb8'], [100, '#2a4f9a']],
  },
]

function hex(h: string): [number, number, number, number] {
  const s = h.replace('#', '')
  const a = s.length === 8 ? parseInt(s.slice(6, 8), 16) : 255
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16), a]
}

/** 256-entry lookup table per layer for fast per-pixel colouring. */
export function buildLut(layer: Layer) {
  const st = layer.stops.map(([v, c]) => [v, ...hex(c)] as [number, number, number, number, number])
  const lo = st[0][0]
  const hi = st[st.length - 1][0]
  const lut = new Uint8ClampedArray(256 * 4)
  for (let i = 0; i < 256; i++) {
    const v = lo + ((hi - lo) * i) / 255
    let k = 0
    while (k < st.length - 2 && v > st[k + 1][0]) k++
    const a = st[k]
    const b = st[k + 1]
    const f = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0] || 1)))
    for (let c = 0; c < 4; c++) lut[i * 4 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f
  }
  return { lut, lo, hi }
}

export function cssGradient(layer: Layer) {
  const lo = layer.stops[0][0]
  const hi = layer.stops[layer.stops.length - 1][0]
  return `linear-gradient(90deg, ${layer.stops.map(([v, c]) => `${c} ${(((v - lo) / (hi - lo)) * 100).toFixed(1)}%`).join(', ')})`
}
