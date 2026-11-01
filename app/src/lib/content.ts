/*
 * Every claim on this page should be checkable against the CV, ORCID, OpenAlex or GitHub.
 * Word things exactly as they happened (e.g. "presented at", not "keynote").
 */

export const OPEN_TO = 'Open to remote climate-risk & AI research roles · postdoc / research scientist'

export const HERO_STATS = [
  { value: '6+', label: 'Peer-reviewed publications', detail: 'Phys. Chem. Earth · Mausam · AI (MDPI) · AAQR · Acta Geophys.' },
  { value: '6+', label: 'Years computational research', detail: 'NIT Rourkela · IIT Madras · GeoSI' },
  { value: 'MIT', label: 'Open-source research code', detail: 'PACI-ICPDA (ACID-FTS) · kernel-fire-precursors' },
  { value: '★', label: 'Best Presentation Award', detail: 'TROPMET-2023 National Symposium, Jaipur' },
]

export const CAPABILITIES = [
  {
    code: 'CAP-01',
    title: 'Physics-Guided AI & Causal Discovery',
    lede: 'Forecasting models that respect thermodynamics and recover the causal wiring of the Earth system — not just its correlations.',
    frameworks: ['ACID-FTS', 'PCMCI+', 'SHAP / LIME', 'PINNs', 'LSTM / Transformers'],
    impact: [
      'Multi-horizon forest-fire danger forecasting (1, 7, 14 and 30-day horizons)',
      'Heatwave–drought–fire compound-event analysis (Uttarakhand 2022)',
      'Wildfire impacts on surface energy fluxes and land–atmosphere coupling (Similipal)',
    ],
    metric: { k: 'Published', v: 'PCE 2025 · Mausam 2025', note: 'Similipal fire flux impacts · Uttarakhand recovery' },
    accent: 'canopy',
  },
  {
    code: 'CAP-02',
    title: 'Quantum Machine Learning for Earth Systems',
    lede: 'Exploring what quantum reservoirs and quantum kernels can — and cannot yet — add to chaotic climate and fire-weather signals.',
    frameworks: ['Quantum Reservoir Computing', 'Quantum kernels', 'Classiq SDK (Qmod)', 'PennyLane', 'Qiskit'],
    impact: [
      'Benchmarking quantum reservoirs against LSTM / ESN baselines for fire-weather series (thesis work, ongoing)',
      'Leakage-controlled quantum-vs-classical kernel benchmark (kernel-fire-precursors)',
      'Womanium 2024 project: classically verifiable quantum advantage from a computational Bell test',
    ],
    metric: { k: 'Fellowship', v: 'Womanium 2024', note: 'Quantum + AI Fellow · QWorld QCobalt & QNickel certified' },
    accent: 'rain',
  },
  {
    code: 'CAP-03',
    title: 'Multi-Sensor Earth Observation & Hydro-Meteorology',
    lede: 'From airborne hyperspectral cubes to radar interferometry and mesoscale chemistry models.',
    frameworks: ['Google Earth Engine', 'AVIRIS-NG', 'Sentinel-2', 'MODIS', 'ERA5', 'WRF-Chem', 'DInSAR / PSInSAR'],
    impact: [
      'Bio-optical water-quality retrieval — Vembanad Lake (CDOM, Chl-a, TSS)',
      'Ground-subsidence mapping with radar interferometry (IIT Madras, ONGC area)',
      'Similipal & Uttarakhand wildfire impact and recovery mapping (SAVI / VCI)',
    ],
    metric: { k: 'Field-to-orbit', v: 'LiDAR · DGPS · TDR', note: 'ground truth to satellite' },
    accent: 'flare',
  },
] as const

export type Tool = {
  id: string
  name: string
  type: string
  tagline: string
  capability: string
  stack: string[]
  status: string
  /** one honest sentence on maturity */
  maturity: string
  demo?: 'fts' | 'qrc' | 'spectral' | 'vision'
  repo?: string
  related?: { label: string; href: string }[]
}

const GH = 'https://github.com/murushyam'

