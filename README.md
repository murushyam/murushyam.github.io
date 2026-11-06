# Computational Earth Nexus — M. S. Shyam Sunder

A 3D interactive research portfolio: live weather analytics, research tools with links to their open code, and a contact hub.
As you scroll, a procedurally generated forest moves through five ecological phases, all rendered live in WebGL:

| Scroll | Phase | What happens |
|---|---|---|
| 0–20 % | **01 Pristine Canopy & Biome Equilibrium** | Lush canopy, crepuscular rays, pollen, boid birds & butterflies; cursor = wind vector, birds avoid the pointer |
| 20–40 % | **02 Extreme Atmospheric Stress & Desiccation** | White-gold sun, ochre/copper foliage, voronoi soil cracks, heat-shimmer post-FX amplified by scroll speed |
| 40–60 % | **03 Ignition, Wildfire Front & Pyro-convection** | West→east burn front, HDR embers, fBm smoke; cursor = updraft vortex; birds flee across the frustum |
| 60–80 % | **04 Pyrogenic Depletion, Convective Rain & Fallout** | Smouldering char, ash fallout, storm deck, lightning bolts + flashes, lens rain, puddles with rain & cursor ripples |
| 80–100 % | **05 Resilience, Post-Fire Succession & Rebirth** | Cool light, emerald sprouts & moss erupt from the soil, wildlife returns: *From Flames to Recovery* |

**Live:** https://murushyam.github.io/ · The previous static portfolio is preserved at [`/classic/`](classic/).

---

## Stack

- **Vite + React 18 + TypeScript + Tailwind CSS**
- **Three.js** via `@react-three/fiber` / `@react-three/drei`
- **Post-processing:** `@react-three/postprocessing` (Bloom, ACES tone mapping, vignette) and a custom `AtmosEffect` with heat shimmer, lens rain, god rays, chromatic fringe and grain
- **Scroll:** GSAP `ScrollTrigger` + `lenis` inertial scrolling
- **No 3D models.** Everything is procedural (GLSL noise, instancing, GPU particles), so the payload is about 380 kB gzipped.

## Architecture

```
app/
├─ index.html                 # Vite entry (source); built index.html is emitted to repo root
├─ public/                    # favicon, CV PDF (cv/MS_Shyam_Sunder_CV.pdf), .nojekyll
└─ src/
   ├─ lib/
   │  ├─ env.ts               # ★ phase engine: scroll → ecological drivers, shared uniforms U, CPU heightAt()
   │  ├─ scroll.ts            # Lenis ⇄ ScrollTrigger, pointer NDC + velocity, scrollToPhase()
   │  ├─ config.ts            # links + integration hooks (Cal.com, form endpoint, checkout URLs)
   │  └─ content.ts           # capabilities, products & tiers, engagements, publications
   ├─ shaders/
   │  ├─ common.ts            # shared uniforms, hash/value-noise/fBm, burnThreshold(), lighting & fog
   │  ├─ foliage.ts           # ★ canopy: dry → burn band → char → consumed → regrowth; wind + cursor push
   │  ├─ terrain.ts           # soil cracks (voronoi), char, puddles w/ rain + cursor ripples, moss
   │  ├─ grass.ts             # instanced blades + pioneer sprouts with overshoot "pop"
   │  ├─ particles.ts         # GPU billboards: pollen / embers / smoke / ash + screen-space vortex
   │  ├─ sky.ts               # gradient sky, sun disc, procedural cumulus → cumulonimbus, smoke deck
   │  ├─ birds.ts             # flapping instanced silhouettes
   │  └─ atmos.ts             # ★ post FX: heat shimmer, lens rain droplets & streaks, god rays
   ├─ scene/
   │  ├─ Experience.tsx       # <Canvas>, PerformanceMonitor adaptive DPR
   │  ├─ Director.tsx         # per-frame conductor: env → uniforms, camera rail, pointer picking, ripples
   │  ├─ Forest.tsx           # InstancedMesh trunks + broadleaf blobs + conifer cones
   │  ├─ Grass.tsx · Terrain.tsx · Sky.tsx · Particles.tsx · Boids.tsx · Lightning.tsx · Effects.tsx
   └─ ui/                     # HUD, Hero, PhaseBanner, Capabilities, Storefront (research tools + live demos),
      │                       # Engagement, Evidence, Terminal/Console, BookingModal, Footer
      ├─ WeatherNewsGlobe.tsx # "Real-time intelligence" section shell; lazy-loads weather/ near viewport
      └─ weather/
         ├─ WeatherMap.tsx    # ★ Leaflet map: layer switcher, 4-day timeline + playback, search, hover probe, site pins
         ├─ FlowLayer.ts      # ★ Windy-style canvas overlay: colour field + advected particle streaks
         ├─ scales.ts         # colour ramps (wind, waves, temperature, rain, humidity) → 256-entry LUTs
         ├─ Dashboard.tsx     # per-location analytics (KPIs, synced small multiples, daily outlook) + site-change board
         ├─ Charts.tsx        # SVG time-series with shared crosshair, sparklines
         ├─ Globe.tsx         # Three.js globe: Natural Earth land mask, live site markers, fly-to
         ├─ ScholarPanel.tsx  # OpenAlex citations / h-index / per-year chart, GitHub repos
         └─ WeatherHub.tsx    # tabs + shared state (selected location, live sites)
```

