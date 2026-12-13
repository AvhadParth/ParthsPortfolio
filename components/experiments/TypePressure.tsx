'use client'

import { useEffect, useRef } from 'react'

const WORDS = ['Look', 'twice']

/**
 * Each letter reacts to the pointer's distance: weight, width and height swell
 * as you get close. Space Grotesk's variable weight axis does the work, so
 * nothing is redrawn — only `font-variation-settings` and a transform change.
 */
export default function TypePressure() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const letters = [...el.querySelectorAll<HTMLElement>('[data-l]')]
    let frame = 0
    let px = -9999
    let py = -9999

    const draw = () => {
      frame = 0
      const radius = Math.max(140, el.clientWidth * 0.28)
      for (const l of letters) {
        const r = l.getBoundingClientRect()
        const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py)
        const k = Math.max(0, 1 - d / radius) ** 2
        l.style.fontVariationSettings = `'wght' ${Math.round(300 + 400 * k)}`
        l.style.transform = `scaleY(${1 + k * 0.38})`
        l.style.color = k > 0.55 ? 'var(--color-lime)' : ''
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
      schedule()
    }
    const leave = () => {
      px = py = -9999
      schedule()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    draw()
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={root} className="flex h-full touch-none flex-col items-center justify-center select-none">
      <p aria-label="Look twice" className="font-display text-[clamp(64px,13vw,200px)] leading-[0.9] tracking-tight uppercase">
        {WORDS.map((w) => (
          <span key={w} aria-hidden className="flex justify-center">
            {[...w].map((c, i) => (
              <span
                key={i}
                data-l
                className="inline-block origin-bottom transition-colors duration-300"
                style={{ fontVariationSettings: "'wght' 300" }}
              >
                {c}
              </span>
            ))}
          </span>
        ))}
      </p>
    </div>
  )
}
