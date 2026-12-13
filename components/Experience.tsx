'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Lenis from 'lenis'
import { projects, VIDEO_SIZE } from '@/data/projects'
import { profile } from '@/data/profile'
import { getMotion, setMotionPaused, subscribeMotion, useMotion } from '@/lib/motion'
import type { CardStage, CardSpec, Segment } from '@/lib/stage/engine'
import ProjectDialog, { type Origin } from './ProjectDialog'

/* ---------- Data ---------- */

const cardSrc = (path: string) => path.replace('/images/projects/', '/cards/').replace('.webp', '.jpg')

/** Posters first, then each project's second and third screens, so neighbours differ. */
function buildCards(mobile: boolean): CardSpec[] {
  const rounds = mobile ? 2 : 3
  const out: CardSpec[] = []
  for (let r = 0; r < rounds; r++) {
    projects.forEach((p, project) => {
      const src = r === 0 ? p.media.poster : p.media.stills[r - 1]
      if (src) out.push({ src: cardSrc(src), project, primary: r === 0 })
    })
  }
  return out
}

const SECTORS = (() => {
  const counts = new Map<string, number>()
  projects.forEach((p) => p.sectors.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1)))
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
})()

const NAV = [
  { id: 'index', label: 'Index' },
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
] as const

const INTRO_WORDS = profile.intro.split(' ')
const BLUE_WORDS = new Set(['memorable', 'design,', 'technology', 'interaction.'])

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/* ---------- Component ---------- */

