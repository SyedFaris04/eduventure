import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCountUp } from './useCountUp'

// Frames run when the test says so, 100 ms apart.
function frames() {
  let queue: [number, FrameRequestCallback][] = []
  let now = 0
  let next = 0
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => (queue.push([++next, cb]), next))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => (queue = queue.filter(([k]) => k !== id)))
  return (n: number) => act(() => {
    for (let i = 0; i < n; i++) {
      now += 100
      const due = queue
      queue = []
      for (const [, cb] of due) cb(now)
    }
  })
}
const motion = (reduce: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduce && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))

describe('counting up the numbers', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('stays at 0 until shown, then counts up once to the real number and stays there', () => {
    motion(false)
    const run = frames()
    const { result, rerender } = renderHook(({ on }) => useCountUp(630, on), { initialProps: { on: false } })
    run(5)
    expect(result.current).toBe(0)
    rerender({ on: true })
    run(3)
    expect(result.current).toBeGreaterThan(0)
    expect(result.current).toBeLessThan(630)
    run(20)
    expect(result.current).toBe(630)
    rerender({ on: false }) // scrolled away: it does not count again
    run(5)
    expect(result.current).toBe(630)
  })

  it('scrolling away mid-count still finishes on the real number', () => {
    motion(false)
    const run = frames()
    const { result, rerender } = renderHook(({ on }) => useCountUp(15, on), { initialProps: { on: true } })
    run(3)
    rerender({ on: false })
    run(20)
    expect(result.current).toBe(15)
  })

  it('shows the number at once when the visitor asks for less motion', () => {
    motion(true)
    frames()
    const { result } = renderHook(() => useCountUp(25, true))
    expect(result.current).toBe(25)
  })
})
