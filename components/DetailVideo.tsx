'use client'

import { useEffect, useRef, useState } from 'react'
import { VIDEO_SIZE, type Project } from '@/data/projects'
import { useMotion } from '@/lib/motion'

/** The big recording in a project view, with its own pause button (WCAG 2.2.2). */
export default function DetailVideo({ project }: { project: Project }) {
  const ref = useRef<HTMLVideoElement>(null)
  const { still } = useMotion()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (still) v.pause()
    else v.play().catch(() => {})
  }, [still, project.id])

  if (!project.media.video) {
    return project.media.poster ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={project.media.poster}
        alt={`${project.title} website`}
        width={VIDEO_SIZE.width}
        height={VIDEO_SIZE.height}
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
    ) : null
  }

  return (
    <>
      <video
        key={project.id}
        ref={ref}
        src={project.media.video}
        poster={project.media.poster ?? undefined}
        width={VIDEO_SIZE.width}
        height={VIDEO_SIZE.height}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`Screen recording of the ${project.title} website`}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
      <button
        type="button"
        onClick={() => {
          const v = ref.current
          if (!v) return
          if (v.paused) v.play().catch(() => {})
          else v.pause()
        }}
        className="pill absolute right-3 bottom-3 h-9 px-3.5 text-sm"
      >
        {playing ? 'Pause video' : 'Play video'}
      </button>
    </>
  )
}