export default function Experience() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const heroPinRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const heroFadeRef = useRef<HTMLDivElement>(null)
  const indexRef = useRef<HTMLElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)
  const stripRef = useRef<HTMLElement>(null)
  const aboutRef = useRef<HTMLElement>(null)
  const wordsRef = useRef<HTMLParagraphElement>(null)
  const workRef = useRef<HTMLElement>(null)
  const contactRef = useRef<HTMLElement>(null)
  const gridRefs = useRef<(HTMLDivElement | null)[]>([])

  const stage = useRef<CardStage | null>(null)
  const lenis = useRef<Lenis | null>(null)
  const openedFrom = useRef<{ card: number } | null>(null)

  const [open, setOpen] = useState<number | null>(null)
  const openRef = useRef<number | null>(null)
  useEffect(() => {
    openRef.current = open
  }, [open])
  const [sector, setSector] = useState<string | null>(null)
  const [stripProject, setStripProject] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const [tone, setTone] = useState<'dark' | 'light'>('dark')
  const motion = useMotion()

  const pulled = useMemo(
    () => (sector ? projects.map((p, i) => (p.sectors.includes(sector) ? i : -1)).filter((i) => i >= 0) : []),
    [sector],
  )

  /* ----- Open / close ----- */

  const openProject = useCallback((index: number, card: number | null) => {
    openedFrom.current = card == null ? null : { card }
    lenis.current?.stop()
    setOpen(index)
  }, [])

  const getOrigin = useCallback((index: number): Origin | null => {
    const s = stage.current
    const from = openedFrom.current
    if (s && from && s.cardProject(from.card) === index && document.documentElement.classList.contains('gl')) {
      return s.screenRect(from.card)
    }
    const el = gridRefs.current[index]
    if (!el) return null
    const r = el.getBoundingClientRect()
    if (r.bottom < 0 || r.top > window.innerHeight) return null
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height, rotation: 0 }
  }, [])

  /* ----- Scroll, WebGL stage, per-frame effects ----- */

  useEffect(() => {
    const root = document.documentElement
    const gl = root.classList.contains('gl')
    // Smooth scrolling only with the 3D scene; reduced motion keeps native scrolling.
    const l = gl ? new Lenis({ autoRaf: true, anchors: { offset: 0 }, lerp: 0.11 }) : null
    lenis.current = l

    // Section geometry, measured on load and resize.
    const geo = { H: 1, hero: [0, 0], index: [0, 0], strip: [0, 0], about: [0, 0], work: [0, 0], contact: [0, 0] }
    const measure = () => {
      geo.H = window.innerHeight
      const m = (el: HTMLElement | null) => {
        if (!el) return [0, 0]
        const r = el.getBoundingClientRect()
        return [r.top + window.scrollY, r.height]
      }
      geo.hero = m(heroRef.current)
      geo.index = m(indexRef.current)
      geo.strip = m(stripRef.current)
      geo.about = m(aboutRef.current)
      geo.work = m(workRef.current)
      geo.contact = m(contactRef.current)
    }

    const segments = (): Segment[] => {
      const { H } = geo
      const I = geo.index[0]
      const indexEnd = I + geo.index[1] - H
      const S = geo.strip[0]
      const stripEnd = S + geo.strip[1] - H
      const A = geo.about[0]
      const aboutEnd = A + geo.about[1] - H
      const holdEnd = indexEnd - 0.35 * H
      return [
        { from: 0, to: 0.3 * H, a: 'ribbon', b: 'ribbon', pa: [0, 0], pb: [0, 0] },
        { from: 0.3 * H, to: I - 0.05 * H, a: 'ribbon', b: 'stack', pa: [0, 0], pb: [0, 0] },
        { from: I - 0.05 * H, to: holdEnd, a: 'stack', b: 'stack', pa: [0, 1], pb: [0, 0] },
        { from: holdEnd, to: S + 0.1 * H, a: 'stack', b: 'strip', pa: [1, 1], pb: [0, 0] },
        { from: S + 0.1 * H, to: stripEnd, a: 'strip', b: 'strip', pa: [0, 1], pb: [0, 0] },
        { from: stripEnd, to: A + 0.1 * H, a: 'strip', b: 'tunnel', pa: [1, 1], pb: [0, 0] },
        { from: A + 0.1 * H, to: aboutEnd, a: 'tunnel', b: 'tunnel', pa: [0, 1], pb: [0, 0] },
      ]
    }

    // Navigation state works with or without WebGL.
    let lastActive: string | null = null
    let lastTone = 'dark'
    const updateNav = (y: number) => {
      const mid = y + geo.H * 0.45
      let a: string | null = null
      if (mid >= geo.contact[0]) a = 'contact'
      else if (mid >= geo.work[0]) a = 'work'
      else if (mid >= geo.about[0]) a = 'about'
      else if (mid >= geo.index[0]) a = 'index'
      if (a !== lastActive) setActive((lastActive = a))
      const top = y + 30
      const t = top >= geo.about[0] ? 'light' : 'dark'
      if (t !== lastTone) setTone((lastTone = t) as 'dark' | 'light')
    }

    let disposed = false
    const cleanups: (() => void)[] = []

    const start = async () => {
      measure()
      if (!l || !canvasRef.current) {
        const onScroll = () => updateNav(window.scrollY)
        window.addEventListener('scroll', onScroll, { passive: true })
        cleanups.push(() => window.removeEventListener('scroll', onScroll))
        onScroll()
        return
      }

      const { CardStage } = await import('@/lib/stage/engine')
      if (disposed) return
      let lastY = -1
      let lastStrip = -1
      let visible = true
      const words = wordsRef.current ? [...wordsRef.current.querySelectorAll<HTMLElement>('.w')] : []
      const lit: boolean[] = words.map(() => false)

      let px = -1
      let py = -1
      let moved = false
      let heroShift = 0
      const mobile = window.innerWidth < 760
      let s: CardStage
      try {
        s = new CardStage(canvasRef.current, {
          cards: buildCards(mobile),
          getScroll: () => l.animatedScroll,
          getVelocity: () => l.velocity,
          onFrame: (y) => frame(y),
        })
      } catch {
        root.classList.remove('gl')
        l.destroy()
        lenis.current = null
        measure()
        const onScroll = () => updateNav(window.scrollY)
        window.addEventListener('scroll', onScroll, { passive: true })
        cleanups.push(() => window.removeEventListener('scroll', onScroll))
        return
      }
      stage.current = s
      s.still = getMotion().still
      cleanups.push(subscribeMotion(() => (s.still = getMotion().still)))

      // The hero headline goes into the scene as a texture, at the exact spot
      // the (invisible) HTML headline occupies, so cards can pass both sides of it.
      const drawHeadline = async () => {
        const h1 = titleRef.current
        const pin = heroPinRef.current
        if (!h1 || !pin) return
        const family = getComputedStyle(h1).fontFamily
        await Promise.all([
          document.fonts.load(`400 100px ${family}`),
          document.fonts.load(`italic 400 100px ${family}`),
        ]).catch(() => {})
        if (disposed) return
        const hr = h1.getBoundingClientRect()
        const pr = pin.getBoundingClientRect()
        const pad = 60
        s.setHeadline(
          (ctx, dpr) => {
            const W = hr.width + pad * 2
            const Hh = hr.height + pad * 2
            ctx.canvas.width = Math.ceil(W * dpr)
            ctx.canvas.height = Math.ceil(Hh * dpr)
            ctx.scale(dpr, dpr)
            ctx.fillStyle = getComputedStyle(h1).color
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            h1.querySelectorAll<HTMLElement>('[data-line]').forEach((line) => {
              const cs = getComputedStyle(line.firstElementChild ?? line)
              const r = line.getBoundingClientRect()
              ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
              if ('letterSpacing' in ctx) (ctx as { letterSpacing: string }).letterSpacing = cs.letterSpacing
              ctx.fillText(line.textContent ?? '', r.left - hr.left + r.width / 2 + pad, r.top - hr.top + r.height / 2 + pad)
            })
            return { width: W, height: Hh }
          },
          s.vh / 2 - (hr.top - pr.top + hr.height / 2),
        )
        // horizontal offset of the headline from the viewport centre
        heroShift = hr.left + hr.width / 2 - s.vw / 2
      }
      await drawHeadline()
      if (disposed) return
      s.setSegments(segments())

      let resizeRaf = 0
      let lastW = window.innerWidth
      let lastH = window.innerHeight
      const onResize = () => {
        cancelAnimationFrame(resizeRaf)
        resizeRaf = requestAnimationFrame(() => {
          // ignore small height changes from mobile browser toolbars
          const w = window.innerWidth
          const h = window.innerHeight
          if (w === lastW && Math.abs(h - lastH) < 120) return
          lastW = w
          lastH = h
          s.resize()
          measure()
          s.setSegments(segments())
          drawHeadline()
        })
      }
      window.addEventListener('resize', onResize)
      cleanups.push(() => window.removeEventListener('resize', onResize))

      // Pointer: hover label and click-to-open on the 3D cards.
      const interactive = (t: EventTarget | null) =>
        t instanceof Element && !!t.closest('a,button,input,textarea,select,dialog,[data-no-pick]')
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        px = e.clientX
        py = e.clientY
        if (interactive(e.target)) s.clearPointer()
        else s.setPointer(px, py)
        moved = true
      }
      const onLeave = () => {
        s.clearPointer()
        moved = true
      }
      const onClick = (e: MouseEvent) => {
        if (interactive(e.target) || openRef.current != null) return
        s.setPointer(e.clientX, e.clientY)
        const i = s.pick()
        if (i < 0) return
        openProject(s.cardProject(i), i)
      }
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
      window.addEventListener('click', onClick)
      cleanups.push(() => {
        window.removeEventListener('pointermove', onMove)
        document.documentElement.removeEventListener('pointerleave', onLeave)
        window.removeEventListener('click', onClick)
      })

      function frame(y: number) {
        const { H } = geo
        const scrolled = y !== lastY
        lastY = y
        if (moved || scrolled) {
          moved = false
          const hit = px >= 0 ? s.pick() : -1
          if (hit !== s.hovered) {
            s.hovered = hit
            document.body.style.cursor = hit >= 0 ? 'pointer' : ''
            const label = labelRef.current
            if (label) {
              if (hit >= 0) label.textContent = `Open ${projects[s.cardProject(hit)].title}`
              label.classList.toggle('is-on', hit >= 0)
            }
          }
          if (s.hovered >= 0 && labelRef.current) {
            labelRef.current.style.translate = `${px + 16}px ${py + 18}px`
          }
        }
        if (!scrolled) return
        updateNav(y)

        // hero headline: blur sideways and fade as the ribbon turns into the pile
        const h = clamp((y - 0.08 * H) / (0.7 * H))
        s.setHeadlineFx(h * h * 0.06, 1 - clamp(h * 1.25), heroShift - h * s.vw * 0.12)
        if (heroFadeRef.current) {
          heroFadeRef.current.style.opacity = String(1 - clamp(h * 2.2))
          heroFadeRef.current.style.filter = h > 0.01 ? `blur(${h * 10}px)` : ''
        }

        // marker sweep across the index heading
        if (markerRef.current) {
          const m = clamp((y - (geo.index[0] - 0.35 * H)) / (0.45 * H))
          markerRef.current.style.setProperty('--hl', m.toFixed(3))
        }

        // words light up through the about tunnel
        const ap = clamp((y - geo.about[0] + 0.2 * H) / (geo.about[1] - H * 1.3))
        words.forEach((w, i) => {
          const on = ap * words.length * 1.15 > i + 0.5
          if (on !== lit[i]) {
            lit[i] = on
            w.classList.toggle('on', on)
          }
        })

        // fog colour follows the page colour behind the canvas
        const dark = clamp((y - (geo.about[0] - 0.55 * H)) / (0.5 * H))
        const blue = clamp((y - (geo.about[0] + geo.about[1] - 1.9 * H)) / (0.9 * H))
        s.setTone(dark, blue)

        // centre of the strip drives the label beneath it
        if (s.stripCenter >= 0 && s.stripCenter !== lastStrip) {
          lastStrip = s.stripCenter
          setStripProject(s.cardProject(lastStrip))
        }

        const v = y < geo.about[0] + geo.about[1] - H * 0.9
        if (v !== visible) {
          visible = v
          s.setVisible(v)
          if (canvasRef.current) canvasRef.current.style.visibility = v ? '' : 'hidden'
          if (!v) {
            s.hovered = -1
            labelRef.current?.classList.remove('is-on')
            document.body.style.cursor = ''
          }
        }
      }
    }

    start()
    // Fonts and images can change section heights after first measure.
    const late = () => measure()
    document.fonts?.ready.then(late)
    window.addEventListener('load', late)

    return () => {
      disposed = true
      window.removeEventListener('load', late)
      cleanups.forEach((c) => c())
      stage.current?.dispose()
      stage.current = null
      l?.destroy()
      lenis.current = null
      document.body.style.cursor = ''
    }
  }, [])

  // Pulled-out projects in the pile.
  useEffect(() => {
    if (stage.current) stage.current.pulled = sector ? new Set(pulled) : null
  }, [sector, pulled])

  // Pause the endless ribbon and the videos.
  const toggleMotion = () => setMotionPaused(!motion.paused)

  /* ---------- Markup ---------- */

  const stripP = projects[stripProject]

  return (
    <>
      <a
        href="#work"
        className="pill pill-dark fixed top-3 left-3 z-50 -translate-y-24 focus-visible:translate-y-0"
      >
        Skip to the work
      </a>

      <Nav active={active} tone={tone} />

      <canvas ref={canvasRef} className="stage-canvas" aria-hidden="true" />
      <div ref={labelRef} className="cursor-label" aria-hidden="true" />

      <main id="main">
        {/* ---------- Hero: the ribbon ---------- */}
        <section
          ref={heroRef}
          id="top"
          className="scene"
          style={{ '--scene-h': '175svh' } as CSSProperties}
          aria-labelledby="hero-title"
        >
          <div ref={heroPinRef} className="scene-pin layer grid min-h-svh place-items-center px-5">
            <div className="flex flex-col items-center text-center">
              <h1 id="hero-title" ref={titleRef} className="hero-title display text-[clamp(3.6rem,12.4vw,12.5rem)]">
                <span data-line className="block">
                  <span>Websites that</span>
                </span>
                <span data-line className="block">
                  <em>feel alive.</em>
                </span>
              </h1>
              <div
                ref={heroFadeRef}
                className="mt-7 flex flex-col items-center gap-6 md:mt-10 md:items-start md:self-end md:text-left"
              >
                <p className="max-w-[31ch] text-[clamp(1rem,1.25vw,1.15rem)] leading-snug text-blue text-balance md:text-pretty">
                  I’m Parth, a developer in Mumbai. These are eleven sites I’ve worked on, for brands that sell
                  watches, wine, perfume, rice and more.
                </p>
                <a href="#work" className="pill pill-dark no-gl-only">
                  See the work
                </a>
              </div>
            </div>
            <div className="gl-only absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-sm text-muted md:p-7">
              <p>Scroll to sort through them</p>
              <button type="button" className="pill bg-white/70 text-sm" onClick={toggleMotion} aria-pressed={motion.paused}>
                {motion.paused ? 'Play motion' : 'Pause motion'}
              </button>
            </div>
          </div>
        </section>

        {/* ---------- Index: the pile, with filters ---------- */}
        <section
          ref={indexRef}
          id="index"
          className="scene"
          style={{ '--scene-h': '290svh' } as CSSProperties}
          aria-labelledby="index-title"
        >
          <div className="scene-pin layer px-5 py-24 md:px-10 md:py-28">
            <div className="grid h-full content-between gap-8 md:grid-cols-[1fr_auto] md:content-stretch">
              <div>
                <h2 id="index-title" className="display max-w-[11ch] text-[clamp(2.6rem,5.2vw,5rem)] text-balance">
                  Eleven sites, one pile. <span ref={markerRef} className="marker">Pull out</span> the ones you’re
                  curious about.
                </h2>
                <div className="mt-6 max-w-[34ch] text-[0.95rem] leading-snug text-muted" aria-live="polite">
                  {sector ? (
                    <p>
                      {pulled.length} {pulled.length === 1 ? 'site' : 'sites'} in {sector.toLowerCase()}:{' '}
                      {pulled.map((i, n) => (
                        <span key={i}>
                          {n > 0 && (n === pulled.length - 1 ? ' and ' : ', ')}
                          <button
                            type="button"
                            className="text-ink underline decoration-1 underline-offset-[3px] hover:text-blue"
                            onClick={() => openProject(i, null)}
                          >
                            {projects[i].title}
                          </button>
                        </span>
                      ))}
                      .
                    </p>
                  ) : (
                    <p className="js-only">
                      Choose what the brand sells<span className="gl-only">, and those sites come out of the pile</span>.
                    </p>
                  )}
                </div>
              </div>

              <div className="js-only self-end md:w-64" data-no-pick>
                <h3 className="mb-2 text-sm text-muted max-md:sr-only">What the brand sells</h3>
                <ul className="flex gap-2 overflow-x-auto pb-1 max-md:-mx-5 max-md:px-5 md:block md:space-y-0">
                  {SECTORS.map(([name, count]) => (
                    <li key={name} className="shrink-0">
                      <button
                        type="button"
                        className="filter-btn max-md:rounded-full max-md:border-0 max-md:bg-white/75 max-md:px-3.5 max-md:py-2 max-md:aria-pressed:bg-ink max-md:aria-pressed:text-white"
                        aria-pressed={sector === name}
                        onClick={() => setSector(sector === name ? null : name)}
                      >
                        <span className="whitespace-nowrap">
                          <span className="dot max-md:hidden" />
                          {name}
                        </span>
                        <span className="count">{count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {sector && (
                  <button type="button" className="mt-3 text-sm text-muted underline underline-offset-4 max-md:hidden" onClick={() => setSector(null)}>
                    Put them back
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Strip: a curved band of screens ---------- */}
        <section
          ref={stripRef}
          id="strip"
          className="scene gl-only"
          style={{ '--scene-h': '330svh' } as CSSProperties}
          aria-labelledby="strip-title"
        >
          <div className="scene-pin layer flex flex-col items-center justify-between px-5 pt-24 pb-8 text-center md:pt-28 md:pb-12">
            <h2 id="strip-title" className="display max-w-[18ch] text-[clamp(2.2rem,4.4vw,4.2rem)] text-balance">
              Watches, wine, perfume, rice. <em>Each site starts from what the brand sells.</em>
            </h2>
            <div className="flex flex-col items-center gap-3" data-no-pick>
              <p className="text-sm text-muted" aria-live="polite">
                <span className="display text-[1.6rem] text-ink">{stripP.title}</span>
                <span className="block">{stripP.category}</span>
              </p>
              <button type="button" className="pill pill-dark" onClick={() => openProject(stripProject, null)}>
                Open {stripP.title}
              </button>
            </div>
          </div>
        </section>

        {/* ---------- About: the tunnel ---------- */}
        <section
          ref={aboutRef}
          id="about"
          className="scene on-night bg-night text-white"
          style={{ '--scene-h': '340svh' } as CSSProperties}
          aria-labelledby="about-title"
        >
          <div className="scene-pin layer grid place-items-center px-5 py-28">
            <div className="text-center">
              <h2 id="about-title" className="mb-6 text-sm text-white/60">
                About me
              </h2>
              <p ref={wordsRef} className="reveal-words display mx-auto max-w-[19ch] text-[clamp(2.1rem,4.6vw,4.4rem)] leading-[0.98] text-balance">
                {INTRO_WORDS.map((w, i) => (
                  <span key={i} className={`w${BLUE_WORDS.has(w) ? ' blue' : ''}`}>
                    {w}
                    {i < INTRO_WORDS.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </section>

        <section
          className="on-night layer bg-[linear-gradient(var(--color-night),var(--color-night)_55%,var(--color-blue))] px-5 pt-10 pb-40 text-white md:px-10 md:pt-16 md:pb-56"
          aria-label="Skills, experience and education"
        >
          <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-3">
            <AboutList title="What I do" items={profile.capabilities.map((c) => ({ role: c }))} />
            <AboutList title="Where I’ve worked" items={profile.experience} />
            <AboutList title="Where I study" items={profile.education} />
          </div>
        </section>

        {/* ---------- Work: every project ---------- */}
        <section ref={workRef} id="work" className="on-blue layer bg-blue px-5 pt-28 pb-24 text-white md:px-10 md:pb-32" aria-labelledby="work-title">
          <div className="mx-auto max-w-[1500px]">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-14">
              <h2 id="work-title" className="display text-[clamp(3rem,8vw,7.5rem)]">
                All eleven, <em>up close.</em>
              </h2>
              <p className="max-w-[30ch] text-white/80">Hover a site to play its recording. Click it for screens, tools and the live link.</p>
            </div>
            <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {projects.map((p, i) => (
                <li key={p.id}>
                  <WorkCard
                    index={i}
                    still={motion.still}
                    mediaRef={(el) => {
                      gridRefs.current[i] = el
                    }}
                    onOpen={() => openProject(i, null)}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Contact ---------- */}
        <section ref={contactRef} id="contact" className="on-blue layer bg-blue-deep px-5 pt-24 pb-8 text-white md:px-10 md:pt-36" aria-labelledby="contact-title">
          <div className="mx-auto max-w-[1500px]">
            <h2 id="contact-title" className="display text-[clamp(4rem,15vw,15rem)]">
              Let’s build <em>yours.</em>
            </h2>
            <div className="mt-10 grid gap-10 md:mt-14 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <p className="max-w-[36ch] text-lg text-white/85">
                  Tell me what you sell and what the site needs to do. I’ll write back from Mumbai.
                </p>
                <a href={`mailto:${profile.email}`} className="pill mt-6 h-14 px-7 text-lg text-blue-deep">
                  {profile.email}
                </a>
              </div>
              <ul className="flex flex-wrap gap-2">
                <li>
                  <a className="pill pill-ghost" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a className="pill pill-ghost" href={profile.github} target="_blank" rel="noopener noreferrer">
                    GitHub
                  </a>
                </li>
                <li>
                  <a className="pill pill-ghost" href={profile.resume} target="_blank" rel="noopener">
                    Résumé (PDF)
                  </a>
                </li>
              </ul>
            </div>
            <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-6 text-sm text-white/70 md:mt-36">
              <p>
                © {new Date().getFullYear()} {profile.name}. <LocalTime />
              </p>
              <a href="#top" className="underline underline-offset-4 hover:text-white">
                Back to the top
              </a>
            </footer>
          </div>
        </section>
      </main>

      <ProjectDialog
        projects={projects}
        index={open}
        getOrigin={getOrigin}
        onNavigate={(i) => {
          openedFrom.current = null
          setOpen(i)
        }}
        onClosed={() => {
          setOpen(null)
          lenis.current?.start()
        }}
      />
    </>
  )
}

/* ---------- Pieces ---------- */

function Nav({ active, tone }: { active: string | null; tone: 'dark' | 'light' }) {
  const listRef = useRef<HTMLDivElement>(null)
  const [glide, setGlide] = useState<{ x: number; w: number } | null>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const place = () => {
      const a = list.querySelector<HTMLElement>(`a[data-id="${active}"]`)
      setGlide(a ? { x: a.offsetLeft, w: a.offsetWidth } : null)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [active])

  return (
    <header className="site-nav" data-tone={tone}>
      <a href="#top" className="justify-self-start text-[0.95rem] font-semibold tracking-tight">
        Parth Avhad
      </a>
      <nav aria-label="Sections" className="max-md:hidden">
        <div ref={listRef} className="nav-pill">
          <span
            className="nav-glider"
            aria-hidden="true"
            style={{ translate: `${glide?.x ?? 0}px 0`, width: glide?.w ?? 0, opacity: glide ? 1 : 0 }}
          />
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} data-id={n.id} aria-current={active === n.id ? 'true' : undefined}>
              {n.label}
            </a>
          ))}
        </div>
      </nav>
      <a href="#contact" className={`pill justify-self-end max-md:col-start-3 ${tone === 'light' ? 'text-blue' : 'pill-blue'}`}>
        Start a project
      </a>
    </header>
  )
}

function WorkCard({
  index,
  still,
  mediaRef,
  onOpen,
}: {
  index: number
  still: boolean
  mediaRef: (el: HTMLDivElement | null) => void
  onOpen: () => void
}) {
  const p = projects[index]
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)

  const play = () => {
    const v = video.current
    if (!v || still || !p.media.video || !matchMedia('(hover: hover)').matches) return
    if (!v.src) v.src = p.media.video
    v.play().catch(() => {})
  }
  const stop = () => video.current?.pause()

  return (
    <a
      href={`/projects/${p.id}`}
      className="work-card group"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        onOpen()
      }}
      onPointerEnter={play}
      onPointerLeave={stop}
      onFocus={play}
      onBlur={stop}
    >
      <div ref={mediaRef} className="work-media">
        {p.media.poster && (
          <Image
            src={p.media.poster}
            alt=""
            width={VIDEO_SIZE.width}
            height={VIDEO_SIZE.height}
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
        )}
        {p.media.video && (
          <video
            ref={video}
            className={ready ? 'is-ready' : ''}
            muted
            loop
            playsInline
            preload="none"
            onPlaying={() => setReady(true)}
            aria-hidden="true"
          />
        )}
      </div>
      <span className="mt-3 flex items-baseline justify-between gap-4">
        <span className="display text-[1.75rem]">{p.title}</span>
        <span className="text-right text-sm text-white/75">{p.category}</span>
      </span>
    </a>
  )
}

function AboutList({ title, items }: { title: string; items: { role: string; place?: string; period?: string }[] }) {
  return (
    <div>
      <h3 className="border-b border-white/20 pb-3 text-sm text-white/60">{title}</h3>
      <ul>
        {items.map((it) => (
          <li key={it.role + (it.place ?? '')} className="border-b border-white/10 py-3">
            <p className="font-medium">{it.role}</p>
            {it.place && (
              <p className="text-sm text-white/65">
                {it.place}, {it.period}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function LocalTime() {
  const [t, setT] = useState<string | null>(null)
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: profile.timeZone, hour: 'numeric', minute: '2-digit' })
    const tick = () => setT(fmt.format(new Date()))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [])
  if (!t) return null
  return <span>It’s {t} in Mumbai.</span>
}
