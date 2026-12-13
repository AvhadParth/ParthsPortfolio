'use client'

import dynamic from 'next/dynamic'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import TypePressure from './TypePressure'
import MagneticField from './MagneticField'
import Mechanics from './Mechanics'

const LiquidMatter = dynamic(() => import('./LiquidMatter'), {
  ssr: false,
  loading: () => <p className="grid size-full place-items-center text-[14px] text-ash">Loading WebGL</p>,
})

const EXPERIMENTS = [
  {
    id: 'liquid',
    name: 'Liquid matter',
    built: 'WebGL shader in React Three Fiber',
    how: 'Move the pointer over the surface to pull it. Press to send a pulse through it.',
    Component: LiquidMatter,
  },
  {
    id: 'type',
    name: 'Type under pressure',
    built: 'Variable font weight, driven by pointer distance',
    how: 'Run the pointer across the letters.',
    Component: TypePressure,
  },
  {
    id: 'field',
    name: 'Magnetic field',
    built: 'Canvas 2D, redrawn only when the pointer moves',
    how: 'Every needle turns to face the pointer.',
    Component: MagneticField,
  },
  {
    id: 'mechanics',
    name: 'Small mechanics',
    built: 'GSAP springs and CSS transitions',
    how: 'Four micro-interactions. Each one answers a different input.',
    Component: Mechanics,
  },
]

const TITLE = ['T', 'h', 'e', ' ', 'l', 'a', 'b']

export default function Lab() {
  const intro = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const coords = useRef<HTMLSpanElement>(null)
  const bench = useRef<HTMLDivElement>(null)

  // Scroll-driven assembly: the letters start scattered in depth and lock into place.
  useLayoutEffect(() => {
    const el = intro.current
    if (!el || getMotion().reduced) return
    const ctx = gsap.context(() => {
      const letters = gsap.utils.toArray<HTMLElement>('[data-glyph]')
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top top', end: '+=110%', pin: true, scrub: 0.6 } })
        .from(letters, {
          yPercent: (i) => [-60, 80, -30, 0, 70, -80, 40][i],
          xPercent: (i) => [-40, 30, -10, 0, 25, -35, 50][i],
          rotationX: (i) => [-80, 60, 90, 0, -70, 50, -90][i],
          rotationZ: (i) => [-25, 18, -12, 0, 30, -20, 14][i],
          z: (i) => [-400, 300, -600, 0, 200, -300, -500][i],
          opacity: 0.12,
          ease: 'power2.out',
          stagger: 0.02,
        })
        .from('[data-lab-copy]', { autoAlpha: 0, y: 30, ease: 'power2.out' }, 0.55)
    }, el)
    return () => ctx.revert()
  }, [])

  // Live pointer readout on the bench, like an instrument.
  useEffect(() => {
    const el = bench.current
    if (!el) return
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = Math.round(((e.clientX - r.left) / r.width) * 1000)
      const y = Math.round(((e.clientY - r.top) / r.height) * 1000)
      if (coords.current) coords.current.textContent = `x ${String(x).padStart(4, '0')}  y ${String(y).padStart(4, '0')}`
    }
    el.addEventListener('pointermove', move)
    return () => el.removeEventListener('pointermove', move)
  }, [])

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = EXPERIMENTS.length
    const next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const k = (next + n) % n
    setActive(k)
    tabs.current[k]?.focus()
  }

  const exp = EXPERIMENTS[active]

  return (
    <section id="lab" data-theme="dark" aria-labelledby="lab-title" className="relative bg-black text-paper">
      <div ref={intro} className="flex h-svh flex-col justify-center overflow-clip px-5 md:px-8">
        <h2 id="lab-title" aria-label="The lab" className="display flex justify-center text-[23vw] leading-none [perspective:900px] md:text-[22vw]">
          {TITLE.map((c, i) => (
            <span key={i} data-glyph aria-hidden className={`inline-block ${c === ' ' ? 'w-[0.22em]' : ''} ${i >= 4 ? 'text-lime' : ''}`}>
              {c}
            </span>
          ))}
        </h2>
        <p data-lab-copy className="mx-auto mt-6 max-w-[40ch] text-center text-[17px] leading-snug text-ash md:text-[19px]">
          Where I try things before they end up in client work. Motion, type and WebGL you can play with, right here.
        </p>
      </div>

      <div className="px-5 pb-28 md:px-8 md:pb-36">
        <div className="grid gap-8 lg:grid-cols-[minmax(260px,1fr)_3fr] lg:gap-12">
          <div>
            <div role="tablist" aria-label="Experiments" aria-orientation="vertical" className="flex flex-col border-t border-white/15">
              {EXPERIMENTS.map((x, i) => (
                <button
                  key={x.id}
                  ref={(n) => {
                    tabs.current[i] = n
                  }}
                  role="tab"
                  id={`tab-${x.id}`}
                  aria-selected={active === i}
                  aria-controls={`panel-${x.id}`}
                  tabIndex={active === i ? 0 : -1}
                  onClick={() => setActive(i)}
                  onKeyDown={(e) => onKey(e, i)}
                  className="group flex items-baseline gap-4 border-b border-white/15 py-4 text-left"
                >
                  <span className="tabular shrink-0 text-[13px] whitespace-nowrap text-ash">Exp. {String(i + 1).padStart(2, '0')}</span>
                  <span
                    className={`font-display text-[clamp(22px,2.2vw,32px)] leading-tight tracking-tight transition-colors ${
                      active === i ? 'text-lime' : 'text-paper/55 group-hover:text-paper'
                    }`}
                  >
                    {x.name}
                  </span>
                </button>
              ))}
            </div>
            <div key={exp.id} className="mt-6 max-w-[36ch] motion-safe:animate-[rise_0.6s_var(--ease-expo)]">
              <p className="text-[15px] leading-snug text-paper">{exp.how}</p>
              <p className="mt-2 text-[13px] text-ash">Built with: {exp.built}</p>
            </div>
          </div>

          <div ref={bench} className="crosshairs relative p-3">
            <div
              role="tabpanel"
              id={`panel-${exp.id}`}
              aria-labelledby={`tab-${exp.id}`}
              className={`relative overflow-hidden bg-black ${exp.id === 'mechanics' ? '' : 'aspect-[4/5] sm:aspect-[16/10]'}`}
            >
              <exp.Component key={exp.id} />
            </div>
            <div className="mt-3 flex justify-between text-[12px] text-ash" aria-hidden>
              <span>{exp.name}</span>
              <span ref={coords} className="tabular whitespace-pre">
                x 0000  y 0000
              </span>
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes rise{from{opacity:0;transform:translateY(16px)}}`}</style>
    </section>
  )
}
