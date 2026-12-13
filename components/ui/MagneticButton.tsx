'use client'

import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { getMotion } from '@/lib/motion'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: string; download?: boolean | string; strength?: number }

/**
 * A button (or link, with `href`) that leans toward the pointer while it's
 * nearby and springs back when it leaves. Fine pointers only.
 */
export default function MagneticButton({ href, download, strength = 0.35, className = '', children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    const inner = el.firstElementChild as HTMLElement | null
    const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' })
    const move = (e: PointerEvent) => {
      if (getMotion().reduced) return
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      xTo(dx * strength)
      yTo(dy * strength)
      if (inner) gsap.to(inner, { x: dx * strength * 0.4, y: dy * strength * 0.4, duration: 0.6, ease: 'power3' })
    }
    const leave = () => {
      xTo(0)
      yTo(0)
      if (inner) gsap.to(inner, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' })
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])

  const inner = <span className="inline-block">{children}</span>
  const cls = `transition-colors duration-300 ${className}`

  if (href) {
    const external = /^https?:/.test(href)
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        className={cls}
        download={download}
        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      >
        {inner}
      </a>
    )
  }
  return (
    <button ref={ref as React.Ref<HTMLButtonElement>} type="button" className={cls} {...rest}>
      {inner}
    </button>
  )
}
