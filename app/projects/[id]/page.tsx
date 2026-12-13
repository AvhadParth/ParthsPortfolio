import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CaseStudy from '@/components/projects/CaseStudy'
import { getProject, nextProject, projects } from '@/data/projects'

export const dynamicParams = false

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }))
}

export async function generateMetadata({ params }: PageProps<'/projects/[id]'>): Promise<Metadata> {
  const { id } = await params
  const project = getProject(id)
  if (!project) return {}
  const image = project.media.stills[0] ?? project.media.poster ?? '/og-image.jpg'
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.id}` },
    openGraph: {
      title: `${project.title} | Parth Avhad`,
      description: project.summary,
      url: `/projects/${project.id}`,
      images: [{ url: image, width: 1600, height: 940, alt: `${project.title} website` }],
    },
    twitter: { card: 'summary_large_image', images: [image] },
  }
}

export default async function ProjectPage({ params }: PageProps<'/projects/[id]'>) {
  const { id } = await params
  const project = getProject(id)
  if (!project) notFound()
  return <CaseStudy project={project} next={nextProject(id)} />
}
