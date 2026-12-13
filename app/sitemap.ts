import type { MetadataRoute } from 'next'
import { projects } from '@/data/projects'

const SITE = 'https://parths-portfolio.vercel.app'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: 'monthly', priority: 1 },
    ...projects.map((p) => ({ url: `${SITE}/projects/${p.id}`, changeFrequency: 'monthly' as const, priority: 0.8 })),
  ]
}
