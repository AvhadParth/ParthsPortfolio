'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'

/**
 * First-visit opening: the monogram takes a double take, a lime line runs
 * across, then the curtain lifts on the hero. Once per session, never with
 * reduced motion. Fires `pa:intro-done` so the hero can start its entrance.
 */
export default function Intro() {
  const root = useRef<HTMLDivElement>(null)
  const [done, setDone] = useState(false)

  useLayoutEffect(() => {
    const finish = () => {
      setDone(true)
      window.dispatchEvent(new Event('pa:intro-done'))
      ;(window as unknown as { __paIntroDone?: boolean }).__paIntroDone = true
    }
    const seen = sessionStorage.getItem('pa-intro') === '1'
    if (seen || getMotion().reduced || !root.current) {
      finish()
      return
    }
    document.documentElement.style.overflow = 'hidden'
    const q = gsap.utils.selector(root)
    const tl = gsap.timeline({
      onComplete: () => {
        sessionStorage.setItem('pa-intro', '1')
        document.documentElement.style.overflow = ''
        finish()
      },
    })
    tl.from(q('[data-letter]'), { yPercent: 110, duration: 0.9, stagger: 0.06, ease: 'expo.out' })
      .fromTo(q('[data-echo]'), { x: 0, y: 0, autoAlpha: 0 }, { x: 10, y: 10, autoAlpha: 1, duration: 0.5, ease: 'back.out(3)' }, 0.45)
      .fromTo(q('[data-bar]'), { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'expo.inOut' }, 0.3)
      .to(q('[data-word]'), { yPercent: -110, duration: 0.6, ease: 'expo.in' }, 1.3)
      .to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, 1.55)
    return () => {
      tl.kill()
      document.documentElement.style.overflow = ''
    }
  }, [])

  if (done) return null
  return (
    <div
      ref={root}
      aria-hidden
      className="fixed inset-0 z-[95] grid place-items-center bg-black text-paper"
      style={{ clipPath: 'inset(0 0 0% 0)' }}
    >
      <div className="relative">
        <div data-word className="line">
          <span className="display relative flex text-[22vw] md:text-[12vw]">
            <span data-echo className="outline-text absolute inset-0 flex text-lime opacity-0">
              <span>P</span>
              <span>A</span>
            </span>
            <span data-letter className="relative">P</span>
            <span data-letter className="relative">A</span>
          </span>
        </div>
        <span data-bar className="absolute -bottom-6 left-0 block h-[3px] w-full origin-left bg-lime" />
      </div>
    </div>
  )
}
