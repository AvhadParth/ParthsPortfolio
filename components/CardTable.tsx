'use client'

import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent } from 'react'
import { gsap, Draggable } from '@/lib/gsap'
import { projects } from '@/data/projects'
import { profile } from '@/data/profile'
import { getMotion, setMotionPaused, useMotion } from '@/lib/motion'
import ProjectDialog, { type Origin } from './ProjectDialog'
import InfoDialog from './InfoDialog'

/*
 * The whole site is one table of project cards. Five ways to arrange them;
 * every card is a real object that moves between arrangements:
 *
 *   Scatter  a pile you can pick up and throw (inertia, tilt while moving)
 *   Deck     a stack: swipe the top card away and it goes to the bottom
 *   Fan      a hand of cards; hover pulls one out and pushes its neighbours
 *   Ring     a carousel you spin by dragging; the front card plays
 *   Grid     everything flat, Pinterest-style, scrolls with a velocity lean
 */

type Mode = 'scatter' | 'deck' | 'fan' | 'ring' | 'grid'

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'scatter', label: 'Scatter', hint: 'Pick a card up and throw it. Click one to open it.' },
  { id: 'deck', label: 'Deck', hint: 'Swipe the top card away, or use the arrow keys.' },
  { id: 'fan', label: 'Fan', hint: 'Point at a card to pull it out of the hand.' },
  { id: 'ring', label: 'Ring', hint: 'Drag sideways to spin. Click the front card to open it.' },
  { id: 'grid', label: 'Grid', hint: 'Every project, laid out flat.' },
]

const SHAPES = ['landscape', 'portrait', 'square', 'landscape', 'portrait', 'landscape', 'square', 'portrait', 'landscape', 'square', 'portrait'] as const
const SIZES = [1.3, 1.0, 1.1, 1.05, 0.95, 1.2, 1.0, 0.95, 1.15, 0.9, 1.05]

type Pose = {
  x: number
  y: number
  rotation: number
  rotationY: number
  scale: number
  zIndex: number
  autoAlpha: number
  '--dim': number
}
type Dim = { w: number; h: number }
type Geo = { vw: number; vh: number; top: number; bottom: number; dims: Dim[] }

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Small seeded PRNG (mulberry32), so an arrangement can be re-created. */
function rng(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled<T>(list: T[], r: () => number) {
  const out = [...list]
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(r() * (k + 1))
    ;[out[k], out[j]] = [out[j], out[k]]
  }
  return out
}

/** A pose from a centre point (cards are positioned by their top-left corner). */
const pose = (d: Dim, cx: number, cy: number, p: Partial<Pose> = {}): Pose => ({
  x: cx - d.w / 2,
  y: cy - d.h / 2,
  rotation: 0,
  rotationY: 0,
  scale: 1,
  zIndex: 10,
  autoAlpha: 1,
  '--dim': 0,
  ...p,
})

/* ---------- Arrangements ---------- */

function layoutScatter(g: Geo, seed: number): Pose[] {
  const r = rng(seed)
  const pad = g.vw < 640 ? 8 : 28
  const l = pad
  const rt = g.vw - pad
  const t = g.top
  const b = g.bottom
  const aw = rt - l
  const ah = b - t
  const total = g.dims.reduce((s, d, i) => s + d.w * d.h * SIZES[i % SIZES.length] ** 2, 0)
  const fit = Math.min(1, Math.sqrt((aw * ah * 0.8) / total))

  const items = g.dims.map((d, i) => {
    const s = SIZES[i % SIZES.length] * fit
    const w = d.w * s
    const h = d.h * s
    return { s, w, h, x: l + w / 2 + r() * Math.max(0, aw - w), y: t + h / 2 + r() * Math.max(0, ah - h) }
  })
  const keep = (it: (typeof items)[number]) => {
    it.x = it.w > aw ? l + aw / 2 : clamp(it.x, l + it.w / 2, rt - it.w / 2)
    it.y = it.h > ah ? t + ah / 2 : clamp(it.y, t + it.h / 2, b - it.h / 2)
  }
  // Push overlapping cards apart until they only just touch (10% overlap allowed).
  for (let k = 0; k < 260; k++) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i]
        const c = items[j]
        const dx = c.x - a.x
        const dy = c.y - a.y
        const ox = ((a.w + c.w) / 2) * 0.9 - Math.abs(dx)
        const oy = ((a.h + c.h) / 2) * 0.9 - Math.abs(dy)
        if (ox <= 0 || oy <= 0) continue
        if (ox / (a.w + c.w) < oy / (a.h + c.h)) {
          const p = (ox / 4) * (dx < 0 ? -1 : 1)
          a.x -= p
          c.x += p
        } else {
          const p = (oy / 4) * (dy < 0 ? -1 : 1)
          a.y -= p
          c.y += p
        }
      }
    }
    items.forEach(keep)
  }
  const stack = shuffled(
    items.map((_, i) => i),
    r,
  )
  return items.map((it, i) =>
    pose(g.dims[i], it.x, it.y, { scale: it.s, rotation: (r() * 2 - 1) * 9, zIndex: 10 + stack.indexOf(i) }),
  )
}