### Real-time intelligence (live data, no API keys)

| Feature | Source |
|---|---|
| Wind, temperature, rain, humidity fields (14×10 lattice over the view, hourly −24 h → +72 h) | Open-Meteo forecast API (multi-location request) |
| Waves (height + direction) | Open-Meteo marine API |
| Location dashboard (T, dew point, RH, VPD, wind/gusts, rain, pressure, radiation, waves, SST, PM₂.₅, AOD) | Open-Meteo forecast + marine + air-quality (CAMS) |
| Fire weather | Fosberg FFWI computed client-side from T/RH/wind |
| Place search | Open-Meteo geocoding |
| Basemap | Esri World Dark Gray (base + reference labels) |
| Citations, h-index | OpenAlex (author by ORCID; works from 2019 onward, because older records merged into the profile belong to other authors) |
| Repositories | GitHub REST API (unauthenticated, 60 req/h per visitor) |

The flow layer pre-computes, on each view change, the grid coordinates of every 5×5 px screen block. Each animation frame and timeline step then needs only cheap bilinear samples, and the particles read their velocity from those block arrays. The lattice is re-fetched only when the view leaves the padded bounds it covers or zooms in far, and results are cached for 20 minutes.

### Data flow

```
Lenis scroll ─► ScrollTrigger.progress ─► state.progress
                                             │  (damped in Director)
                                             ▼
                                   computeEnv(p) → env {dry, burn, fire, smoke, rain, wet, regrow, sun, fog, camera…}
                                             │
                     ┌───────────────────────┼─────────────────────────┐
                     ▼                       ▼                         ▼
       Shared uniforms U (one write/frame)  Boids / Lightning (CPU)   AtmosEffect uniforms
       → every ShaderMaterial by reference
```

All materials share the **same uniform objects**, so one write per frame updates the whole scene.
`burnThreshold(xz)` is a single GLSL function used by the foliage, trunks, grass and terrain. Every element ignites from the same west→east fire front.

### Performance

