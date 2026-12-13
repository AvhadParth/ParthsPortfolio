import { profile } from '@/data/profile'
import { projects, type Project } from '@/data/projects'

/*
 * One place for the site's address, its search wording and its structured
 * data (schema.org JSON-LD), shared by the layout, pages and sitemap.
 * Everything here is factual: no ratings, reviews or numbers that aren't real.
 */

export const SITE = 'https://parths-portfolio.vercel.app'

export const TITLE = 'Parth Avhad | Web Designer & Developer in Mumbai'
export const DESCRIPTION =
  'Web designer and developer in Mumbai building online stores and brand websites in Shopify, Next.js and Astro, for brands selling in India, the UAE and the US.'

export const KEYWORDS = [
  'web developer Mumbai',
  'web designer Mumbai',
  'website developer India',
  'Shopify developer',
  'Next.js developer',
  'e-commerce website design',
  'brand website design',
  'landing page design',
  'Parth Avhad',
]

const abs = (path: string) => new URL(path, SITE).toString()

const PERSON_ID = `${SITE}/#parth`

export const person = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: profile.name,
  url: SITE,
  email: `mailto:${profile.email}`,
  jobTitle: 'Web designer and developer',
  description: DESCRIPTION,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Mumbai',
    addressRegion: 'Maharashtra',
    addressCountry: 'IN',
  },
  sameAs: [profile.linkedin, profile.github],
  knowsAbout: [
    'Web design',
    'Web development',
    'E-commerce websites',
    'Shopify',
    'Next.js',
    'Astro',
    'UI/UX design',
    'Web animation',
  ],
}

/** The home page: a profile page about Parth, listing every project. */
export function homeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        url: SITE,
        name: profile.name,
        description: DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': PERSON_ID },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${SITE}/#profile`,
        url: SITE,
        name: TITLE,
        isPartOf: { '@id': `${SITE}/#website` },
        mainEntity: person,
        hasPart: { '@id': `${SITE}/#work` },
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE}/#work`,
        name: 'Websites by Parth Avhad',
        itemListElement: projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: abs(`/projects/${p.id}`),
          name: `${p.title}: ${p.category}`,
        })),
      },
    ],
  }
}

/** A project page: the work itself, who made it, and where it sits on the site. */
export function projectJsonLd(p: Project) {
  const url = abs(`/projects/${p.id}`)
  const image = p.media.stills[0] ?? p.media.poster
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${url}#work`,
        name: p.title,
        headline: `${p.title}: ${p.category}`,
        description: p.summary,
        url,
        ...(image ? { image: abs(image) } : {}),
        genre: p.category,
        keywords: [...p.sectors, ...p.technologies].join(', '),
        creator: { '@id': PERSON_ID, '@type': 'Person', name: profile.name, url: SITE },
        ...(p.urlLabel === 'Live site' ? { sameAs: p.url } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Work', item: abs('/#work') },
          { '@type': 'ListItem', position: 2, name: p.title, item: url },
        ],
      },
    ],
  }
}

/** Serialised safely for a <script type="application/ld+json"> tag. */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
