export const HERO_STATS = [
  { value: '6+', label: 'Peer-reviewed publications', detail: 'Phys. Chem. Earth · Mausam · AI (MDPI) · AAQR · Acta Geophys.' },
  { value: '6+', label: 'Years computational research', detail: 'NIT Rourkela · IIT Madras · GeoSI · IIST' },
  { value: 'Lead', label: 'Developer — ACID-FTS & quantum climate algorithms', detail: 'Causal fuzzy forecasting · QRC' },
  { value: '★', label: 'Best Presentation Award', detail: 'TROPMET-2023 National Symposium' },
]

export const CAPABILITIES = [
  {
    code: 'CAP-01',
    title: 'Physics-Guided AI & Causal Discovery',
    lede: 'Forecasting models that respect thermodynamics and recover the causal wiring of the Earth system — not just its correlations.',
    frameworks: ['ACID-FTS', 'PCMCI+', 'JEPA', 'SHAP / LIME', 'PINNs', 'LSTM / Transformers'],
    impact: [
      'Multi-horizon extreme wildfire danger forecasting (1–30 day early warning)',
      'Heatwave–drought–fire compound-event nexus attribution',
      'Pre-monsoon convective thunderstorm prediction over NE India',
    ],
    metric: { k: 'Bowen ratio β', v: '0.44 → 4.02', note: 'flux regime shift captured across burn' },
    accent: 'canopy',
  },
  {
    code: 'CAP-02',
    title: 'Quantum Machine Learning for Earth Systems',
    lede: 'Quantum reservoir computing for chaotic, multi-decadal climate signals — engineered for today’s NISQ hardware.',
    frameworks: ['Quantum Reservoir Computing', 'Classiq SDK (Qmod)', 'PennyLane', 'Qiskit', 'QWorld · Womanium certified'],
    impact: [
      'Long-term fire-weather forecasting beyond classical LSTM baselines',
      'Non-linear multi-decadal climate dynamics in compact quantum feature spaces',
      'Attention + quantum hybrids for multi-temporal satellite change detection',
    ],
    metric: { k: 'Collaboration', v: 'U. Basel · QC2', note: 'quantum algorithms research partnership' },
    accent: 'rain',
  },
  {
    code: 'CAP-03',
    title: 'Multi-Sensor Earth Observation & Hydro-Meteorology',
    lede: 'From airborne hyperspectral cubes to radar interferometry and mesoscale chemistry models — fused into one decision surface.',
    frameworks: ['Google Earth Engine', 'AVIRIS-NG', 'Sentinel-2', 'MODIS', 'ERA5', 'WRF-Chem', 'DInSAR / PSInSAR'],
    impact: [
      'Bio-optical water-quality retrieval — Vembanad Lake (CDOM, Chl-a, TSS, phosphate)',
      'Fire-driven carbon pool depletion tracing across Indian forest ecosystems',
      'Similipal & Uttarakhand wildfire impact and recovery mapping (SAVI / VCI)',
    ],
    metric: { k: 'Field-to-orbit', v: 'LiDAR · DGPS · TDR', note: 'ground truth to satellite constellation' },
    accent: 'flare',
  },
] as const

export type Tier = { name: string; price: string; note: string; features: string[]; cta: string }
export type Product = {
  id: string
  name: string
  type: string
  tagline: string
  capability: string
  stack: string[]
  status: string
  demo: 'fts' | 'qrc' | 'spectral' | 'vision'
  tiers: Tier[]
}

