import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ProjectDetail from '@/components/ProjectDetail'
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

/** The same view the overlay shows, as a page of its own (shared links, new tabs, no JavaScript). */
export default async function ProjectPage({ params }: PageProps<'/projects/[id]'>) {
  const { id } = await params
  const project = getProject(id)
  if (!project) notFound()
  const next = nextProject(id)
  return (
    <>
      <header className="flex items-center justify-between gap-2 p-3 md:p-5">
        <Link href="/" className="pill">
          All work
        </Link>
        <Link href={`/projects/${next.id}`} className="pill">
          Next: {next.title}
        </Link>
      </header>
      <main id="main" className="pt-2">
        <ProjectDetail project={project} />
      </main>
    </>
  )
}
