'use client'

import { useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import MagneticButton from '@/components/ui/MagneticButton'

/** Four small interactions, each answering a different kind of input. */
export default function Mechanics() {
  return (
    <div className="grid grid-cols-1 gap-px bg-white/10 sm:aspect-[16/10] sm:grid-cols-2 sm:grid-rows-2">
      <Cell title="Magnetic" note="Leans toward the pointer before you touch it.">
        <MagneticButton className="inline-block rounded-full border border-paper/40 px-7 py-4 text-[15px] hover:border-lime hover:text-lime">
          Come closer
        </MagneticButton>
      </Cell>
      <Cell title="Elastic switch" note="The knob stretches as it travels.">
        <Switch />
      </Cell>
      <Cell title="Hold to confirm" note="Fills while you hold. Let go early and it drains.">
        <Hold />
      </Cell>
      <Cell title="Counter" note="Digits roll instead of snapping.">
        <Counter />
      </Cell>
    </div>
  )
}

function Cell({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-48 flex-col justify-between bg-black p-5 sm:min-h-0">
      <div>
        <p className="text-[14px] text-paper">{title}</p>
        <p className="text-[13px] text-ash">{note}</p>
      </div>
      <div className="grid flex-1 place-items-center py-4">{children}</div>
    </div>
  )
}

function Switch() {
  const [on, setOn] = useState(false)
  const knob = useRef<HTMLSpanElement>(null)
  const toggle = () => {
    const next = !on
    setOn(next)
    gsap
      .timeline()
      .to(knob.current, { width: 46, duration: 0.18, ease: 'power2.in' })
      .to(knob.current, { x: next ? 36 : 0, width: 28, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Example switch"
      onClick={toggle}
      className={`relative h-9 w-[72px] rounded-full p-1 transition-colors duration-300 ${on ? 'bg-lime' : 'bg-white/15'}`}
    >
      <span ref={knob} className={`block h-7 w-7 rounded-full transition-colors ${on ? 'bg-black' : 'bg-paper'}`} />
    </button>
  )
}

function Hold() {
  const fill = useRef<HTMLSpanElement>(null)
  const [done, setDone] = useState(false)
  const tween = useRef<gsap.core.Tween | null>(null)
  const start = () => {
    if (done) return
    tween.current?.kill()
    tween.current = gsap.to(fill.current, {
      scaleX: 1,
      duration: 1.2,
      ease: 'none',
      onComplete: () => {
        setDone(true)
        window.setTimeout(() => {
          setDone(false)
          gsap.set(fill.current, { scaleX: 0 })
        }, 1800)
      },
    })
  }
  const stop = () => {
    if (done) return
    tween.current?.kill()
    tween.current = gsap.to(fill.current, { scaleX: 0, duration: 0.4, ease: 'power2.out' })
  }
  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && start()}
      onKeyUp={stop}
      className="relative overflow-hidden rounded-full border border-paper/40 px-7 py-4 text-[15px] select-none"
    >
      <span ref={fill} className="absolute inset-0 origin-left scale-x-0 bg-lime" />
      <span className={`relative ${done ? 'text-black' : ''}`} aria-live="polite">
        {done ? 'Confirmed' : 'Hold to confirm'}
      </span>
    </button>
  )
}

function Counter() {
  const [n, setN] = useState(7)
  const digits = String(n).padStart(2, '0').split('')
  return (
    <div className="flex items-center gap-4">
      <button type="button" aria-label="Decrease" onClick={() => setN((v) => Math.max(0, v - 1))} className="grid size-10 place-items-center rounded-full border border-paper/40 text-xl hover:border-lime hover:text-lime">
        −
      </button>
      <span className="flex font-display text-5xl tabular" aria-live="polite" aria-label={String(n)}>
        {digits.map((d, i) => (
          <span key={i} aria-hidden className="relative block h-[1em] w-[0.62em] overflow-hidden leading-none">
            <span
              className="absolute inset-x-0 top-0 flex flex-col transition-transform duration-700 ease-(--ease-expo)"
              style={{ transform: `translateY(-${Number(d) * 10}%)` }}
            >
              {Array.from({ length: 10 }, (_, k) => (
                <span key={k} className="block h-[1em] text-center">
                  {k}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
      <button type="button" aria-label="Increase" onClick={() => setN((v) => Math.min(99, v + 1))} className="grid size-10 place-items-center rounded-full border border-paper/40 text-xl hover:border-lime hover:text-lime">
        +
      </button>
    </div>
  )
}
