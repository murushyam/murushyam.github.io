import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Source lives in /app; the production build is emitted to the repository root
// so GitHub Pages (branch: main, folder: /) serves it with no extra settings.
export default defineConfig({
  root: resolve(__dirname, 'app'),
  base: '/',
  plugins: [react()],
  build: {
    outDir: resolve(__dirname),
    emptyOutDir: false,
    assetsDir: 'assets',
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
          motion: ['gsap', 'lenis'],
        },
      },
    },
  },
  server: { port: 5173, open: false },
})
