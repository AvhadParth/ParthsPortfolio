'use client'

import { useEffect, useRef } from 'react'

/**
 * A grid of short needles, like iron filings, that turn to point at the
 * cursor. Needles near it stretch and light up. Canvas 2D, redrawn only
 * when the pointer moves.
 */
export default function MagneticField() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    let w = 0
    let h = 0
    let frame = 0
    let mx = 0
    let my = 0
    const GAP = 26

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2)
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      mx = w * 0.62
      my = h * 0.42
      draw()
    }

    const draw = () => {
      frame = 0
      ctx.clearRect(0, 0, w, h)
      ctx.lineCap = 'round'
      const reach = Math.max(w, h) * 0.32
      for (let y = GAP / 2; y < h; y += GAP) {
        for (let x = GAP / 2; x < w; x += GAP) {
          const dx = mx - x
          const dy = my - y
          const d = Math.hypot(dx, dy)
          const k = Math.max(0, 1 - d / reach)
          const a = Math.atan2(dy, dx)
          const len = 4 + k * 13
          const cx = Math.cos(a) * len
          const cy = Math.sin(a) * len
          ctx.strokeStyle = k > 0.45 ? `rgba(212,255,42,${0.5 + k * 0.5})` : `rgba(236,233,225,${0.18 + k * 0.6})`
          ctx.lineWidth = 1 + k * 1.4
          ctx.beginPath()
          ctx.moveTo(x - cx / 2, y - cy / 2)
          ctx.lineTo(x + cx / 2, y + cy / 2)
          ctx.stroke()
        }
      }
    }

    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      mx = e.clientX - r.left
      my = e.clientY - r.top
      if (!frame) frame = requestAnimationFrame(draw)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(c)
    c.addEventListener('pointermove', move)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(frame)
      c.removeEventListener('pointermove', move)
    }
  }, [])

  return <canvas ref={canvas} className="block size-full touch-none" aria-hidden />
}
