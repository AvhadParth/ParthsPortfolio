'use client'

import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import { getProject, VIDEO_SIZE } from '@/data/projects'

type Ctx = {
  /** Morph from a window's screen to the case-study hero, then navigate. */
  open: (id: string, from: HTMLElement | null) => void
  /** Called by the case study once its hero video frame is in place. */
  settle: () => void
}

const TransitionContext = createContext<Ctx>({ open: () => {}, settle: () => {} })
export const useProjectTransition = () => useContext(TransitionContext)

/**
 * A fixed layer that survives route changes (it lives in the root layout).
 * Clicking a project clones its poster at the window's exact position and
 * grows it into the full-width hero slot of the case study; the case study
 * renders its video in that same slot underneath, and the clone fades out.
 */
export default function ProjectTransition({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const layer = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const busy = useRef(false)

  const open = useCallback(
    (id: string, from: HTMLElement | null) => {
      const project = getProject(id)
      const href = `/projects/${id}`
      if (!project || busy.current) return
      if (getMotion().still || !from || !layer.current || !img.current) {
        router.push(href)
        return
      }
      busy.current = true
      const r = from.getBoundingClientRect()
      const vw = window.innerWidth
      const targetH = (vw * VIDEO_SIZE.height) / VIDEO_SIZE.width
      const targetY = vw >= 768 ? 72 : 64 // the case study's hero starts below the nav

      img.current.src = project.media.poster ?? ''
      gsap.set(layer.current, { autoAlpha: 1 })
      gsap.set(img.current, { x: r.left, y: r.top, width: r.width, height: r.height, borderRadius: 8 })
      router.prefetch(href)

      gsap
        .timeline({ defaults: { ease: 'expo.inOut' } })
        .to(layer.current.firstElementChild, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0)
        .to(img.current, { x: 0, y: targetY, width: vw, height: targetH, borderRadius: 0, duration: 1.05 }, 0)
        .add(() => router.push(href, { scroll: false }))
    },
    [router],
  )

  const settle = useCallback(() => {
    if (!busy.current || !layer.current) return
    gsap.to(layer.current, {
      autoAlpha: 0,
      duration: 0.5,
      delay: 0.15,
      ease: 'power2.out',
      onComplete: () => {
        busy.current = false
        gsap.set(layer.current!.firstElementChild, { autoAlpha: 0 })
      },
    })
  }, [])

  return (
    <TransitionContext.Provider value={{ open, settle }}>
      {children}
      <div ref={layer} aria-hidden className="pointer-events-none invisible fixed inset-0 z-[90]">
        <div className="invisible absolute inset-0 bg-black opacity-0" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} alt="" className="absolute top-0 left-0 object-cover object-top" />
      </div>
    </TransitionContext.Provider>
  )
}
