import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ProjectDetail from '@/components/ProjectDetail'
import { getProject, nextProject, projects } from '@/data/projects'
import { profile } from '@/data/profile'
import { ldJson, projectJsonLd } from '@/lib/site'

export const dynamicParams = false

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }))
}

export async function generateMetadata({ params }: PageProps<'/projects/[id]'>): Promise<Metadata> {
  const { id } = await params
  const project = getProject(id)
  if (!project) return {}
  const image = project.media.stills[0] ?? project.media.poster ?? '/og-image.jpg'
  // e.g. "Yobo: Lingerie e-commerce website" — says what the page is, not just a name
  const what = /website|landing page|brand$/i.test(project.category) ? project.category : `${project.category} website`
  const title = `${project.title}: ${what}`
  const description = `${project.summary} Designed and built by Parth Avhad, web designer and developer in Mumbai.`
  return {
    title,
    description,
    alternates: { canonical: `/projects/${project.id}` },
    openGraph: {
      type: 'article',
      siteName: 'Parth Avhad',
      locale: 'en_IN',
      title: `${title} | Parth Avhad`,
      description,
      url: `/projects/${project.id}`,
      images: [{ url: image, width: 1600, height: 940, alt: `${project.title} website, designed and built by Parth Avhad` }],
    },
    twitter: { card: 'summary_large_image', title: `${title} | Parth Avhad`, description, images: [image] },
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(projectJsonLd(project)) }} />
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

        {/* someone arriving here from a search can get in touch without hunting for it */}
        <section className="mx-4 mb-6 rounded-[28px] bg-ink px-6 py-14 text-sand md:mx-8 md:px-14 md:py-20" aria-labelledby="cta-title">
          <h2 id="cta-title" className="display max-w-[16ch] text-[clamp(2.6rem,6vw,5.5rem)] text-balance">
            Want a site like {project.title}? <em>Let’s build yours.</em>
          </h2>
          <p className="mt-5 max-w-[46ch] text-lg text-sand/80">
            I design and build online stores and brand websites in Shopify, Next.js and Astro, from Mumbai. Tell me what
            you sell and I’ll write back myself.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`mailto:${profile.email}?subject=${encodeURIComponent(`A website like ${project.title}`)}`}
              className="pill pill-orange h-14 px-7 text-lg [--pill-fill-fg:var(--color-ink)] [--pill-fill:var(--color-sand)]"
            >
              Email me about your website
            </a>
            <Link href="/#work" className="pill pill-ghost h-14 px-6 text-base">
              See all the work
            </Link>
          </div>
        </section>
      </main>
    </>
  )
}
