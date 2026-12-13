'use client'

import { useLayoutEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import { profile } from '@/data/profile'

export default function About() {
  const root = useRef<HTMLElement>(null)

  // The statement lights up word by word as you read down the page.
  useLayoutEffect(() => {
    const el = root.current
    if (!el || getMotion().reduced) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-word]',
        { opacity: 0.16 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.05,
          scrollTrigger: { trigger: '[data-statement]', start: 'top 80%', end: 'bottom 45%', scrub: true },
        },
      )
      gsap.from('[data-cap]', {
        xPercent: -6,
        autoAlpha: 0,
        stagger: 0.08,
        duration: 1.2,
        scrollTrigger: { trigger: '[data-caps]', start: 'top 80%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={root} id="about" data-theme="light" aria-labelledby="about-title" className="bg-paper px-5 py-28 text-black md:px-8 md:py-40">
      <h2 id="about-title" className="sr-only">
        About Parth
      </h2>

      <div className="grid gap-12 md:grid-cols-12 md:gap-8">
        <figure className="md:col-span-4 lg:col-span-3">
          <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[10px] bg-charcoal">
            <span aria-hidden className="display outline-text text-[9rem] text-lime">
              PA
            </span>
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
            <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
          </div>
          <figcaption className="mt-3 text-[13px] text-stone">Portrait placeholder: photo coming soon.</figcaption>
        </figure>

        <div className="md:col-span-8 md:col-start-5 lg:col-span-8 lg:col-start-5">
          <p data-statement className="font-display text-[clamp(28px,3.6vw,58px)] leading-[1.08] font-medium tracking-[-0.02em]">
            {profile.intro.split(' ').map((w, i) => (
              <span key={i} data-word>
                {w}{' '}
              </span>
            ))}
          </p>

          <ul data-caps className="mt-16 border-t border-black/15" aria-label="What I do">
            {profile.capabilities.map((c) => (
              <li
                key={c}
                data-cap
                className="group relative overflow-hidden border-b border-black/15 py-3 md:py-4"
              >
                <span className="absolute inset-0 origin-bottom scale-y-0 bg-lime transition-transform duration-500 ease-(--ease-expo) group-hover:scale-y-100" />
                <span className="relative font-display text-[clamp(30px,5vw,80px)] leading-none font-medium tracking-[-0.03em]">
                  {c}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-16 grid gap-12 sm:grid-cols-2">
            <Ledger title="Experience" rows={profile.experience} />
            <Ledger title="Education" rows={profile.education} />
          </div>
        </div>
      </div>
    </section>
  )
}

function Ledger({ title, rows }: { title: string; rows: { role: string; place: string; period: string }[] }) {
  return (
    <div>
      <h3 className="mb-4 text-[15px] text-stone">{title}</h3>
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.role + r.place} className="grid grid-cols-[1fr_auto] gap-x-4 text-[15px] leading-snug">
            <span className="text-black">{r.role}</span>
            <span className="tabular text-right text-stone">{r.period}</span>
            <span className="col-span-2 text-stone">{r.place}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
