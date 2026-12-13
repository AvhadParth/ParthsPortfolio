/**
 * Project content: edit this file to add, remove or reorder work.
 * The playground, the case studies and the sitemap all read from here,
 * in the order of this array.
 *
 * Fields
 *  - id            URL slug: /projects/<id>
 *  - title         display name
 *  - category      one short line under the title
 *  - summary       one or two sentences: what the site is
 *  - description   optional extra detail ('' hides it)
 *  - contribution  optional: what Parth did on the project. Leave undefined
 *                  until confirmed, and the case study hides the block.
 *  - technologies  tools used ([] hides the block)
 *  - url           live site (or preview) address
 *  - urlLabel      'Live site' or 'Live preview' while a project is in development
 *  - media         screen recording, poster frame and stills; see `media()`
 *
 * Media sizes
 *  - video   MP4, 1280×752, muted scroll-through recording of the live site
 *  - poster  WebP, 1280×752, first frame of the video
 *  - stills  WebP, 1600×940 screenshots
 *  To add a project before its recording exists, set `media.video` to null:
 *  the window shows the poster (or a labelled placeholder) instead.
 */

export type Project = {
  id: string
  title: string
  category: string
  /** Broad market the brand sells in; drives the filters on the home page. */
  sectors: string[]
  summary: string
  description: string
  contribution?: string
  technologies: string[]
  url: string
  urlLabel: 'Live site' | 'Live preview'
  media: {
    video: string | null
    poster: string | null
    stills: string[]
  }
}

const media = (id: string, stills = 2): Project['media'] => ({
  video: `/videos/projects/${id}.mp4`,
  poster: `/images/projects/${id}-poster.webp`,
  stills: Array.from({ length: stills }, (_, i) => `/images/projects/${id}-${i + 2}.webp`),
})

export const VIDEO_SIZE = { width: 1280, height: 752 }
export const STILL_SIZE = { width: 1600, height: 940 }

