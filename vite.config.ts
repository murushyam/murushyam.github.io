import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Source lives in /app; the production build is emitted to the repository root
// so GitHub Pages (branch: main, folder: /) serves it with no extra settings.
export default defineConfig({
  root: resolve(__dirname, 'app'),
  base: '/',
  plugins: [
    react(),
    {
      // content.json lives at the repo root (outside the Vite root) and is edited from /admin/
      name: 'serve-root-content',
      configureServer(server) {
        server.middlewares.use('/content.json', (_req, res) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(readFileSync(resolve(__dirname, 'content.json')))
        })
        // data/*.json is written by scripts/update-data.mjs (GitHub Actions)
        server.middlewares.use('/data', (req, res, next) => {
          const name = (req.url ?? '').split('?')[0].replace(/^\//, '')
          if (!/^[\w-]+\.json$/.test(name)) return next()
          res.setHeader('Content-Type', 'application/json')
          res.end(readFileSync(resolve(__dirname, 'data', name)))
        })
      },
    },
  ],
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
