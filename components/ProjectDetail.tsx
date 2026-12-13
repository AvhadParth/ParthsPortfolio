import Image from 'next/image'
import type { Ref } from 'react'
import { STILL_SIZE, hostOf, type Project } from '@/data/projects'
import DetailVideo from './DetailVideo'

type Props = {
  project: Project
  titleId?: string
  /** The in-flow box the recording settles into (the dialog flies the card into it). */
  slotRef?: Ref<HTMLDivElement>
  mediaRef?: Ref<HTMLDivElement>
}

/** One project, laid out flat: recording, words, stills. Used by the overlay and by /projects/[id]. */
export default function ProjectDetail({ project, titleId, slotRef, mediaRef }: Props) {
  return (
    <article className="mx-auto w-full max-w-[1240px] px-4 md:px-8">
      <div ref={slotRef} className="relative aspect-[1280/752] w-full">
        <div
          ref={mediaRef}
          className="absolute inset-0 overflow-hidden rounded-[18px] bg-black shadow-[0_30px_60px_-30px_rgb(0_0_0/0.45)]"
        >
          <DetailVideo project={project} />
        </div>
      </div>

      <div data-reveal className="grid gap-x-10 gap-y-8 pt-10 pb-12 md:grid-cols-12 md:pt-14">
        <header className="md:col-span-5">
          <h1 id={titleId} className="display text-[clamp(3rem,7.4vw,7rem)]">
            {project.title}
          </h1>
          <p className="mt-4 text-lg text-muted">{project.category}</p>
        </header>

        <div className="md:col-span-6 md:col-start-7">
          <p className="text-[clamp(1.25rem,1.9vw,1.65rem)] leading-snug font-medium text-pretty">{project.summary}</p>
          {project.description && <p className="mt-4 max-w-prose text-lg leading-relaxed text-muted">{project.description}</p>}

          {(project.contribution || project.technologies.length > 0) && (
            <dl className="mt-8 grid gap-6 border-t border-black/15 pt-6 sm:grid-cols-2">
              {project.contribution && (
                <div>
                  <dt className="text-sm text-muted">My part</dt>
                  <dd className="mt-1 font-medium">{project.contribution}</dd>
                </div>
              )}
              {project.technologies.length > 0 && (
                <div>
                  <dt className="text-sm text-muted">Built with</dt>
                  <dd className="mt-1 font-medium">{project.technologies.join(', ')}</dd>
                </div>
              )}
            </dl>
          )}

          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            className="pill pill-dark mt-8 h-12 px-6 text-base"
          >
            {project.urlLabel === 'Live site' ? 'Visit the live site' : 'Visit the live preview'}
            <span className="opacity-60">{hostOf(project.url)}</span>
          </a>
        </div>
      </div>

      {project.media.stills.length > 0 && (
        <div data-reveal className="grid gap-4 pb-28 sm:grid-cols-2 md:gap-6">
          {project.media.stills.map((src, n) => (
            <Image
              key={src}
              src={src}
              width={STILL_SIZE.width}
              height={STILL_SIZE.height}
              sizes="(min-width: 1240px) 600px, (min-width: 640px) 50vw, 100vw"
              alt={`${project.title} ${project.category.toLowerCase()} website, screen ${n + 1}`}
              className="h-auto w-full rounded-[14px] bg-white shadow-[0_20px_40px_-24px_rgb(0_0_0/0.4)]"
            />
          ))}
        </div>
      )}
    </article>
  )
}
