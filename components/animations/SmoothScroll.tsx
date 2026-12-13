'use client'

import Lenis from 'lenis'
import { usePathname } from 'next/navigation'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { useMotion } from '@/lib/motion'

const LenisContext = createContext<Lenis | null>(null)
export const useLenis = () => useContext(LenisContext)

/** Scroll to an in-page target, smoothly when Lenis is running. */
export function scrollToTarget(lenis: Lenis | null, target: string | number) {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
    return
  }
  if (typeof target === 'number') window.scrollTo({ top: target })
  else document.querySelector(target)?.scrollIntoView()
}

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const { reduced } = useMotion()
  const [lenis, setLenis] = useState<Lenis | null>(null)
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    if (reduced) return
    const instance = new Lenis({ lerp: 0.095, wheelMultiplier: 0.9, touchMultiplier: 1.4 })
    const tick = (t: number) => instance.raf(t * 1000)
    instance.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    setLenis(instance)
    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      setLenis(null)
    }
  }, [reduced])

  // New route: start at the top (or at the #hash), then re-measure triggers.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const hash = window.location.hash
    lenis?.scrollTo(0, { immediate: true, force: true })
    if (!lenis) window.scrollTo(0, 0)
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh()
      if (hash) scrollToTarget(lenis, hash)
    }, 120)
    return () => window.clearTimeout(id)
  }, [pathname, lenis])

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
}
