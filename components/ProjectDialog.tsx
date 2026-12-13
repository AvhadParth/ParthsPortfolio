'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import type { Project } from '@/data/projects'
import ProjectDetail from './ProjectDetail'
import { useLightDismissFallback } from './useLightDismissFallback'

/** Where a card's picture currently sits on screen, unrotated size plus rotation. */
export type Origin = { cx: number; cy: number; w: number; h: number; rotation: number }

type Props = {
  projects: Project[]
  index: number | null
  getOrigin: (i: number) => Origin | null
  onNavigate: (i: number) => void
  onClosed: () => void
}

const FLIGHT_PROPS = 'position,left,top,width,height,rotation,borderRadius,zIndex,margin,transform,opacity,visibility'

export default function ProjectDialog({ projects, index, getOrigin, onNavigate, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const media = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const shownIndex = useRef<number | null>(null)
  const project = index == null ? null : projects[index]

  useLightDismissFallback(dialog)

  // Open (card flies in) or, when already open, swap to another project.
  useLayoutEffect(() => {
    const d = dialog.current
    if (!d || index == null || !slot.current || !media.current) return
    const reduced = getMotion().reduced
    const reveal = d.querySelectorAll('[data-reveal]')

    if (!d.open) {
      d.classList.remove('is-closing')
      d.showModal()
      d.scrollTop = 0
      const m = slot.current.getBoundingClientRect()
      const o = getOrigin(index)
      if (o && !reduced) {
        gsap.fromTo(
          media.current,
          { position: 'fixed', margin: 0, zIndex: 5, left: o.cx - o.w / 2, top: o.cy - o.h / 2, width: o.w, height: o.h, rotation: o.rotation, borderRadius: 11 },
          {
            left: m.left, top: m.top, width: m.width, height: m.height, rotation: 0, borderRadius: 18,
            duration: 0.95, ease: 'expo.inOut',
            onComplete: () => { if (media.current) gsap.set(media.current, { clearProps: FLIGHT_PROPS }) },
          },
        )
      }
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
      // opacity, not visibility: hidden content would drop keyboard focus
      gsap.fromTo([bar.current, ...reveal], { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: reduced ? 0 : 1, ease: 'expo.out', stagger: 0.08, delay: reduced ? 0 : 0.5 })
    } else if (shownIndex.current !== index) {
      d.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
      if (!reduced) {
        gsap.fromTo(media.current, { clipPath: 'inset(0% 0% 100% 0% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 18px)', duration: 0.9, ease: 'expo.inOut', clearProps: 'clipPath' })
        gsap.fromTo(reveal, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07, delay: 0.25 })
      }
    }
    shownIndex.current = index
  }, [index, getOrigin])

  const close = () => {
    const d = dialog.current
    if (!d || !d.open || closing.current) return
    closing.current = true
    const reduced = getMotion().reduced
    const o = index == null ? null : getOrigin(index)
    const m = media.current?.getBoundingClientRect()
    d.classList.add('is-closing')
    const reveal = d.querySelectorAll('[data-reveal]')
    const tl = gsap.timeline({ onComplete: () => d.close() })
    if (reduced) {
      tl.set({}, {}, 0.05)
      return
    }
    tl.to([bar.current, ...reveal], { autoAlpha: 0, y: 16, duration: 0.3, ease: 'power2.in' }, 0)
    const onScreen = m && m.bottom > 0 && m.top < window.innerHeight
    if (o && m && onScreen && media.current) {
      gsap.set(media.current, { position: 'fixed', margin: 0, zIndex: 5, left: m.left, top: m.top, width: m.width, height: m.height })
      tl.to(media.current, { left: o.cx - o.w / 2, top: o.cy - o.h / 2, width: o.w, height: o.h, rotation: o.rotation, borderRadius: 11, duration: 0.8, ease: 'expo.inOut' }, 0.05)
    } else if (media.current) {
      tl.to(media.current, { autoAlpha: 0, duration: 0.3 }, 0)
    }
  }

  // Native close (our timeline, Esc that ignored preventDefault, or light dismiss).
  useEffect(() => {
    const d = dialog.current
    if (!d) return
    const onClose = () => {
      gsap.killTweensOf([media.current, bar.current, ...d.querySelectorAll('[data-reveal]')])
      if (media.current) gsap.set(media.current, { clearProps: FLIGHT_PROPS })
      d.classList.remove('is-closing')
      closing.current = false
      shownIndex.current = null
      onClosed()
    }
    const onCancel = (e: Event) => {
      e.preventDefault()
      close()
    }
    d.addEventListener('close', onClose)
    d.addEventListener('cancel', onCancel)
    return () => {
      d.removeEventListener('close', onClose)
      d.removeEventListener('cancel', onCancel)
    }
  })

  const go = (delta: number) => {
    if (index == null) return
    onNavigate((index + delta + projects.length) % projects.length)
  }

  return (
    <dialog
      ref={dialog}
      className="sheet"
      data-lenis-prevent
      aria-labelledby="project-title"
      {...{ closedby: 'any' }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
    >
      {project && (
        <>
          <div ref={bar} className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-4 md:px-8">
            <p className="pill tabular-nums">
              {index! + 1} / {projects.length}
            </p>
            <div className="flex gap-2">
              <button type="button" className="pill max-sm:hidden" onClick={() => go(-1)}>
                Previous
              </button>
              <button type="button" className="pill" onClick={() => go(1)}>
                Next
              </button>
              <button type="button" className="pill pill-dark" onClick={close} data-autofocus>
                Close
              </button>
            </div>
          </div>
          <ProjectDetail project={project} titleId="project-title" slotRef={slot} mediaRef={media} />
        </>
      )}
    </dialog>
  )
}
