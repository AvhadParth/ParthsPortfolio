import type { MetadataRoute } from 'next'
import { projects } from '@/data/projects'
import { SITE } from '@/lib/site'

const abs = (path: string) => new URL(path, SITE).toString()

/** Every page, with its screenshots so they can show up in image search. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()
  return [
    {
      url: SITE,
      lastModified,
      changeFrequency: 'monthly',
      priority: 1,
      images: [abs('/og-image.jpg'), ...projects.flatMap((p) => (p.media.poster ? [abs(p.media.poster)] : []))],
    },
    ...projects.map((p) => ({
      url: abs(`/projects/${p.id}`),
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
      images: [p.media.poster, ...p.media.stills].filter((x): x is string => !!x).map(abs),
    })),
  ]
}
