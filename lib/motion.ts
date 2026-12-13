'use client'

import { useSyncExternalStore } from 'react'

/**
 * One switch for all ambient motion: the OS "reduce motion" setting, or the
 * Motion toggle in the navigation (WCAG 2.2.2: anything that moves on its own
 * for more than five seconds must be stoppable). Videos pause, floating
 * elements stop, WebGL renders a single still frame.
 */

const KEY = 'pa-motion-paused'
const listeners = new Set<() => void>()

let reduced = false
let paused = false

if (typeof window !== 'undefined') {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mq.matches
  paused = localStorage.getItem(KEY) === '1'
  mq.addEventListener('change', (e) => {
    reduced = e.matches
    emit()
  })
}

function emit() {
  snapshot = compute()
  document.documentElement.dataset.motion = snapshot.still ? 'still' : 'on'
  listeners.forEach((l) => l())
}

type MotionState = { reduced: boolean; paused: boolean; still: boolean }
const compute = (): MotionState => ({ reduced, paused, still: reduced || paused })
let snapshot = compute()
const SERVER: MotionState = { reduced: false, paused: false, still: false }

export function setMotionPaused(value: boolean) {
  paused = value
  localStorage.setItem(KEY, value ? '1' : '0')
  emit()
}

export function getMotion() {
  return snapshot
}

export function subscribeMotion(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useMotion() {
  return useSyncExternalStore(subscribeMotion, getMotion, () => SERVER)
}
