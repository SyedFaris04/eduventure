import { useEffect, useRef, useState } from 'react'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Counts from 0 to `target` (easing out, `ms` long) the first time `run` is true; at once if motion is reduced. */
export function useCountUp(target: number, run: boolean, ms = 1400) {
  const [value, setValue] = useState(() => (run && reduced() ? target : 0))
  const done = useRef(false)
  const frame = useRef(0)
  useEffect(() => {
    if (!run || done.current) return
    done.current = true
    if (reduced()) return setValue(target)
    let start: number | null = null
    const step = (now: number) => {
      start ??= now
      const p = Math.min(1, (now - start) / ms)
      setValue(Math.round(target * (1 - (1 - p) ** 3)))
      if (p < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }, [run, target, ms])
  // Once started it always finishes (scrolling away doesn't stop it); only leaving the page cancels it.
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return value
}