function layoutDeck(g: Geo, order: number[]): Pose[] {
  const ah = g.bottom - g.top
  const boxW = Math.min(g.vw * (g.vw < 640 ? 0.66 : 0.8), 470)
  const boxH = Math.min(ah * (g.vw < 640 ? 0.66 : 0.8), 470)
  const cx = g.vw / 2
  const cy = g.top + ah * 0.54
  const out: Pose[] = []
  order.forEach((idx, k) => {
    const d = g.dims[idx]
    const depth = Math.min(k, 6)
    const r = rng(idx * 131 + 17)
    const s = Math.min(boxW / d.w, boxH / d.h) * (1 - depth * 0.045)
    out[idx] = pose(d, cx + (k ? (r() - 0.5) * 30 : 0), cy - depth * 14, {
      scale: s,
      rotation: k ? (r() * 2 - 1) * 6 : 0,
      zIndex: 300 - k,
      autoAlpha: k < 7 ? 1 : 0,
      '--dim': depth * 0.05,
    })
  })
  return out
}

function layoutFan(g: Geo, order: number[]): Pose[] {
  const n = order.length
  const ah = g.bottom - g.top
  const small = g.vw < 640
  const H = Math.min(ah * (small ? 0.42 : 0.62), 380)
  const W = small ? Math.min(H * 0.8, g.vw * 0.42) : H * 0.95
  const R = small ? g.vw * 1.5 : Math.max(g.vh * 1.1, 720)
  const half = Math.min(Math.asin(Math.min(1, (g.vw * (small ? 0.3 : 0.34)) / R)), 0.75)
  const px = g.vw / 2
  const py = g.top + ah * 0.46 + R
  const out: Pose[] = []
  order.forEach((idx, k) => {
    const t = n === 1 ? 0 : (k / (n - 1)) * 2 - 1
    const a = t * half
    const d = g.dims[idx]
    out[idx] = pose(d, px + R * Math.sin(a), py - R * Math.cos(a), {
      scale: Math.min(W / d.w, H / d.h),
      rotation: (a * 180) / Math.PI,
      zIndex: 10 + k,
    })
  })
  return out
}

const ringRadius = (g: Geo) => Math.min(g.vw * 0.38, 560)

function layoutRing(g: Geo, order: number[], angle: number) {
  const n = order.length
  const ah = g.bottom - g.top
  const step = TAU / n
  const R = ringRadius(g)
  const ry = Math.min(ah * 0.1, 56)
  const H = Math.min(ah * (g.vw < 640 ? 0.42 : 0.6), 360)
  const W = g.vw < 640 ? g.vw * 0.56 : H * 1.2
  const cy = g.top + ah * 0.46
  let front = order[0]
  let best = -2
  const poses: Pose[] = []
  order.forEach((idx, k) => {
    const a = k * step + angle
    const s = Math.sin(a)
    const c = Math.cos(a)
    const depth = (c + 1) / 2
    const d = g.dims[idx]
    if (c > best) {
      best = c
      front = idx
    }
    poses[idx] = pose(d, g.vw / 2 + s * R, cy + c * ry, {
      scale: Math.min(W / d.w, H / d.h) * (0.46 + 0.54 * depth),
      rotationY: s * 42,
      zIndex: 10 + Math.round(depth * 100),
      '--dim': (1 - depth) * 0.55,
    })
  })
  return { poses, front }
}

