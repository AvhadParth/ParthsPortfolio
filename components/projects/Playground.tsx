'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import { projects, type Project } from '@/data/projects'
import { useProjectTransition } from '@/components/animations/ProjectTransition'
import BrowserWindow from './BrowserWindow'

/**
 * Art-directed slots, repeated along the track. y in % of the stage height,
 * w in vw, depth > 1 = closer (moves faster, sits higher), rot in degrees.
 */
const PATTERN = [
  { y: 13, w: 29, depth: 1.0, rot: -1.5 },
  { y: 47, w: 22, depth: 0.82, rot: 2.5 },
  { y: 18, w: 24, depth: 1.16, rot: 1 },
  { y: 45, w: 26, depth: 0.92, rot: -2.5 },
]
const START = 34 // vw: first window's left edge
const STEP = 23 // vw between windows
const H_RATIO = 752 / 1280

type Slot = { x: number; y: number; w: number; depth: number; rot: number }
const slots: Slot[] = projects.map((_, i) => ({ ...PATTERN[i % PATTERN.length], x: START + i * STEP }))
const last = slots[slots.length - 1]
const TRAVEL = last.x + last.w / 2 - 62 // vw: scroll until the last window sits right of centre

const pad = (n: number) => String(n).padStart(2, '0')

export default function Playground() {
  return (
    <section id="work" data-theme="light" aria-labelledby="work-title" className="relative bg-paper text-black">
      <Canvas />
      <List />
    </section>
  )
}

/* ── Desktop: the pinned canvas ─────────────────────────────────────── */

