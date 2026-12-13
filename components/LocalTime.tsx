'use client'

import { useEffect, useState } from 'react'
import { profile } from '@/data/profile'

/** The time in Mumbai, ticking every half minute. */
export default function LocalTime({ prefix = '' }: { prefix?: string }) {
  const [t, setT] = useState<string | null>(null)
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: profile.timeZone, hour: 'numeric', minute: '2-digit' })
    const tick = () => setT(fmt.format(new Date()))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [])
  if (!t) return null
  return (
    <span className="tabular-nums">
      {prefix}
      {t}
    </span>
  )
}
