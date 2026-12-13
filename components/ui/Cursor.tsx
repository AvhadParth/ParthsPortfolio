'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'

/**
 * A small dot that grows into a labelled lime disc over anything with
 * `data-cursor="Label"`. Only on devices with a fine pointer.
 */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState('')
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    const sync = () => setEnabled(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!enabled || !dot.current) return
    const root = document.documentElement
    root.classList.add('has-cursor')
    const el = dot.current
    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' })
    let shown = false

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      if (!shown) {
        gsap.set(el, { x: e.clientX, y: e.clientY })
        gsap.to(el, { autoAlpha: 1, duration: 0.3 })
        shown = true
      }
      xTo(e.clientX)
      yTo(e.clientY)
    }
    const over = (e: PointerEvent) => {
      const target = (e.target as Element | null)?.closest<HTMLElement>('[data-cursor]')
      setLabel(target?.dataset.cursor ?? '')
      const interactive = (e.target as Element | null)?.closest('a, button, [role="tab"], input, label')
      el.dataset.interactive = String(Boolean(interactive) && !target)
    }
    const leave = () => {
      gsap.to(el, { autoAlpha: 0, duration: 0.2 })
      shown = false
    }

    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerover', over, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => {
      root.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerleave', leave)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div
      ref={dot}
      aria-hidden
      data-label={label ? 'true' : 'false'}
      className="group pointer-events-none fixed top-0 left-0 z-[100] invisible opacity-0 mix-blend-difference data-[label=true]:mix-blend-normal"
    >
      <div
        className="grid size-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-paper text-black transition-[width,height,background-color] duration-500 ease-(--ease-expo) group-data-[interactive=true]:size-9 group-data-[label=true]:size-24 group-data-[label=true]:bg-lime"
      >
        <span className="text-[13px] font-medium whitespace-nowrap opacity-0 transition-opacity duration-300 group-data-[label=true]:opacity-100">
          {label}
        </span>
      </div>
    </div>
  )
}
