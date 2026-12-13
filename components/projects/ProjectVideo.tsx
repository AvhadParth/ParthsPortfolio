'use client'

import { useEffect, useRef } from 'react'
import { useMotion } from '@/lib/motion'
import { VIDEO_SIZE, type Project } from '@/data/projects'

type Props = {
  project: Project
  /** Above the fold: load the poster eagerly. */
  priority?: boolean
  className?: string
  onReady?: () => void
}

/**
 * A muted screen recording that only downloads when it comes near the
 * viewport, plays while visible and pauses when it leaves (or when motion is
 * switched off). Projects without a recording show their poster; projects
 * with neither show a clearly labelled placeholder.
 */
export default function ProjectVideo({ project, priority, className = '', onReady }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const visible = useRef(false)
  const { still } = useMotion()
  const { video, poster } = project.media

  useEffect(() => {
    const el = ref.current
    if (!el || !video) return
    const sync = () => {
      if (visible.current && !still) {
        if (!el.getAttribute('src')) el.src = video
        el.play().catch(() => {})
      } else el.pause()
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.isIntersecting
        sync()
      },
      { rootMargin: '200px 0px' },
    )
    io.observe(el)
    sync()
    return () => io.disconnect()
  }, [video, still])

  if (!video && !poster) {
    return (
      <div className={`grid place-items-center bg-charcoal text-ash ${className}`}>
        <span className="text-sm">Screen recording coming soon</span>
      </div>
    )
  }

  if (!video) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={poster!} alt="" width={VIDEO_SIZE.width} height={VIDEO_SIZE.height} className={className} />
  }

  return (
    <video
      ref={ref}
      className={className}
      poster={poster ?? undefined}
      width={VIDEO_SIZE.width}
      height={VIDEO_SIZE.height}
      muted
      loop
      playsInline
      preload="none"
      aria-label={`Screen recording of the ${project.title} website`}
      {...(priority ? { fetchPriority: 'high' } : {})}
      onLoadedData={onReady}
    />
  )
}