export const TOOLS: Tool[] = [
  {
    id: 'acid-fts',
    name: 'ACID-FTS',
    type: 'Python research framework',
    tagline: 'Adaptive causal-informed fuzzy time-series forecasting',
    capability:
      'Multi-phase pipeline that forecasts the Fire Weather Index, active-fire count and burnt area at 1, 7, 14 and 30-day horizons: VMD-fuzzy models, PCMCI causal driver selection, causal attention, error stacking and conformal prediction intervals, with Wilcoxon significance testing.',
    stack: ['Python', 'PCMCI', 'VMD', 'Fuzzy time series', 'Conformal prediction'],
    status: 'Open source · MIT',
    maturity: 'Doctoral research code (repository: PACI-ICPDA), presented at ONCE-2026.',
    demo: 'fts',
    repo: `${GH}/PACI-ICPDA`,
    related: [{ label: 'FWI forecasting — Hérault', href: `${GH}/IFM_Forecasting_Herault` }],
  },
  {
    id: 'kernel-fire',
    name: 'kernel-fire-precursors',
    type: 'Python research package',
    tagline: 'Distribution-level meteorological precursors of wildfire',
    capability:
      'Tests whether soil-moisture, VPD, temperature, wind and vegetation distributions shift before fire (MMD permutation tests, kernel changepoints), uses kernel mean embeddings for distribution regression, and runs a leakage-controlled quantum-vs-classical kernel benchmark with spatiotemporal blocked CV. Regions: Uttarakhand, Odisha, California.',
    stack: ['MMD', 'Kernel mean embeddings', 'GP-UCB', 'Blocked CV', 'Quantum kernels (simulated)'],
    status: 'Open source · in development',
    maturity: 'Core modules work; no results are claimed yet.',
    repo: `${GH}/kernel-fire-precursors`,
  },
  {
    id: 'qrc',
    name: 'Quantum reservoir forecasting',
    type: 'Thesis research',
    tagline: 'Quantum reservoirs for fire-weather time series',
    capability:
      'Quantum reservoir computing for long-term fire-weather forecasting, run on simulators via Classiq and PennyLane and compared with classical LSTM and echo-state baselines.',
    stack: ['PennyLane', 'Classiq Qmod', 'Qiskit'],
    status: 'Research in progress',
    maturity: 'Code not yet public; related quantum work from the Womanium 2024 programme is linked.',
    demo: 'qrc',
    related: [
      { label: 'Womanium 2024 project', href: `${GH}/womanium_final` },
      { label: 'Quantum algorithms', href: `${GH}/Novel_Quantum_algorithms` },
    ],
  },
  {
    id: 'hyperhydro',
    name: 'Hyperspectral water quality',
    type: 'Research method',
    tagline: 'Inland water quality from airborne & satellite spectra',
    capability:
      'Retrieval of CDOM, chlorophyll-a and suspended sediments over Vembanad Lake from AVIRIS-NG and Sentinel-2 using QAA and bio-optical inversion.',
    stack: ['AVIRIS-NG', 'Sentinel-2', 'QAA', 'Earth Engine'],
    status: 'Research method',
    maturity: 'Applied in a study; not packaged as software.',
    demo: 'spectral',
  },
  {
    id: 'autosat',
    name: 'Satellite scene description',
    type: 'Collaborative research, 2024',
    tagline: 'LLM + retrieval for wildfire imagery',
    capability:
      'Automated natural-language descriptions of California forest-fire satellite imagery using large language models with retrieval-augmented generation.',
    stack: ['Vision-language models', 'RAG', 'Sentinel / Landsat'],
    status: 'Prototype',
    maturity: 'Research prototype from a 2024 collaboration; not publicly released.',
    demo: 'vision',
  },
]

export const ENGAGEMENTS = [
  {
    k: '01',
    title: 'Postdoctoral & Research Roles',
    for: 'University labs · national centres · climate-risk teams · remote',
    body: 'Looking for postdoctoral or research-scientist roles in AI for climate resilience, wildfire and fire-weather modelling, and Earth observation — on-site or remote.',
    bullets: ['Reproducible research pipelines', 'Proposal & manuscript writing', 'Student mentoring'],
    cta: 'Discuss a position',
    subject: '[Research role] Opportunity for Shyam Sunder',
  },
  {
    k: '02',
    title: 'Research Collaboration',
    for: 'Research groups · agencies · geospatial & climate-risk teams',
    body: 'WRF-Chem runs, causal and explainable ML pipelines, hyperspectral processing and radar interferometry, delivered as documented, reproducible analyses.',
    bullets: ['WRF / WRF-Chem simulations', 'Causal & explainable ML', 'Hyperspectral + DInSAR/PSInSAR analytics'],
    cta: 'Propose a project',
    subject: '[Collaboration] Project enquiry',
  },
  {
    k: '03',
    title: 'Talks & Seminars',
    for: 'Conferences · departments · summer schools',
    body: 'Trustworthy AI for environmental extremes, and what quantum machine learning can — and cannot yet — do for Earth system science.',
    bullets: ['Presented at AGU Fall Meeting 2024, TROPMET 2023 & 2024, ONCE-2026, IICAQM-2022', 'Best Presentation Award — TROPMET-2023'],
    cta: 'Invite to speak',
    subject: '[Talk] Invitation',
  },
]

export const PUBLICATIONS = [
  { y: 2025, venue: 'Physics and Chemistry of the Earth', title: 'Impacts of wildfire over land and atmosphere in Similipal Biosphere Reserve, Odisha, India' },
  { y: 2025, venue: 'Mausam 76(4)', title: 'From flames to recovery: ecosystem resilience in Uttarakhand’s 2022 forest fires' },
  { y: 2023, venue: 'AI 4(4) · MDPI', title: 'Unveiling the transparency of prediction models for spatial PM2.5 over Singapore with explainable AI' },
  { y: 2023, venue: 'Acta Geophysica', title: 'Seasonal analysis of long-term (1970–2020) rainfall variability — Mahi River Basin' },
  { y: 2022, venue: 'Aerosol and Air Quality Research', title: 'Then and Now: COVID-19 lockdown misfire atmospheric methane over India' },
  { y: 2023, venue: 'Springer · Book chapter', title: 'Aerosols variability over Nigeria with a focus on changes after COVID-19' },
]

export const RECOGNITION = [
  'Best Presentation Award — TROPMET-2023, Jaipur',
  'Doctoral Research Fellowship, Ministry of Education, Govt. of India (2021–)',
  'Womanium Quantum + AI Fellow (2024)',
  'Selected: NSF AI2ES / NCAR Trustworthy AI for Environmental Science Summer School (2022)',
  'Selected: 4th ECMWF / ESA / EUMETSAT Atmospheric Composition Training School (2022)',
  'Selected: IEEE GRSS IADF School on Computer Vision for Earth Observation (2022)',
  'QWorld / Womanium QCobalt & QNickel · PennyLane QML Challenge · Classiq certifications (2024)',
  'Presenter — AGU Fall Meeting 2024',
  'Member — Indian Meteorological Society (2024–)',
]
