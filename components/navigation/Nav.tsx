'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { scrollToTarget, useLenis } from '@/components/animations/SmoothScroll'
import { setMotionPaused, useMotion } from '@/lib/motion'

const LINKS = [
  { label: 'Work', hash: '#work' },
  { label: 'Experiments', hash: '#lab' },
  { label: 'About', hash: '#about' },
  { label: 'Contact', hash: '#contact' },
]

type Tone = 'dark' | 'light' | 'lime'

export default function Nav() {
  const pathname = usePathname()
  const lenis = useLenis()
  const { still, reduced } = useMotion()
  const [tone, setTone] = useState<Tone>('dark')
  const menu = useRef<HTMLDialogElement>(null)

  // Match the nav colour to whichever section sits under it.
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('[data-theme]')]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setTone((e.target as HTMLElement).dataset.theme as Tone)
      },
      { rootMargin: '-36px 0px -100% 0px' },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [pathname])

  const go = (e: React.MouseEvent, hash: string) => {
    menu.current?.close()
    if (pathname !== '/') return
    e.preventDefault()
    history.replaceState(null, '', hash)
    scrollToTarget(lenis, hash)
  }

  const home = (e: React.MouseEvent) => {
    if (pathname !== '/') return
    e.preventDefault()
    history.replaceState(null, '', '/')
    scrollToTarget(lenis, 0)
  }

  const toneClass = {
    dark: 'text-paper',
    light: 'text-black',
    lime: 'text-black',
  }[tone]

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${toneClass}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:bg-lime focus:px-3 focus:py-2 focus:text-black"
      >
        Skip to content
      </a>
      <nav aria-label="Main" className="flex items-center justify-between gap-6 px-5 py-4 md:px-8 md:py-5">
        <Link href="/" onClick={home} className="group flex items-center gap-2.5" aria-label="Parth Avhad, home">
          <Mark />
          <span className="font-display text-[15px] font-medium tracking-tight">Parth Avhad</span>
        </Link>

        <div className="hidden items-center gap-8 text-[14px] md:flex">
          <ul className="flex gap-7">
            {LINKS.map((l) => (
              <li key={l.hash}>
                <Link href={`/${l.hash}`} onClick={(e) => go(e, l.hash)} className="ulink pb-0.5 [background-size:0%_1px] hover:[background-size:100%_1px]">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          {!reduced && <MotionToggle still={still} />}
        </div>

        <button
          type="button"
          className="text-[14px] md:hidden"
          aria-haspopup="dialog"
          onClick={() => menu.current?.showModal()}
        >
          Menu
        </button>
      </nav>

      <dialog
        ref={menu}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-paper backdrop:bg-black"
      >
        <div className="flex h-full flex-col justify-between px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2.5">
              <Mark />
              <span className="font-display text-[15px] font-medium">Parth Avhad</span>
            </span>
            <button type="button" className="text-[14px]" onClick={() => menu.current?.close()}>
              Close
            </button>
          </div>
          <ul className="space-y-1">
            {LINKS.map((l) => (
              <li key={l.hash}>
                <Link href={`/${l.hash}`} onClick={(e) => go(e, l.hash)} className="display block text-[15vw] hover:text-lime">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between text-[14px] text-ash">
            <span>Mumbai, India</span>
            {!reduced && <MotionToggle still={still} />}
          </div>
        </div>
      </dialog>
    </header>
  )
}

function MotionToggle({ still }: { still: boolean }) {
  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!still)}
      className="flex items-center gap-2 text-[14px]"
    >
      <span aria-hidden className="relative inline-block h-3 w-6 rounded-full border border-current">
        <span
          className={`absolute top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-current transition-[left] duration-300 ${still ? 'left-[3px]' : 'left-[13px]'}`}
        />
      </span>
      {still ? 'Play motion' : 'Pause motion'}
    </button>
  )
}

function Mark() {
  return (
    <span aria-hidden className="relative grid size-7 place-items-center">
      <span className="absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-[5px] bg-lime transition-transform duration-500 ease-(--ease-expo) group-hover:translate-x-[5px] group-hover:translate-y-[5px]" />
      <span className="absolute inset-0 rounded-[5px] bg-current" />
      <span className="relative font-display text-[11px] font-bold tracking-tight mix-blend-difference text-white">PA</span>
    </span>
  )
}