- `InstancedMesh` / `InstancedBufferGeometry` for trees, grass (≈17k blades), birds and every particle layer
- Particles animate entirely in the vertex shader. No per-frame CPU buffer uploads.
- Mobile (`pointer: coarse` or < 820 px): **80 % fewer particles**, fewer trees/blades, 3-octave noise, no Bloom or god rays, capped DPR
- drei `PerformanceMonitor` adapts DPR at runtime; `prefers-reduced-motion` disables smoothing, parallax and lightning
- The scene chunk is lazy-loaded after the DOM paints. The HUD updates text via refs, so React never re-renders per frame.
- **Lite version** (header button, `?lite=1`, remembered per browser, automatic on data-saver / ≤ 2 GB devices): no 3D scene, critters, smooth scroll, reveal animations or glass blur; the weather map loads on click. See [`app/src/lib/lite.ts`](app/src/lib/lite.ts).

### Live data files (GitHub Actions)

[`.github/workflows/update-data.yml`](.github/workflows/update-data.yml) runs [`scripts/update-data.mjs`](scripts/update-data.mjs) every 6 hours and on demand, and commits the results to `data/`:

| File | Source | Used by |
|---|---|---|
| `data/scholar.json` | Google Scholar profile (citations, h-index, i10, per year, per paper) | Publications section, Citations tab |
| `data/news.json` | Google News + Guardian RSS (climate, economy, disaster, India) | Climate Pulse |
| `data/disasters.json` | Wikidata death tolls (last year, last decade, India) | Climate Pulse |

A source that fails keeps its last good data and records `lastError`. Run locally with `node scripts/update-data.mjs [all|scholar|news|disasters]`. Repository setting needed once: **Settings → Actions → General → Workflow permissions → Read and write**.

**Climate Pulse** (`/?page=pulse`, [`app/src/ui/Pulse.tsx`](app/src/ui/Pulse.tsx)): overview dashboard (world, India, the visitor's own place: Open-Meteo weather and AQI, GDACS/USGS events within 1,500 km, local news), then horizontally scrolling news and week / month / year / decade disaster panels. Week and month come live from GDACS and USGS; Update buttons refetch live (news via rss2json, which rate-limits bursts of new feeds).

## Integrations (set at build time)

Create `.env.local` in the repo root:

```bash
VITE_CAL_LINK=murushyam/30min                         # Cal.com embed in the booking modal
VITE_FORM_ENDPOINT=https://formspree.io/f/xxxxxxx     # contact form POST (JSON)
```

When a hook is empty, the UI falls back to a pre-filled e-mail to `murushyam@gmail.com`.

## Develop & deploy

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + emit index.html and assets/ to the repo root
git add -A && git commit -m "…" && git push   # GitHub Pages serves main / (root)
```

The source lives in `app/`. The production bundle is written to the repository root, so GitHub Pages (branch `main`, folder `/`) serves it without any Actions or settings changes.

## Editing content without code

All page text lives in [`content.json`](content.json). The site loads it at runtime, so edits go live without a rebuild.

- **Admin panel:** open `https://murushyam.github.io/admin/` and sign in with a fine-grained GitHub token (repository `murushyam.github.io` only, permission **Contents: Read and write**, plus **Actions: Read and write** so the site's citation Update button can run the data workflow). Each save is one commit on `main`; GitHub Pages republishes in about a minute.
- **Custom sections:** `CUSTOM_SECTIONS` in the admin adds new sections (heading + cards with an optional button link) above the contact console.
- **Files:** the admin can replace the CV PDF and upload files to `/uploads/` (up to 95 MB each; larger files belong on a GitHub Release).
- **Software & downloads:** `DOWNLOADS` entries get an Upload button that commits the APK/installer and fills in its size and date.
- **Journal quartiles:** each publication has `quartile` (Q1–Q4) and `quartileNote` (source, e.g. "JCR 2023 · Environmental Sciences").
- **Showcase pages:** every capability, tool and publication title shows a hover preview and opens `/?work=<kind>:<id>` in a new tab. Fill `abstract`, `highlights`, `details`, `images` and `links` in the admin to enrich them.
- **YouTube:** `YOUTUBE` holds the channel link, channel id and featured videos.
- Run `npm run build` after code changes only; `content.json` is never overwritten by the build.
