'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import { hostOf, projects, STILL_SIZE, type Project } from '@/data/projects'
import { useProjectTransition } from '@/components/animations/ProjectTransition'
import ProjectVideo from './ProjectVideo'
import BrowserWindow from './BrowserWindow'
import Contact from '@/components/contact/Contact'

/** Layout for each still, in order: column span and offset on a 12-column grid. */
const STILL_LAYOUT = [
  'md:col-span-12',
  'md:col-span-6',
  'md:col-span-5 md:col-start-8 md:mt-[14vw]',
  'md:col-span-8 md:col-start-3',
]

export default function CaseStudy({ project, next }: { project: Project; next: Project }) {
  const root = useRef<HTMLElement>(null)
  const { settle, open } = useProjectTransition()
  const index = projects.findIndex((p) => p.id === project.id)

  // Hand over from the transition layer once the hero is painted.
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(settle))
    return () => cancelAnimationFrame(id)
  }, [settle, project.id])

  useLayoutEffect(() => {
    const el = root.current
    if (!el || getMotion().reduced) return
    const ctx = gsap.context(() => {
      gsap.from('[data-rise]', { yPercent: 110, duration: 1.3, stagger: 0.08, delay: 0.2 })
      gsap.utils.toArray<HTMLElement>('[data-still]').forEach((s, i) => {
        gsap.fromTo(
          s,
          { yPercent: 8 + (i % 2) * 6, rotation: i % 2 ? 1.2 : -1.2 },
          { yPercent: -4, rotation: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } },
        )
      })
      gsap.from('[data-meta] > *', {
        autoAlpha: 0,
        y: 20,
        stagger: 0.07,
        scrollTrigger: { trigger: '[data-meta]', start: 'top 85%' },
      })
    }, el)
    return () => ctx.revert()
  }, [project.id])

  const facts = [
    { label: 'What it is', value: project.category },
    project.contribution ? { label: 'My part', value: project.contribution } : null,
    project.technologies.length ? { label: 'Built with', value: project.technologies.join(', ') } : null,
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <>
      <main id="main" ref={root} className="bg-paper text-black">
        {/* Experience first: the recording, full width. */}
        <div data-theme="dark" className="relative bg-black pt-16 md:pt-[72px]">
          <ProjectVideo project={project} priority className="aspect-[1280/752] w-full object-cover object-top" />
        </div>

        <section data-theme="light" aria-labelledby="cs-title" className="relative px-5 md:px-8">
          <div className="-mt-[0.42em] flex items-end justify-between gap-6 text-[16vw] md:text-[12vw]">
            <h1 id="cs-title" className="display relative text-white mix-blend-difference">
              <span className="line">
                <span data-rise>{project.title}</span>
              </span>
            </h1>
          </div>

          <div className="mt-8 grid gap-10 pb-20 md:mt-12 md:grid-cols-12 md:pb-28">
            <p className="tabular text-[14px] text-stone md:col-span-2">
              {String(index + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </p>
            <div className="md:col-span-7">
              <p className="font-display text-[clamp(26px,3.2vw,52px)] leading-[1.08] font-medium tracking-[-0.02em]">
                {project.summary}
              </p>
              {project.description && <p className="mt-6 max-w-[52ch] text-[17px] leading-relaxed text-stone">{project.description}</p>}
            </div>
            <div className="md:col-span-3 md:text-right">
              <a
                href={project.url}
                target="_blank"
                rel="noreferrer"
                data-cursor="Visit"
                className="inline-flex flex-col items-start rounded-full bg-black px-6 py-4 text-lime md:items-end"
              >
                <span className="text-[15px]">{project.urlLabel}</span>
                <span className="text-[13px] text-paper/70">{hostOf(project.url)}</span>
              </a>
            </div>
          </div>

          <dl data-meta className="grid gap-8 border-t border-black/15 py-10 sm:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="mb-2 text-[14px] text-stone">{f.label}</dt>
                <dd className="text-[17px] leading-snug">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {project.media.stills.length > 0 && (
          <section aria-label="Visual highlights" className="grid gap-10 px-5 pt-10 pb-32 md:grid-cols-12 md:gap-x-8 md:gap-y-24 md:px-8 md:pb-48">
            {project.media.stills.map((src, i) => (
              <figure key={src} data-still className={STILL_LAYOUT[i % STILL_LAYOUT.length]}>
                <div className="bw">
                  <div className="bw-bar" aria-hidden>
                    <span className="size-2 rounded-full bg-lime" />
                    <span>{hostOf(project.url)}</span>
                  </div>
                  <div className="overflow-hidden rounded-b-[10px]">
                    <Image
                      src={src}
                      alt={`${project.title} website, screen ${i + 1}`}
                      width={STILL_SIZE.width}
                      height={STILL_SIZE.height}
                      sizes={i === 0 ? '100vw' : '(min-width: 768px) 60vw, 100vw'}
                      className="h-auto w-full"
                    />
                  </div>
                </div>
              </figure>
            ))}
          </section>
        )}

        {/* Next project: the same window-to-hero morph carries you on. */}
        <section data-theme="dark" aria-label="Next project" className="bg-black px-5 pt-24 pb-36 text-paper md:px-8 md:pt-32 md:pb-44">
          <div className="flex items-center justify-between text-[14px] text-ash">
            <span>Next project</span>
            <Link href="/#work" className="ulink text-paper">
              All work
            </Link>
          </div>
          <Link
            href={`/projects/${next.id}`}
            data-cursor="Open"
            className="group mt-8 grid items-end gap-8 md:grid-cols-12"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              open(next.id, e.currentTarget.querySelector('[data-screen]'))
            }}
          >
            <span className="display text-[16vw] transition-colors duration-500 group-hover:text-lime md:col-span-7 md:text-[10vw]">
              {next.title}
            </span>
            <BrowserWindow
              project={next}
              active
              className="transition-transform duration-700 ease-(--ease-expo) group-hover:-rotate-2 md:col-span-5"
            />
          </Link>
        </section>
      </main>
      <Contact />
    </>
  )
}
