# REA Reverse Engineering Analysis Report
**Target Subject:** `murushyam.github.io`  
**Provider:** REA JavaScript Application Analyzer (`rea-agents@6.7.0/6.8.0`, `morluto/rea`)  
**Evidence Identifier:** `ev_c3a7035f08e911be1a0b76386d7360df390fec0bf0ac85ae59232b4c2201f987`  
**Root Artifact SHA-256:** `b008b4a50d5133f98e0b11acac7bdd626faa8adc3a01d766b501bc175441afd7`  
**Semantic Graph ID:** `jsrg_d14cc0adda3a0d3a8b3f082bf82842f3c6ffd956ff294daebc9b5c398945ee22`  

---

## 1. Application Overview & Architecture
This application is the personal doctoral portfolio and 3D Earth System / Quantum AI simulation website of **M. S. Shyam Sunder** (PhD Candidate in Earth and Atmospheric Sciences, NIT Rourkela).

- **Type:** Static Client-side Web Application (HTML5, CSS3, Vanilla ES6 JavaScript, WebGL, Web Audio API).
- **Core 3D Engine:** Three.js (`r128`).
- **Data Ingestion:** RESTful JSON querying against OpenAlex & CrossRef APIs.
- **Persistence:** Browser `localStorage` for sync timestamps and publication counts.

---

## 2. REA Application Graph Breakdown
- **Total Nodes:** 38
  - **Endpoints (18):**
    - `https://api.openalex.org/works?filter=author.orcid:0000-0002-9964-6199` (OpenAlex Scholarly Engine)
    - `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js` (Three.js CDN fallback)
    - 16 WebGL context extensions (`OES_vertex_array_object`, `WEBGL_lose_context`, `ANGLE_instanced_arrays`, `EXT_texture_filter_anisotropic`, etc.)
  - **Modules (7):**
    - `js/main.js` (UI orchestration, 3D card tilt physics, Web Audio synthesizer)
    - `js/details.js` (Domain research data, dynamic SVG telemetry, LaTeX formulations)
    - `js/earth3d.js` (Three.js WebGL planetary dot-matrix globe & wildfire flux plumes)
    - `js/quantum3d.js` (Bloch Sphere wireframe & Quantum Reservoir Computing lattice)
    - `js/scraper.js` (Live scholarly scraping terminal daemon)
    - `js/vendor/OrbitControls.js`
    - `js/vendor/three.min.js`
  - **Storage Targets (2):**
    - `last_scraped_papers_count` (`localStorage.setItem` in `js/scraper.js`)
    - `last_scraped_timestamp` (`localStorage.setItem` in `js/scraper.js`)
- **Total Edges:** 54
  - `calls`: 28
  - `contains`: 17
  - `loads`: 6
  - `persists_to`: 2
  - `maps_to`: 1

---

## 3. Mathematical & Empirical Models Recovered
1. **Surface Energy Balance & Turbulent Fluxes:**
   $$R_n - G = H + \lambda E$$
   Bowen Ratio shift under extreme burn:
   $$\beta = \frac{H}{\lambda E} \quad (0.44 \longrightarrow 4.02)$$

2. **Vapor Pressure Deficit (VPD - Tetens Formula):**
   $$\text{VPD} = e_s(T_a) - e_a = 0.6108 \exp\left(\frac{17.27 T_a}{T_a + 237.3}\right) (1 - \text{RH})$$

3. **Vegetation Regeneration Indices:**
   $$\text{SAVI} = \frac{\text{NIR} - \text{Red}}{\text{NIR} + \text{Red} + L} (1 + L) \quad (L = 0.5)$$
   $$\text{VCI} = \frac{\text{NDVI} - \text{NDVI}_{\min}}{\text{NDVI}_{\max} - \text{NDVI}_{\min}} \times 100$$

4. **Quantum Reservoir Computing (QRC) Fibonacci Sphere:**
   $$\phi = \arccos\left(-1 + \frac{2i}{N}\right), \quad \theta = \sqrt{N\pi} \cdot \phi$$

---

## 4. Local Preview & Development
To preview the website locally from this directory:
```bash
python -m http.server 8080
```
Then navigate to `http://localhost:8080/` in any browser.
