/**
 * Site-wide configuration.
 *
 * Integration hooks (booking, checkout, contact form) read from Vite env vars at
 * build time so secrets / account handles never need to be hard-coded:
 *
 *   VITE_CAL_LINK            e.g. "murushyam/30min"  (cal.com handle/event)
 *   VITE_FORM_ENDPOINT       e.g. "https://formspree.io/f/xxxxxx"
 *   VITE_CHECKOUT_ACID_FTS   Stripe Payment Link / LemonSqueezy checkout URL
 *   VITE_CHECKOUT_QRC        "
 *   VITE_CHECKOUT_HYPERHYDRO "
 *   VITE_CHECKOUT_AUTOSAT    "
 *
 * When a hook is empty the UI falls back gracefully to a pre-filled e-mail.
 */
const env = import.meta.env

export const SITE = {
  name: 'Dr. M. S. Shyam Sunder',
  shortName: 'M. S. Shyam Sunder',
  title: 'Ph.D. Earth & Atmospheric Sciences · NIT Rourkela',
  email: 'murushyam@gmail.com',
  instEmail: '521er1012@nitrkl.ac.in',
  dossier: '/dossier/MS_Shyam_Sunder_Executive_Dossier.pdf',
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
  checkout: {
    'acid-fts': (env.VITE_CHECKOUT_ACID_FTS as string | undefined) ?? '',
    'geoquantum-qrc': (env.VITE_CHECKOUT_QRC as string | undefined) ?? '',
    hyperhydro: (env.VITE_CHECKOUT_HYPERHYDRO as string | undefined) ?? '',
    'autosat-vision': (env.VITE_CHECKOUT_AUTOSAT as string | undefined) ?? '',
  } as Record<string, string>,
}

export function mailto(subject: string, body = '') {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** Resolve a commerce hook for a product + tier, falling back to a licence enquiry e-mail. */
export function checkoutUrl(productId: string, productName: string, tier: string) {
  const url = SITE.checkout[productId]
  if (url) {
    const u = new URL(url)
    u.searchParams.set('client_reference_id', `${productId}:${tier}`)
    return { href: u.toString(), external: true }
  }
  return {
    href: mailto(
      `[Licence] ${productName} — ${tier}`,
      `Hello Dr. Shyam Sunder,\n\nI'm interested in the ${tier} tier of ${productName}.\n\nOrganisation:\nUse case:\nTimeline:\n\nThanks!`,
    ),
    external: false,
  }
}
