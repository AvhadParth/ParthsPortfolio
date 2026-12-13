'use client'

import dynamic from 'next/dynamic'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { getMotion, useMotion } from '@/lib/motion'
import { profile } from '@/data/profile'
import { getProject } from '@/data/projects'
import BrowserWindow from '@/components/projects/BrowserWindow'
import { scrollToTarget, useLenis } from '@/components/animations/SmoothScroll'

const ChromeObject = dynamic(() => import('./ChromeObject'), { ssr: false })

const HEADLINE = 'I build things that make you look twice.'
const LINES = ['I build things', 'that make you', 'look twice.']
const LINES_PHONE = ['I build', 'things that', 'make you', 'look twice.']

/**
 * Windows floating in depth around the headline. Positions are art-directed:
 * left/top in % of the hero, width in vw, z in px (negative = further away).
 */
const FLOATERS = [
  // Desktop: kept clear of the headline band (left 60%, 19–64% down).
  { id: 'the-watch-scanner', left: 70, top: 10, w: 17, z: 40, ry: -14, rz: 2.5, phone: { left: 46, top: 49, w: 48 } },
  { id: 'libre', left: 85, top: 56, w: 14, z: -220, ry: -20, rz: -3, phone: null },
  { id: 'yobo', left: 94, top: 28, w: 12, z: -420, ry: -24, rz: 4, phone: null },
  { id: 'sasva', left: 38, top: 69, w: 14, z: -140, ry: 8, rz: 4, phone: { left: 4, top: 57, w: 38 } },
  { id: 'shiorra', left: -3, top: 67, w: 11, z: -480, ry: 18, rz: -3, phone: null },
  { id: 'infinity-services', left: 60, top: 78, w: 12, z: -60, ry: -10, rz: -6, phone: { left: 60, top: 68, w: 34 } },
]

