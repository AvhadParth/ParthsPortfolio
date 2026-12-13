'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'
import { profile } from '@/data/profile'
import MagneticButton from '@/components/ui/MagneticButton'
import { scrollToTarget, useLenis } from '@/components/animations/SmoothScroll'

const LINES = ["Let's make", 'something', 'impossible', 'to ignore.']

/** Contact, then the footer, which is revealed as the lime panel lifts away. */
export default function Contact() {
  return (
    <div className="relative">
      <ContactPanel />
      <Footer />
    </div>
  )
}

function ContactPanel() {
  const root = useRef<HTMLElement>(null)
  const [copied, setCopied] = useState(false)

  useLayoutEffect(() => {
    const el = root.current
    if (!el || getMotion().reduced) return
    const ctx = gsap.context(() => {
      gsap.from('[data-rise]', {
        yPercent: 110,
        duration: 1.3,
        stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 65%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <section
      ref={root}
      id="contact"
      data-theme="lime"
      aria-labelledby="contact-title"
      className="relative z-10 rounded-b-[28px] bg-lime px-5 pt-32 pb-16 text-black md:rounded-b-[48px] md:px-8 md:pt-44 md:pb-20"
    >
      <h2 id="contact-title" className="display text-[17vw] md:text-[12.4vw]">
        {LINES.map((l, i) => (
          <span key={l} className={`line ${i % 2 ? 'md:pl-[10vw]' : ''}`}>
            <span data-rise>{l}</span>
          </span>
        ))}
      </h2>

      <div className="mt-20 grid gap-12 md:mt-28 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <p className="mb-3 text-[15px]">Write to me</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href={`mailto:${profile.email}`}
              className="ulink font-display text-[clamp(26px,4.2vw,64px)] leading-none font-medium tracking-[-0.03em] break-all"
            >
              {profile.email}
            </a>
            <button type="button" onClick={copy} className="inline-block rounded-full border border-black px-4 py-2 text-[14px] hover:bg-black hover:text-lime">
              <span aria-live="polite">{copied ? 'Copied' : 'Copy email'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 md:col-span-5 md:justify-end">
          <MagneticButton href={profile.linkedin} className="inline-block rounded-full border border-black px-6 py-3.5 text-[15px] hover:bg-black hover:text-lime">
            LinkedIn
          </MagneticButton>
          <MagneticButton href={profile.github} className="inline-block rounded-full border border-black px-6 py-3.5 text-[15px] hover:bg-black hover:text-lime">
            GitHub
          </MagneticButton>
          <MagneticButton href={profile.resume} download className="inline-block rounded-full border border-black px-6 py-3.5 text-[15px] hover:bg-black hover:text-lime">
            Download résumé
          </MagneticButton>
          <MagneticButton
            href={`mailto:${profile.email}?subject=${encodeURIComponent('A project for Parth')}`}
            strength={0.45}
            className="grid size-36 place-items-center rounded-full bg-black text-center text-[16px] text-lime md:size-44"
          >
            Start a project
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const lenis = useLenis()
  return (
    <footer data-theme="dark" className="sticky bottom-0 z-0 -mt-12 overflow-clip bg-black px-5 pt-24 text-paper md:-mt-16 md:px-8 md:pt-32">
      <div className="flex flex-col gap-6 text-[14px] text-ash md:flex-row md:items-end md:justify-between">
        <p>© {new Date().getFullYear()} Parth Avhad. {profile.location}.</p>
        <p>This site: Next.js, GSAP, Lenis and React Three Fiber.</p>
        <button
          type="button"
          onClick={() => scrollToTarget(lenis, 0)}
          className="self-start text-paper md:self-auto"
        >
          Back to top
        </button>
      </div>
      <p aria-hidden className="display mt-10 -mb-[0.16em] text-[15.4vw] whitespace-nowrap text-paper select-none">
        Parth Avhad
      </p>
    </footer>
  )
}