export const PRODUCTS: Product[] = [
  {
    id: 'acid-fts',
    name: 'ACID-FTS Engine',
    type: 'Enterprise Python / Julia package & REST API',
    tagline: 'Adaptive Causal-Informed Fuzzy Time Series',
    capability:
      'Domain-constrained fuzzy time-series forecasting for climate extremes and multi-horizon wildfire risk, with causal-driver selection and calibrated uncertainty bands.',
    stack: ['Python', 'Julia', 'FastAPI', 'PCMCI+', 'ICPDA partitioning'],
    status: 'Early access',
    demo: 'fts',
    tiers: [
      { name: 'Academic', price: 'Free', note: 'non-commercial research', features: ['Core forecasting library', 'Example notebooks', 'Citation licence'], cta: 'Request academic key' },
      { name: 'Commercial', price: 'Licence', note: 'per organisation', features: ['Hosted REST API', 'Multi-horizon risk endpoints', 'Priority support'], cta: 'Buy commercial licence' },
      { name: 'Enterprise', price: 'Quote', note: 'on-prem / sovereign', features: ['Custom causal drivers', 'On-prem deployment', 'Model validation report'], cta: 'Talk to sales' },
    ],
  },
  {
    id: 'geoquantum-qrc',
    name: 'GeoQuantum QRC Toolkit',
    type: 'Hybrid classical–quantum SDK',
    tagline: 'Quantum reservoirs for environmental telemetry',
    capability:
      'Quantum reservoir computing pipelines optimised for environmental time-series and remote-sensing telemetry — simulator-first, hardware-ready via Classiq & PennyLane back-ends.',
    stack: ['PennyLane', 'Classiq Qmod', 'Qiskit', 'JAX'],
    status: 'Source-available',
    demo: 'qrc',
    tiers: [
      { name: 'Source-available', price: 'Free', note: 'research & evaluation', features: ['Reservoir circuits library', 'Benchmarks vs. LSTM / ESN', 'Community support'], cta: 'Request repository access' },
      { name: 'Enterprise consulting', price: 'Quote', note: 'engagement-based', features: ['Use-case feasibility study', 'Hardware back-end tuning', 'Team workshop'], cta: 'Book consulting' },
    ],
  },
  {
    id: 'hyperhydro',
    name: 'HyperHydro Bio-Optical Suite',
    type: 'Automated cloud GIS processing pipeline',
    tagline: 'Inland water quality from orbit & air',
    capability:
      'High-resolution retrieval of CDOM, Chl-a, TSS and phosphate from hyperspectral and multispectral airborne & satellite sensors using QAA and bio-optical inversion.',
    stack: ['Earth Engine', 'AVIRIS-NG', 'Sentinel-2', 'QAA', 'COG / STAC'],
    status: 'Pilot deployments',
    demo: 'spectral',
    tiers: [
      { name: 'SaaS', price: 'Subscription', note: 'per water body / month', features: ['Automated scene ingestion', 'Parameter maps & alerts', 'STAC catalogue export'], cta: 'Start subscription' },
      { name: 'Custom deployment', price: 'Quote', note: 'agency / utility', features: ['Site-specific calibration', 'Field campaign design', 'Private cloud install'], cta: 'Scope a deployment' },
    ],
  },
  {
    id: 'autosat-vision',
    name: 'Auto-Sat Vision Lab',
    type: 'Multimodal AI & spatial RAG tool',
    tagline: 'Satellite scenes, summarised for responders',
    capability:
      'Automatic natural-language environmental scene summarisation and situational awareness for crisis responders — grounded with spatial retrieval-augmented generation.',
    stack: ['Vision-language models', 'Spatial RAG', 'PostGIS', 'Sentinel / Landsat'],
    status: 'Prototype',
    demo: 'vision',
    tiers: [
      { name: 'Pilot', price: 'Quote', note: 'agencies & NGOs', features: ['Event-scoped deployment', 'Custom report templates', 'Analyst training'], cta: 'Request pilot' },
      { name: 'API', price: 'Usage-based', note: 'developers', features: ['Scene → brief endpoint', 'Geo-grounded citations', 'Webhook alerts'], cta: 'Join API waitlist' },
    ],
  },
]

export const ENGAGEMENTS = [
  {
    k: '01',
    title: 'Postdoctoral & Research Leadership',
    for: 'University labs · national centres · funded consortia',
    body: 'Spearheading funded initiatives in AI for climate resilience, quantum Earth observation and wildfire modelling — from proposal architecture to publication and open tooling.',
    bullets: ['Grant & proposal co-design', 'Lab tooling + reproducible pipelines', 'Student mentoring'],
    cta: 'Discuss a position',
    subject: '[Research leadership] Opportunity for Dr. Shyam Sunder',
  },
  {
    k: '02',
    title: 'Specialised Technical Consulting',
    for: 'Government bodies · geospatial & climate-risk startups',
    body: 'Custom WRF-Chem runs, causal ML pipeline engineering, hyperspectral processing and radar interferometry, delivered as validated, documented products.',
    bullets: ['WRF / WRF-Chem simulation campaigns', 'Causal & explainable ML pipelines', 'Hyperspectral + DInSAR/PSInSAR analytics'],
    cta: 'Scope a project',
    subject: '[Consulting] Project enquiry',
  },
  {
    k: '03',
    title: 'Keynotes & Invited Talks',
    for: 'Conferences · summer schools · industry forums',
    body: 'Trustworthy AI for environmental extremes, and what quantum machine learning can — and cannot yet — do for Earth system science.',
    bullets: ['AGU · TROPMET · ONCE speaker', 'Hands-on QML workshops', 'Executive briefings'],
    cta: 'Invite to speak',
    subject: '[Speaking] Invitation',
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
  'Best Presentation Award — TROPMET-2023',
  'MoE Doctoral Research Fellowship, Govt. of India',
  'NSF AI2ES / NCAR Trustworthy AI for Environmental Science',
  'ECMWF / ESA / EUMETSAT Atmospheric Composition School',
  'IEEE GRSS CV4EO School',
  'QWorld · Womanium · PennyLane · Classiq quantum certifications',
  'AGU Fall Meeting 2024 presenter',
  'Member — Indian Meteorological Society',
]