export const projects: Project[] = [
  {
    id: 'the-watch-scanner',
    title: 'The Watch Scanner',
    category: 'Luxury watch e-commerce',
    sectors: ['Fashion & luxury'],
    summary:
      'A Dubai boutique for authenticated pre-owned and unworn luxury watches: Rolex, Patek Philippe, Audemars Piguet and more.',
    description: 'Prices in AED, insured UAE delivery, and a boutique at Nikki Beach.',
    contribution: 'Redesign of the luxury watch e-commerce website.',
    technologies: ['Next.js', 'Shopify', 'Vercel'],
    url: 'https://thewatchscanner.vercel.app',
    urlLabel: 'Live preview',
    media: media('the-watch-scanner', 4),
  },
  {
    id: 'libre',
    title: 'Libre',
    category: 'Premium beverage website',
    sectors: ['Food & drink'],
    summary: 'An immersive 3D e-commerce website for Libre, a premium non-alcoholic wine brand.',
    description:
      'Alcohol-free sparkling wine from Extremadura, Spain: a playful, scroll-driven storefront built around the bottles.',
    technologies: ['Next.js', 'Vercel'],
    url: 'https://www.drinklibre.in',
    urlLabel: 'Live site',
    media: media('libre'),
  },
  {
    id: 'shiorra',
    title: 'Shiorra',
    category: 'Wellness e-commerce',
    sectors: ['Health & wellness'],
    summary: 'Storefront for Shiōrra, a range of pregnancy and daily-energy supplements.',
    description: '',
    contribution: 'Product design and frontend development.',
    technologies: ['GSAP', 'Lenis'],
    url: 'https://shiorra.com',
    urlLabel: 'Live site',
    media: media('shiorra'),
  },
  {
    id: 'infinity-services',
    title: 'Infinity Services',
    category: 'Corporate website',
    sectors: ['Corporate'],
    summary: 'Corporate website for a Navi Mumbai water treatment and laboratory solutions company.',
    description: '',
    technologies: ['Next.js', 'Vercel'],
    url: 'https://www.infinitywater.in',
    urlLabel: 'Live site',
    media: media('infinity-services'),
  },
  {
    id: 'yobo',
    title: 'Yobo',
    category: 'Lingerie e-commerce',
    sectors: ['Fashion & luxury'],
    summary: 'E-commerce for YOBO, a European lingerie brand now in India, making bras and briefs for real bodies.',
    description: '',
    contribution: 'Shopify e-commerce development.',
    technologies: ['Shopify'],
    url: 'https://www.yobolovesit.com',
    urlLabel: 'Live site',
    media: media('yobo', 4),
  },
  {
    id: 'sasva',
    title: 'ŚASVA',
    category: 'Luxury fragrance e-commerce',
    sectors: ['Beauty & fragrance'],
    summary: 'E-commerce for Śasva, a luxury Indian eau de parfum house launching in Dubai and the United States.',
    description: 'Perfumes with two names, a story each, and hand-illustrated gift boxes. In development.',
    technologies: ['Astro', 'Vercel'],
    url: 'https://sasva-parfums.vercel.app',
    urlLabel: 'Live preview',
    media: media('sasva', 4),
  },
  {
    id: 'little-cubbie',
    title: 'Little Cubbie',
    category: 'Landing page',
    sectors: ['Kids'],
    summary:
      'Landing page for Little Cubbie, story toys with a tiny chip inside: tap one on a phone and it tells your child stories, songs and games.',
    description: '',
    technologies: ['Vercel'],
    url: 'https://campaign.littlecubbie.com',
    urlLabel: 'Live site',
    media: media('little-cubbie', 4),
  },
  {
    id: 'aeroplane-rice',
    title: 'Aeroplane Rice',
    category: 'Food brand e-commerce',
    sectors: ['Food & drink'],
    summary: 'Website and online store for Aeroplane, an aged Indian basmati rice brand.',
    description:
      'Heritage storytelling and a full shop for a basmati brand that rests its rice for eight months before milling.',
    technologies: ['Shopify'],
    url: 'https://aeroplanerice.com',
    urlLabel: 'Live site',
    media: media('aeroplane-rice', 4),
  },
  {
    id: 'stylish-naari',
    title: 'Stylish Naari',
    category: 'Fashion e-commerce',
    sectors: ['Fashion & luxury'],
    summary: 'Online store for Stylish Naari, handwoven sarees in rich colours: tradition, reimagined for today.',
    description: '',
    technologies: ['Vercel'],
    url: 'https://stylish-naari.vercel.app',
    urlLabel: 'Live site',
    media: media('stylish-naari', 4),
  },
  {
    id: 'quint-home',
    title: 'Quint Home',
    category: 'Home fragrance e-commerce',
    sectors: ['Beauty & fragrance', 'Home'],
    summary: 'E-commerce for a Mumbai home-fragrance brand: waterless diffusers and fragrance oils.',
    description: '',
    technologies: ['Next.js', 'Vercel'],
    url: 'https://www.quinthome.in',
    urlLabel: 'Live site',
    media: media('quint-home'),
  },
  {
    id: 'tatvyra',
    title: 'Tatvyra',
    category: 'Wellness food brand',
    sectors: ['Food & drink', 'Health & wellness'],
    summary: 'Website for Tatvyra, clean-label wellness essentials: nut butters, moringa, spirulina and raw honey.',
    description: '',
    technologies: ['Vercel'],
    url: 'https://www.tatvyra.com',
    urlLabel: 'Live site',
    media: media('tatvyra', 4),
  },
]

export const getProject = (id: string) => projects.find((p) => p.id === id)

export const nextProject = (id: string) => {
  const i = projects.findIndex((p) => p.id === id)
  return projects[(i + 1) % projects.length]
}

/** Host shown in each window's address bar. */
export const hostOf = (url: string) => url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