function Canvas() {
  const stage = useRef<HTMLDivElement>(null)
  const wins = useRef<(HTMLAnchorElement | null)[]>([])
  const [active, setActive] = useState<number | null>(null)
  const { open } = useProjectTransition()

  // Per-window animated values that the render loop composes.
  const state = useRef(projects.map(() => ({ px: 0, py: 0, scale: 1 })))
  const progress = useRef(0)
  const bar = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = stage.current
    const mq = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)')
    if (!el || !mq.matches) return

    const render = (time = 0) => {
      const vw = window.innerWidth / 100
      const vh = window.innerHeight / 100
      const still = getMotion().still
      slots.forEach((s, i) => {
        const node = wins.current[i]
        if (!node) return
        const st = state.current[i]
        const sx = s.x - progress.current * TRAVEL // vw, left edge on screen
        // Parallax around the centre of the screen: far windows lag, near ones lead.
        const par = (sx + s.w / 2 - 50) * (s.depth - 1) * 0.7
        // Entry choreography as a window comes in from the right.
        const t = gsap.utils.clamp(0, 1, (104 - sx) / 34)
        const e = 1 - t
        const side = i % 2 ? 1 : -1
        const lift = e * e * 34 * side // vh
        const float = still ? 0 : Math.sin(time * 0.0008 + i * 1.7) * 5
        const x = (sx + par) * vw + st.px
        const y = lift * vh + st.py + float
        const rz = s.rot + e * 9 * side
        const ry = e * -38
        const scale = (0.86 + 0.14 * t) * st.scale
        node.style.transform = `translate3d(${x}px, ${y}px, 0) perspective(1600px) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`
        node.style.opacity = String(Math.min(1, t * 1.6))
      })
    }

    const tick = (t: number) => render(t * 1000)
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: () => `+=${(TRAVEL / 100) * window.innerWidth * 1.15}`,
      pin: true,
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        progress.current = self.progress
        bar.current?.style.setProperty('scale', `${self.progress} 1`)
      },
      onToggle: (self) => {
        if (self.isActive) gsap.ticker.add(tick)
        else gsap.ticker.remove(tick)
      },
    })
    render()
    // Before the pin starts the windows are still visible below: keep them rendering.
    gsap.ticker.add(tick)
    const idle = window.setTimeout(() => !st.isActive && gsap.ticker.remove(tick), 50)
    return () => {
      window.clearTimeout(idle)
      gsap.ticker.remove(tick)
      st.kill()
    }
  }, [])

  // Focus a window: it comes forward, the others are nudged away from it.
  const focus = (i: number | null) => {
    setActive(i)
    const vw = window.innerWidth / 100
    const vh = window.innerHeight / 100
    const centre = (k: number) => {
      const s = slots[k]
      return { x: (s.x - progress.current * TRAVEL + s.w / 2) * vw, y: s.y * vh + (s.w * H_RATIO * vw) / 2 }
    }
    projects.forEach((_, k) => {
      const st = state.current[k]
      if (i === null || k === i) {
        gsap.to(st, { px: 0, py: 0, scale: k === i ? 1.07 : 1, duration: 0.9, ease: 'expo.out', overwrite: true })
        return
      }
      const a = centre(i)
      const b = centre(k)
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy) || 1
      const push = 70 * gsap.utils.clamp(0, 1, 1 - dist / (75 * vw))
      gsap.to(st, { px: (dx / dist) * push, py: (dy / dist) * push, scale: 0.97, duration: 0.9, ease: 'expo.out', overwrite: true })
    })
  }

  const current = active === null ? null : projects[active]

  return (
    <div ref={stage} className="pg-canvas relative h-svh overflow-clip" data-hovering={active !== null}>
      {/* Background typography: the section title, swapped for the focused project's name. */}
      <div className="pointer-events-none absolute inset-x-0 top-[13vh] select-none px-8">
        <h2
          id="work-title"
          className={`display text-[15.5vw] text-black/[0.06] transition-[opacity,translate] duration-700 ease-(--ease-expo) ${current ? '-translate-y-6 opacity-0' : ''}`}
        >
          Selected
          <br />
          work
        </h2>
      </div>
      <p
        aria-hidden
        key={current?.id ?? 'none'}
        className="display outline-text pointer-events-none absolute inset-x-0 top-[13vh] px-8 text-[15.5vw] text-black/25 motion-safe:animate-[rise_0.8s_var(--ease-expo)]"
      >
        {current?.title}
      </p>

      {/* The windows. */}
      <ol className="absolute inset-0">
        {projects.map((p, i) => {
          const s = slots[i]
          return (
            <li key={p.id}>
              <a
                ref={(n) => {
                  wins.current[i] = n
                }}
                href={`/projects/${p.id}`}
                data-cursor="Explore"
                data-active={active === i}
                className="pg-win absolute top-0 left-0 block origin-center will-change-transform"
                style={{ top: `${s.y}%`, width: `${s.w}vw`, zIndex: active === i ? 30 : Math.round(s.depth * 10) }}
                onPointerEnter={() => focus(i)}
                onPointerLeave={() => focus(null)}
                onFocus={() => focus(i)}
                onBlur={() => focus(null)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return
                  e.preventDefault()
                  open(p.id, e.currentTarget.querySelector('[data-screen]'))
                }}
              >
                <span className="sr-only">
                  {p.title}: {p.category}. Open case study.
                </span>
                <BrowserWindow project={p} active={active === i} />
              </a>
            </li>
          )
        })}
      </ol>

      {/* Caption: what you're looking at. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex items-end justify-between gap-10 px-8 pb-7">
        <Caption project={current} index={active} />
        <div className="w-[22vw] max-w-72 shrink-0 pb-1.5 text-[13px] text-stone">
          <span className="mb-2 flex justify-between">
            <span>{current ? 'Click to open the case study' : 'Scroll to move through the work'}</span>
          </span>
          <span className="relative block h-px bg-black/15">
            <span ref={bar} className="absolute inset-0 origin-left bg-black" style={{ scale: '0 1' }} />
          </span>
        </div>
      </div>
      <style>{`@keyframes rise{from{opacity:0;transform:translateY(24px)}}`}</style>
    </div>
  )
}

function Caption({ project, index }: { project: Project | null; index: number | null }) {
  if (!project || index === null) {
    return (
      <p className="max-w-[34ch] text-[15px] leading-snug text-stone">
        {projects.length} websites, recorded live. Point at a window to look closer.
      </p>
    )
  }
  return (
    <div key={project.id} className="max-w-[46ch] motion-safe:animate-[rise_0.7s_var(--ease-expo)]">
      <p className="tabular mb-1 text-[13px] text-stone">
        {pad(index + 1)} / {pad(projects.length)}
      </p>
      <p className="font-display text-[clamp(28px,2.6vw,44px)] leading-none font-medium tracking-tight">{project.title}</p>
      <p className="mt-2 text-[15px] leading-snug text-stone">
        <span className="text-black">{project.category}.</span> {project.summary}
      </p>
    </div>
  )
}

/* ── Phones and reduced motion: a vertical sequence ─────────────────── */

function List() {
  const { open } = useProjectTransition()
  return (
    <div className="pg-list px-5 pt-28 pb-24 md:px-8">
      <h2 className="display mb-14 text-[19vw] md:text-[12vw]">
        Selected
        <br />
        work
      </h2>
      <ol className="space-y-20 md:space-y-28">
        {projects.map((p, i) => (
          <li key={p.id} className={`pg-item ${i % 2 ? 'ml-[8%] md:ml-[30%]' : 'mr-[8%] md:mr-[30%]'}`}>
            <Link
              href={`/projects/${p.id}`}
              className="group block"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                open(p.id, e.currentTarget.querySelector('[data-screen]'))
              }}
            >
              <BrowserWindow project={p} className={i % 2 ? 'rotate-[1.2deg]' : '-rotate-[1.2deg]'} />
              <div className="mt-5 flex items-baseline justify-between gap-4">
                <h3 className="font-display text-[clamp(30px,7vw,56px)] leading-none font-medium tracking-tight">{p.title}</h3>
                <span className="tabular shrink-0 text-[13px] text-stone">
                  {pad(i + 1)} / {pad(projects.length)}
                </span>
              </div>
              <p className="mt-2 max-w-[52ch] text-[15px] leading-snug text-stone">
                <span className="text-black">{p.category}.</span> {p.summary}
              </p>
              <span className="ulink mt-4 inline-block text-[15px]">Open case study</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