function layoutGrid(g: Geo, order: number[]) {
  const cols = g.vw >= 1280 ? 4 : g.vw >= 860 ? 3 : 2
  const pad = g.vw < 640 ? 14 : 32
  const gap = g.vw < 640 ? 12 : 22
  const colW = (g.vw - pad * 2 - gap * (cols - 1)) / cols
  const heights: number[] = Array(cols).fill(g.top + 8)
  const poses: Pose[] = []
  order.forEach((idx) => {
    const d = g.dims[idx]
    const s = colW / d.w
    const h = d.h * s
    let c = 0
    for (let k = 1; k < cols; k++) if (heights[k] < heights[c] - 1) c = k
    poses[idx] = pose(d, pad + c * (colW + gap) + colW / 2, heights[c] + h / 2, { scale: s })
    heights[c] += h + gap
  })
  return { poses, height: Math.max(...heights) + 120 }
}

/* ---------- Component ---------- */

export default function CardTable() {
  const n = projects.length
  const stageRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDialogElement>(null)
  const dockRefs = useRef<(HTMLButtonElement | null)[]>([])
  const cardEls = useRef<(HTMLAnchorElement | null)[]>([])
  const tiltEls = useRef<(HTMLSpanElement | null)[]>([])
  const videoEls = useRef<(HTMLVideoElement | null)[]>([])
  const drags = useRef<Draggable[]>([])
  const geo = useRef<Geo | null>(null)
  const poses = useRef<Pose[]>([])
  const order = useRef<number[]>(projects.map((_, i) => i))
  const seed = useRef(1)
  const ring = useRef({ angle: 0, lastAngle: NaN, lastX: 0, startX: 0, vel: 0, tween: null as gsap.core.Tween | null })
  const suppress = useRef(false)
  const hovered = useRef<number | null>(null)
  const zTop = useRef(100)
  const settle = useRef<gsap.core.Tween | null>(null)
  const fine = useRef(false)
  const modeRef = useRef<Mode>('scatter')
  const activeRef = useRef<number | null>(null)

  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<Mode>('scatter')
  const [active, setActiveState] = useState<number | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [highlight, setHighlight] = useState({ x: 0, w: 0 })
  const { still, paused, reduced } = useMotion()

  const setActive = useCallback((i: number | null) => {
    if (activeRef.current === i) return
    activeRef.current = i
    setActiveState(i)
  }, [])

  const measure = (): Geo => {
    const stage = stageRef.current!
    const intro = introRef.current!
    const vw = stage.clientWidth
    const vh = window.innerHeight
    const m = modeRef.current
    const small = vw < 640
    const captioned = m === 'deck' || m === 'fan' || m === 'ring'
    return {
      vw,
      vh,
      top: intro.offsetTop + intro.offsetHeight + (small ? 14 : 22),
      bottom: vh - (small ? 88 : 100) - (captioned ? (small ? 78 : 96) : 0),
      dims: cardEls.current.map((el) => ({ w: el!.offsetWidth, h: el!.offsetHeight })),
    }
  }

  const ringFrame = () => {
    const g = geo.current
    if (!g) return
    const { poses: ps, front } = layoutRing(g, order.current, ring.current.angle)
    poses.current = ps
    ps.forEach((p, i) => gsap.set(cardEls.current[i], p))
    setActive(front)
  }

  const ringTick = useCallback(() => {
    const r = ring.current
    if (r.angle === r.lastAngle) return
    r.lastAngle = r.angle
    ringFrame()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const teardown = () => {
    settle.current?.kill()
    gsap.ticker.remove(ringTick)
    ring.current.tween?.kill()
    drags.current.forEach((d) => d.disable())
    hovered.current = null
    tiltEls.current.forEach((t) => t && gsap.to(t, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' }))
    cardEls.current.forEach((el) => el?.classList.remove('is-lifted', 'is-held'))
  }

  const enable = (m: Mode) => {
    const reducedNow = getMotion().reduced
    if (m === 'scatter') {
      drags.current.forEach((d) => {
        d.vars.inertia = !reducedNow
        d.enable()
      })
    }
    if (m === 'deck') {
      const d = drags.current[order.current[0]]
      d.vars.inertia = false
      d.enable()
    }
    if (m === 'ring') {
      ring.current.lastAngle = NaN
      gsap.ticker.add(ringTick)
    }
    // Touch screens can't hover, so the fan starts with its middle card pulled out.
    if (m === 'fan' && !fine.current) spread(order.current[Math.floor(n / 2)])
    cardEls.current.forEach((el) => {
      if (el) el.style.touchAction = m === 'scatter' || m === 'deck' ? 'none' : m === 'ring' ? 'pan-y' : 'manipulation'
    })
  }

  const apply = (m: Mode, opts: { entrance?: boolean; fast?: boolean } = {}) => {
    const stage = stageRef.current
    if (!stage) return
    modeRef.current = m
    teardown()
    const reducedNow = getMotion().reduced
    if (m !== 'grid') {
      stage.style.height = ''
      if (window.scrollY > 2) window.scrollTo({ top: 0, behavior: reducedNow ? 'instant' : 'smooth' })
    }
    const g = measure()
    geo.current = g

    let ps: Pose[]
    if (m === 'scatter') ps = layoutScatter(g, seed.current)
    else if (m === 'deck') ps = layoutDeck(g, order.current)
    else if (m === 'fan') ps = layoutFan(g, order.current)
    else if (m === 'ring') {
      const r = layoutRing(g, order.current, ring.current.angle)
      ps = r.poses
      setActive(r.front)
    } else {
      const r = layoutGrid(g, order.current)
      ps = r.poses
      stage.style.height = `${r.height}px`
    }
    poses.current = ps
    if (m === 'deck') setActive(order.current[0])
    if (m === 'fan') setActive(order.current[Math.floor(n / 2)])
    if (m === 'scatter' || m === 'grid') setActive(null)

    const dur = reducedNow ? 0 : opts.entrance ? 1.5 : opts.fast ? 0.7 : 1.15
    const sorted = ps.map((_, i) => i).sort((a, b) => ps[a].zIndex - ps[b].zIndex)
    let last = 0
    cardEls.current.forEach((el, i) => {
      const { zIndex, ...rest } = ps[i]
      const rank = sorted.indexOf(i)
      const delay = reducedNow ? 0 : opts.entrance ? 0.2 + rank * 0.075 : (rank / n) * (opts.fast ? 0.12 : 0.24)
      last = Math.max(last, delay)
      gsap.set(el, { zIndex })
      gsap.to(el, { ...rest, duration: dur, delay, ease: opts.entrance ? 'expo.out' : 'expo.inOut', overwrite: true })
    })
    settle.current = gsap.delayedCall(reducedNow ? 0 : last + dur * 0.8, () => enable(m))
  }

  const bringToFront = (i: number) => {
    zTop.current += 1
    gsap.set(cardEls.current[i], { zIndex: zTop.current })
    if (poses.current[i]) poses.current[i].zIndex = zTop.current
  }

  const settleTilt = (i: number) => {
    const el = cardEls.current[i]
    const keep = hovered.current === i
    if (!keep) el?.classList.remove('is-lifted')
    gsap.to(tiltEls.current[i], { rotation: 0, scale: keep ? 1.04 : 1, duration: 1.1, ease: 'elastic.out(1, 0.42)', overwrite: 'auto' })
  }

  /* Deck */
  const restack = (next: number[]) => {
    order.current = next
    apply('deck', { fast: true })
  }

  const flingTop = (dir: 1 | -1, dy = 0) => {
    const top = order.current[0]
    const el = cardEls.current[top]
    const g = geo.current
    if (!el || !g) return
    drags.current[top]?.disable()
    const p = poses.current[top]
    order.current = [...order.current.slice(1), top]
    setActive(order.current[0])
    if (getMotion().reduced) {
      apply('deck')
      return
    }
    gsap.to(el, {
      x: p.x + dir * g.vw * 0.62,
      y: p.y + dy * 0.4 - 40,
      rotation: dir * 26,
      duration: 0.5,
      ease: 'power3.out',
      overwrite: true,
      onComplete: () => apply('deck', { fast: true }),
    })
  }

  /* Ring */
  const snapRing = (target: number, duration = 1.1) => {
    const step = TAU / n
    const r = ring.current
    r.tween?.kill()
    r.tween = gsap.to(r, { angle: Math.round(target / step) * step, duration: getMotion().reduced ? 0 : duration, ease: 'expo.out' })
  }

  const rotateTo = (i: number, extraTurns = 0) => {
    const k = order.current.indexOf(i)
    const base = -k * (TAU / n)
    const turns = Math.round((ring.current.angle - base) / TAU)
    snapRing(base + (turns + extraTurns) * TAU, extraTurns ? 1.9 : 1.05)
  }

  /* Fan */
  const spread = (i: number | null) => {
    const ord = order.current
    const k0 = i == null ? -1 : ord.indexOf(i)
    ord.forEach((idx, k) => {
      const t = tiltEls.current[idx]
      const el = cardEls.current[idx]
      if (!t || !el) return
      const dist = k - k0
      const lifted = k0 >= 0 && dist === 0
      el.classList.toggle('is-lifted', lifted)
      gsap.set(el, { zIndex: lifted ? 200 : (poses.current[idx]?.zIndex ?? 10) })
      const push = k0 < 0 || dist === 0 ? 0 : Math.sign(dist) * Math.max(0, 74 - (Math.abs(dist) - 1) * 24)
      gsap.to(t, { x: push, y: lifted ? -64 : 0, scale: lifted ? 1.1 : 1, duration: 0.7, ease: 'expo.out', overwrite: 'auto' })
    })
    setActive(i ?? ord[Math.floor(n / 2)])
  }

  /* Shuffle: a new arrangement within the current mode. */
  const shuffle = () => {
    const r = rng(Math.floor(Math.random() * 1e9))
    const m = modeRef.current
    const ord = shuffled(order.current, r)
    if (m === 'ring') {
      rotateTo(ord[0], 1)
      return
    }
    order.current = ord
    seed.current = Math.floor(r() * 1e9)
    apply(m)
  }

  const switchMode = (m: Mode) => {
    if (m === modeRef.current) return
    setMode(m)
    apply(m)
  }

  /* ---------- Setup ---------- */

  useLayoutEffect(() => setReady(true), [])

  useLayoutEffect(() => {
    if (!ready) return
    const stage = stageRef.current!
    fine.current = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const m0: Mode = getMotion().reduced ? 'grid' : 'scatter'
    modeRef.current = m0
    setMode(m0)
    seed.current = Math.floor(Math.random() * 1e9)

    drags.current = cardEls.current.map((el, i) => {
      const tilt = tiltEls.current[i]!
      let prevX = 0
      const lean = (x: number) => {
        const dx = x - prevX
        prevX = x
        gsap.to(tilt, { rotation: clamp(dx * 0.9, -14, 14), duration: 0.3, ease: 'power3.out', overwrite: 'auto' })
      }
      return Draggable.create(el!, {
        type: 'x,y',
        inertia: true,
        bounds: stage,
        edgeResistance: 0.8,
        minimumMovement: 5,
        zIndexBoost: false,
        allowContextMenu: true,
        onPress() {
          prevX = this.x
          el!.classList.add('is-held', 'is-lifted')
          if (modeRef.current === 'scatter') {
            bringToFront(i)
            gsap.to(tilt, { scale: 1.06, duration: 0.4, ease: 'expo.out', overwrite: 'auto' })
            if (!fine.current) setActive(i)
          }
        },
        onDragStart() {
          suppress.current = true
          if (modeRef.current === 'scatter') setActive(i)
        },
        onDrag() {
          if (modeRef.current === 'deck') {
            const home = poses.current[i]
            gsap.set(el!, { rotation: (this.x - home.x) * 0.06 })
          } else lean(this.x)
        },
        onThrowUpdate() {
          lean(this.x)
        },
        onRelease() {
          el!.classList.remove('is-held')
          if (modeRef.current === 'deck') {
            const home = poses.current[i]
            const dx = this.x - home.x
            const g = geo.current!
            if (Math.abs(dx) > Math.min(g.vw * 0.16, 140) || Math.abs(this.deltaX) > 16) flingTop(dx > 0 ? 1 : -1, this.y - home.y)
            else {
              el!.classList.remove('is-lifted')
              gsap.to(el!, { x: home.x, y: home.y, rotation: home.rotation, duration: 0.9, ease: 'elastic.out(1, 0.55)', overwrite: true })
            }
            return
          }
          if (!this.isThrowing) settleTilt(i)
        },
        onThrowComplete() {
          settleTilt(i)
        },
      })[0]
    })
    drags.current.forEach((d) => d.disable())

    // Deal the cards in from below the table.
    const vw = stage.clientWidth
    const vh = window.innerHeight
    cardEls.current.forEach((el) =>
      gsap.set(el, {
        x: vw / 2 - el!.offsetWidth / 2 + (Math.random() - 0.5) * 160,
        y: vh + 60,
        rotation: (Math.random() - 0.5) * 60,
        scale: 0.9,
        transformPerspective: 1100,
      }),
    )
    apply(m0, { entrance: true })

    let lastW = window.innerWidth
    let lastH = window.innerHeight
    let timer = 0
    const onResize = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        // Mobile toolbars resize the viewport while scrolling; ignore small height changes.
        if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 140) return
        lastW = window.innerWidth
        lastH = window.innerHeight
        apply(modeRef.current, { fast: true })
      }, 160)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
      teardown()
      drags.current.forEach((d) => d.kill())
      drags.current = []
      gsap.killTweensOf(cardEls.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // Sliding highlight behind the active arrangement.
  useLayoutEffect(() => {
    const place = () => {
      const b = dockRefs.current[MODES.findIndex((m) => m.id === mode)]
      if (b) setHighlight({ x: b.offsetLeft, w: b.offsetWidth })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [mode, ready])

  // One recording plays at a time: the card in focus.
  useEffect(() => {
    videoEls.current.forEach((v, i) => {
      if (!v) return
      if (!still && openIndex == null && i === active) v.play().catch(() => {})
      else if (!v.paused) v.pause()
    })
  }, [active, still, openIndex])

  // The open card has lifted off the table into the overlay.
  useEffect(() => {
    tiltEls.current.forEach((t, i) => t && gsap.set(t, { autoAlpha: i === openIndex ? 0 : 1 }))
  }, [openIndex])

  // Grid: cards lean with scroll speed.
  useEffect(() => {
    if (mode !== 'grid' || reduced) return
    const stage = stageRef.current!
    let last = window.scrollY
    let cur = 0
    const tick = () => {
      const y = window.scrollY
      const target = clamp((y - last) * 0.12, -5, 5)
      last = y
      cur += (target - cur) * 0.12
      if (Math.abs(cur) < 0.01) cur = 0
      stage.style.setProperty('--skew', cur.toFixed(3))
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      stage.style.removeProperty('--skew')
    }
  }, [mode, reduced])

  // Grid on touch screens: the card crossing the middle of the screen plays.
  useEffect(() => {
    if (mode !== 'grid' || fine.current) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.isIntersecting && setActive(Number((en.target as HTMLElement).dataset.index))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    cardEls.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [mode, setActive])

  const getOrigin = useCallback((i: number): Origin | null => {
    const el = cardEls.current[i]
    const tilt = tiltEls.current[i]
    const media = el?.querySelector<HTMLElement>('.card-media')
    if (!el || !tilt || !media) return null
    const r = media.getBoundingClientRect()
    if (r.bottom < 0 || r.top > window.innerHeight) return null
    const s = (gsap.getProperty(el, 'scale') as number) * (gsap.getProperty(tilt, 'scale') as number)
    return {
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      w: media.offsetWidth * s,
      h: media.offsetHeight * s,
      rotation: (gsap.getProperty(el, 'rotation') as number) + (gsap.getProperty(tilt, 'rotation') as number),
    }
  }, [])

  /* ---------- Card events ---------- */

  const onCardClick = (e: MouseEvent<HTMLAnchorElement>, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return // new tab: the real page
    e.preventDefault()
    if (suppress.current) {
      suppress.current = false
      return
    }
    const m = modeRef.current
    if (m === 'deck' && i !== order.current[0]) return restack([i, ...order.current.filter((x) => x !== i)])
    if (m === 'ring' && i !== activeRef.current) return rotateTo(i)
    if (m === 'fan' && !fine.current && activeRef.current !== i) return spread(i)
    setOpenIndex(i)
  }

  const onCardFocus = (e: FocusEvent<HTMLAnchorElement>, i: number) => {
    if (!e.currentTarget.matches(':focus-visible')) return
    const m = modeRef.current
    if (m === 'scatter') bringToFront(i)
    if (m === 'deck' && i !== order.current[0]) restack([i, ...order.current.filter((x) => x !== i)])
    if (m === 'ring') rotateTo(i)
    if (m === 'fan') spread(i)
  }

  const onEnter = (i: number) => {
    if (!fine.current) return
    hovered.current = i
    const m = modeRef.current
    if (m === 'fan') return spread(i)
    if (m === 'scatter' || m === 'grid' || (m === 'deck' && i === order.current[0])) {
      cardEls.current[i]?.classList.add('is-lifted')
      gsap.to(tiltEls.current[i], { scale: m === 'grid' ? 1.02 : 1.04, y: m === 'grid' ? -6 : 0, duration: 0.6, ease: 'expo.out', overwrite: 'auto' })
      if (m !== 'deck') setActive(i)
    }
  }

  const onLeave = (i: number) => {
    if (!fine.current) return
    if (hovered.current === i) hovered.current = null
    const el = cardEls.current[i]
    if (!el || el.classList.contains('is-held')) return
    const m = modeRef.current
    if (m === 'fan') return spread(null)
    el.classList.remove('is-lifted')
    gsap.to(tiltEls.current[i], { scale: 1, y: 0, duration: 0.6, ease: 'expo.out', overwrite: 'auto' })
    if ((m === 'scatter' || m === 'grid') && activeRef.current === i) setActive(null)
  }

  const onStagePointerDown = (e: React.PointerEvent) => {
    suppress.current = false
    if (modeRef.current !== 'ring' || e.button !== 0) return
    const stage = stageRef.current!
    const g = geo.current!
    const r = ring.current
    const per = 1 / (ringRadius(g) * 1.1)
    r.tween?.kill()
    r.startX = r.lastX = e.clientX
    r.vel = 0
    stage.classList.add('is-spinning')
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - r.lastX
      r.lastX = ev.clientX
      r.angle += dx * per
      r.vel = dx * per
      if (Math.abs(ev.clientX - r.startX) > 6) suppress.current = true
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      stage.classList.remove('is-spinning')
      snapRing(r.angle + r.vel * 16)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const onStageWheel = (e: React.WheelEvent) => {
    if (modeRef.current !== 'ring') return
    const r = ring.current
    const g = geo.current!
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    r.tween?.kill()
    r.angle -= delta / (ringRadius(g) * 2.2)
    snapRing(r.angle, 0.9)
  }

  const onStageKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const dir = e.key === 'ArrowRight' ? 1 : -1
    const m = modeRef.current
    const ord = order.current
    if (m === 'deck') {
      e.preventDefault()
      if (dir > 0) flingTop(1)
      else restack([ord[ord.length - 1], ...ord.slice(0, -1)])
      requestAnimationFrame(() => cardEls.current[order.current[0]]?.focus({ preventScroll: true }))
    }
    if (m === 'ring' || m === 'fan') {
      e.preventDefault()
      const k = ord.indexOf(activeRef.current ?? ord[0])
      const next = ord[(k + dir + n) % n]
      cardEls.current[next]?.focus({ preventScroll: true })
      if (m === 'ring') rotateTo(next)
      else spread(next)
    }
  }

  const current = MODES.find((m) => m.id === mode)!
  const captioned = (mode === 'deck' || mode === 'fan' || mode === 'ring') && active != null

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 md:p-5">
        <Link href="/" className="pill pointer-events-auto font-semibold">
          {profile.name}
        </Link>
        <nav aria-label="Site" className="pointer-events-auto flex gap-2">
          {!reduced && (
            <button
              type="button"
              className="pill js-only w-10 px-0"
              aria-pressed={paused}
              aria-label="Pause motion"
              title={paused ? 'Play motion' : 'Pause motion'}
              onClick={() => setMotionPaused(!paused)}
            >
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="currentColor">
                {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 2h3v12H4zM9 2h3v12H9z" />}
              </svg>
            </button>
          )}
          <button type="button" className="pill js-only" onClick={() => infoRef.current?.showModal()}>
            Info
          </button>
          <a className="pill pill-dark" href={`mailto:${profile.email}`}>
            Email me
          </a>
        </nav>
      </header>

      <main id="main">
        <div
          ref={stageRef}
          data-mode={mode}
          className={`stage ${ready ? '' : 'is-static'}`}
          onPointerDownCapture={() => (suppress.current = false)}
          onPointerDown={onStagePointerDown}
          onWheel={onStageWheel}
          onKeyDown={onStageKey}
        >
          <div ref={introRef} className="pointer-events-none absolute top-[68px] left-4 z-0 max-w-[44rem] pr-4 md:top-[88px] md:left-8">
            <h1 className="display text-[clamp(2.4rem,4.8vw,4.6rem)]">Websites I’ve worked on.</h1>
            <p aria-live="polite" className="mt-2 text-[clamp(1rem,1.25vw,1.2rem)] text-muted md:mt-3">
              <span className="sr-only-live">{current.label} view. </span>
              {current.hint}
            </p>
          </div>

          {projects.map((p, i) => (
            <a
              key={p.id}
              ref={(el) => {
                cardEls.current[i] = el
              }}
              href={`/projects/${p.id}`}
              draggable={false}
              data-index={i}
              data-shape={SHAPES[i % SHAPES.length]}
              className="card"
              aria-label={`${p.title}, ${p.category}`}
              onClick={(e) => onCardClick(e, i)}
              onFocus={(e) => onCardFocus(e, i)}
              onPointerEnter={() => onEnter(i)}
              onPointerLeave={() => onLeave(i)}
            >
              <span
                ref={(el) => {
                  tiltEls.current[i] = el
                }}
                className="card-tilt"
              >
                <span className="card-skew">
                  <span className="card-face">
                    <span className="card-media">
                      {p.media.video ? (
                        <video
                          ref={(el) => {
                            videoEls.current[i] = el
                          }}
                          src={p.media.video}
                          poster={p.media.poster ? `/_next/image?url=${encodeURIComponent(p.media.poster)}&w=640&q=70` : undefined}
                          muted
                          loop
                          playsInline
                          preload="none"
                          aria-hidden="true"
                          tabIndex={-1}
                        />
                      ) : null}
                    </span>
                    <span className="card-label">
                      <span className="card-title">{p.title}</span>
                      <span className="card-cat">{p.category}</span>
                    </span>
                  </span>
                </span>
              </span>
            </a>
          ))}

          {captioned && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[88px] z-[1000] px-4 text-center md:bottom-[104px]">
              <p key={`t${active}`} className="caption-in display text-[clamp(1.9rem,3.6vw,3.25rem)]">
                {projects[active].title}
              </p>
              <p key={`c${active}`} className="caption-in mt-1.5 text-muted">
                {projects[active].category}
              </p>
            </div>
          )}
        </div>
      </main>

      <div className="js-only pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-center justify-center gap-2 p-3 md:p-6">
        <div role="group" aria-label="Arrange the cards" className="pointer-events-auto relative flex rounded-full bg-white p-1 shadow-[0_1px_1px_rgb(0_0_0/0.06),0_10px_24px_-10px_rgb(0_0_0/0.35)]">
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-0 rounded-full bg-black transition-[translate,width] duration-500 ease-out-expo"
            style={{ translate: `${highlight.x}px 0`, width: highlight.w }}
          />
          {MODES.map((m, k) => (
            <button
              key={m.id}
              ref={(el) => {
                dockRefs.current[k] = el
              }}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => switchMode(m.id)}
              className={`relative h-9 rounded-full px-2.5 text-[0.875rem] font-medium transition-colors duration-300 sm:px-4 sm:text-[0.9375rem] ${
                mode === m.id ? 'text-white' : 'text-black hover:bg-black/5'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={shuffle} aria-label="Shuffle the cards" title="Shuffle" className="pill pill-dark pointer-events-auto size-11 px-0">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2.5 5.5h3c3.5 0 5.5 9 9 9h3M15 12l2.5 2.5L15 17M2.5 14.5h3c1.4 0 2.5-1.4 3.4-3.2M11.1 8.7c.9-1.8 2-3.2 3.4-3.2h3M15 3l2.5 2.5L15 8" />
          </svg>
        </button>
      </div>

      <ProjectDialog projects={projects} index={openIndex} getOrigin={getOrigin} onNavigate={setOpenIndex} onClosed={() => setOpenIndex(null)} />
      <InfoDialog ref={infoRef} />
    </>
  )
}
