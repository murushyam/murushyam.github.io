/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/index.html', './app/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        hero: ['Inter', 'system-ui', 'sans-serif'],
        sans: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        ink: { DEFAULT: '#05080a', 900: '#0a0f12', 800: '#111a1f' },
        canopy: '#7cf0b0',
        ember: '#ff8a3d',
        flare: '#ffd27a',
        rain: '#8fc6ff',
        moss: '#b6f36a',
      },
      letterSpacing: { hud: '0.18em' },
    },
  },
  plugins: [],
}
