/**
 * Site-wide configuration.
 *
 * Integration hooks (booking, contact form) read from Vite env vars at
 * build time so secrets / account handles never need to be hard-coded:
 *
 *   VITE_CAL_LINK            e.g. "murushyam/30min"  (cal.com handle/event)
 *   VITE_FORM_ENDPOINT       e.g. "https://formspree.io/f/xxxxxx"
 *
 * When a hook is empty the UI falls back gracefully to a pre-filled e-mail.
 */
const env = import.meta.env

export const SITE = {
  name: 'M. S. Shyam Sunder',
  shortName: 'M. S. Shyam Sunder',
  title: 'Ph.D. Earth & Atmospheric Sciences · NIT Rourkela',
  email: 'murushyam@gmail.com',
  instEmail: '521er1012@nitrkl.ac.in',
  cv: '/cv/MS_Shyam_Sunder_CV.pdf',
  links: {
    linkedin: 'https://www.linkedin.com/in/ms-shyam-sunder-797423a9/',
    orcid: 'https://orcid.org/0000-0002-9964-6199',
    scholar: 'https://scholar.google.com/citations?user=O2puAlYAAAAJ&hl=en',
    github: 'https://github.com/murushyam',
    researchgate: 'https://www.researchgate.net/profile/Murugesan-Sellammal-Sunder',
    nitr: 'https://www.nitrkl.ac.in/',
  },
  calLink: (env.VITE_CAL_LINK as string | undefined) ?? '',
  formEndpoint: (env.VITE_FORM_ENDPOINT as string | undefined) ?? '',
}

export function mailto(subject: string, body = '') {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