export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const echo = useRef<HTMLSpanElement>(null)
  const { still } = useMotion()
  const lenis = useLenis()
  const time = useMumbaiTime()

  // Entrance: lines rise, the echo does its double take, windows drift in.
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const q = gsap.utils.selector(el)
    const ctx = gsap.context(() => {
      if (getMotion().reduced) return
      gsap.set(q('[data-rise]'), { yPercent: 115 })
      gsap.set(q('[data-floater]'), { autoAlpha: 0, z: '-=600' })
      gsap.set(q('[data-fade]'), { autoAlpha: 0, y: 16 })
      gsap.set(echo.current, { autoAlpha: 0 })

      const play = () => {
        gsap
          .timeline({ delay: 0.1 })
          .to(q('[data-rise]'), { yPercent: 0, duration: 1.3, stagger: 0.09 })
          .fromTo(echo.current, { autoAlpha: 0, x: 0, y: 0 }, { autoAlpha: 1, x: 22, y: 14, duration: 0.45, ease: 'power3.out' }, 0.75)
          .to(echo.current, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.45)' }, 1.2)
          .to(q('[data-floater]'), { autoAlpha: 1, z: '+=600', duration: 2, stagger: 0.08, ease: 'expo.out' }, 0.35)
          .to(q('[data-fade]'), { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.9)
      }
      if ((window as unknown as { __paIntroDone?: boolean }).__paIntroDone) play()
      else window.addEventListener('pa:intro-done', play, { once: true })

      // Leaving the hero: the headline lags behind, the windows scatter outward.
      const out = gsap.timeline({
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      })
      out.to(q('[data-headline]'), { yPercent: 28, ease: 'none' }, 0)
      q('[data-floater]').forEach((node: Element, i: number) => {
        const f = FLOATERS[i]
        const dir = (window.innerWidth >= 768 ? f.left : (f.phone?.left ?? f.left)) > 40 ? 1 : -1
        out.to(node, { xPercent: dir * 60, yPercent: -40 - i * 8, ease: 'none' }, 0)
      })
    }, el)
    return () => ctx.revert()
  }, [])

  // Cursor: the scene tilts, the echo trails the pointer.
  useEffect(() => {
    if (!stage.current || !echo.current) return
    const rx = gsap.quickTo(stage.current, 'rotationX', { duration: 1.4, ease: 'power3' })
    const ry = gsap.quickTo(stage.current, 'rotationY', { duration: 1.4, ease: 'power3' })
    const ex = gsap.quickTo(echo.current, 'x', { duration: 0.9, ease: 'power3' })
    const ey = gsap.quickTo(echo.current, 'y', { duration: 0.9, ease: 'power3' })
    const move = (e: PointerEvent) => {
      if (getMotion().still) return
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      ry(nx * 10)
      rx(-ny * 8)
      ex(nx * 84)
      ey(ny * 52)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  // Idle float, paused with motion.
  useEffect(() => {
    if (!root.current || still) return
    const tweens = gsap.utils.toArray<HTMLElement>('[data-bob]', root.current).map((el, i) =>
      gsap.to(el, { y: i % 2 ? 14 : -14, duration: 3.2 + (i % 3) * 0.7, ease: 'sine.inOut', repeat: -1, yoyo: true }),
    )
    return () => tweens.forEach((t) => t.kill())
  }, [still])

  useEffect(() => () => ScrollTrigger.refresh(), [])

  return (
    <section
      ref={root}
      data-theme="dark"
      aria-labelledby="hero-title"
      className="relative isolate h-svh min-h-[640px] overflow-clip bg-black text-paper"
    >
      {/* Depth layer: windows and the chrome object, tilting with the cursor. */}
      <div className="absolute inset-0 -z-10 [perspective:1400px]" aria-hidden>
        <div ref={stage} className="absolute inset-0 [transform-style:preserve-3d]">
          <ChromeObject className="absolute top-[47%] left-[57%] aspect-square w-[min(42vw,600px)] -translate-y-1/2 max-md:top-[63%] max-md:left-[14%] max-md:w-[74vw]" />
          {FLOATERS.map((f) => {
            const project = getProject(f.id)
            if (!project) return null
            return (
              <div
                key={f.id}
                className={`absolute top-(--pt) left-(--pl) w-(--pw) [transform-style:preserve-3d] md:top-(--t) md:left-(--l) md:w-(--w) ${f.phone ? '' : 'max-md:hidden'}`}
                style={
                  {
                    '--l': `${f.left}%`,
                    '--t': `${f.top}%`,
                    '--w': `${f.w}vw`,
                    '--pl': `${f.phone?.left ?? 0}%`,
                    '--pt': `${f.phone?.top ?? 0}%`,
                    '--pw': `${f.phone?.w ?? 0}vw`,
                    transform: `translateZ(${f.z}px) rotateY(${f.ry}deg) rotateZ(${f.rz}deg)`,
                  } as React.CSSProperties
                }
              >
                <div data-floater className="[transform-style:preserve-3d]">
                  <div data-bob>
                    <BrowserWindow project={project} live={false} sizes="(min-width: 768px) 20vw, 50vw" priority={f.id === 'the-watch-scanner'} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex h-full flex-col justify-end px-5 pb-6 md:px-8 md:pb-8">
        <div data-headline className="relative mb-auto pt-[15vh] md:pt-[19vh]">
          <h1 id="hero-title" aria-label={HEADLINE} className="display relative isolate text-[14vw] md:text-[10.6vw]">
            {LINES.map((l, i) => (
              <span key={l} aria-hidden className={`line max-md:hidden ${i === 1 ? 'md:pl-[8vw]' : ''}`}>
                <span data-rise>{l}</span>
              </span>
            ))}
            {LINES_PHONE.map((l) => (
              <span key={l} aria-hidden className="line md:hidden">
                <span data-rise>{l}</span>
              </span>
            ))}
            {/* The double take: an outlined echo of the headline that trails the cursor. */}
            <span
              ref={echo}
              aria-hidden
              className="outline-text pointer-events-none absolute inset-0 -z-10 block text-lime [translate:0.05em_0.045em]"
            >
              {LINES.map((l, i) => (
                <span key={l} className={`block max-md:hidden ${i === 1 ? 'md:pl-[8vw]' : ''}`}>
                  {l}
                </span>
              ))}
              {LINES_PHONE.map((l) => (
                <span key={l} className="block md:hidden">
                  {l}
                </span>
              ))}
            </span>
          </h1>
        </div>

        <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <p data-fade className="max-w-[30ch] text-[17px] leading-snug text-paper md:text-[19px]">
            Digital experiences. Creative development. Interfaces that refuse to be ignored.
          </p>
          <div data-fade className="flex items-end justify-between gap-10 text-[14px] text-ash md:justify-end">
            <p className="tabular">
              {profile.location.split(',')[0]}
              <span className="ml-3 text-paper">{time}</span>
            </p>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault()
                scrollToTarget(lenis, '#work')
              }}
              className="group flex items-center gap-3 text-paper"
            >
              See the work
              <span className="relative block h-9 w-px overflow-hidden bg-ash/40">
                <span className="absolute inset-x-0 top-0 h-1/2 bg-lime motion-safe:animate-[drip_1.8s_var(--ease-quart)_infinite] [[data-motion=still]_&]:animate-none" />
              </span>
            </a>
          </div>
        </div>
      </div>
      <style>{`@keyframes drip{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </section>
  )
}

function useMumbaiTime() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: profile.timeZone })
    const tick = () => setTime(fmt.format(new Date()))
    tick()
    const id = window.setInterval(tick, 30_000)
    return () => window.clearInterval(id)
  }, [])
  return time
}
