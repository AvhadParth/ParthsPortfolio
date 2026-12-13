'use client'

import { useEffect, type RefObject } from 'react'

/**
 * Click-outside-to-close for modal dialogs.
 *
 * - 'sheet': a full-screen dialog has no visible backdrop, so "outside" means
 *   the dialog's own empty area (the press and release both land on the
 *   <dialog> element itself, not on any of its content). Always active.
 * - 'panel': a dialog with a visible backdrop. `closedby="any"` handles it;
 *   this only runs where that attribute is unsupported (Safari).
 *
 * Both fire a cancelable `cancel` event first, so the dialog's own close
 * animation runs; it closes directly only if nobody handles it.
 */
export function useLightDismissFallback(ref: RefObject<HTMLDialogElement | null>, kind: 'sheet' | 'panel' = 'sheet') {
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (kind === 'panel' && 'closedBy' in HTMLDialogElement.prototype) return
    const outside = (e: PointerEvent) => {
      if (kind === 'sheet') return e.target === d
      const r = d.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const down = (e: PointerEvent) => {
      pressedOutside = outside(e)
    }
    const up = (e: PointerEvent) => {
      if (!pressedOutside || !outside(e)) return
      if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close()
    }
    d.addEventListener('pointerdown', down)
    d.addEventListener('pointerup', up)
    return () => {
      d.removeEventListener('pointerdown', down)
      d.removeEventListener('pointerup', up)
    }
  }, [ref, kind])
}
