import { afterEach, describe, expect, it, vi } from 'vitest'
import type { QualityLevel } from './quality'

const rpc = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => ({ data: null, error: null })))
vi.mock('../services/supabase', () => ({ supabase: { rpc } }))

import { createFrameRateSampler, deviceKind, noteFrameRate, sampleFrameRate } from './frameRate'

type Sampler = ReturnType<typeof createFrameRateSampler>
/** Feeds `ms` of frames of `dt` each; returns every reading the sampler gave. */
function feed(s: Sampler, ms: number, dt: number, level: QualityLevel) {
  const out: { quality: QualityLevel; fps: number }[] = []
  for (let t = 0; t < ms; t += dt) {
    const r = s.sample(dt, level)
    if (r) out.push(r)
  }
  return out
}

function screenAs(coarse: boolean, width: number, height: number) {
  window.matchMedia = vi.fn((q: string) => ({ matches: q.includes('coarse') ? coarse : !coarse })) as unknown as typeof window.matchMedia
  Object.defineProperty(window.screen, 'width', { value: width, configurable: true })
  Object.defineProperty(window.screen, 'height', { value: height, configurable: true })
}

afterEach(() => rpc.mockClear())

describe('frame-rate readings (decision #98)', () => {
  it('waits 20 s, then reads 30 s at one level', () => {
    const s = createFrameRateSampler()
    expect(feed(s, 49_900, 16.7, 'normal')).toEqual([])
    expect(feed(s, 1100, 16.7, 'normal')).toEqual([{ quality: 'normal', fps: 60 }])
  })

  it('one reading per level per visit', () => {
    const s = createFrameRateSampler()
    expect(feed(s, 51_000, 16.7, 'normal')).toHaveLength(1)
    expect(feed(s, 60_000, 16.7, 'normal')).toEqual([])
    expect(feed(s, 30_000, 40, 'low')).toEqual([{ quality: 'low', fps: 25 }])
  })

  it('a level change restarts the window', () => {
    const s = createFrameRateSampler()
    feed(s, 20_000, 16.7, 'normal')
    const got = [...feed(s, 20_000, 16.7, 'normal'), ...feed(s, 30_100, 16.7, 'low')]
    expect(got.map((r) => r.quality)).toEqual(['low'])
  })

  it("long gaps don't count as slow frames", () => {
    const s = createFrameRateSampler()
    feed(s, 20_000, 16.7, 'normal')
    expect(feed(s, 10_000, 16.7, 'normal')).toEqual([])
    expect(s.sample(5000, 'normal')).toBeNull()
    expect(feed(s, 20_100, 16.7, 'normal')).toEqual([{ quality: 'normal', fps: 60 }])
  })

  it('a very slow phone (3 frames a second) is still read', () => {
    const s = createFrameRateSampler()
    expect(feed(s, 50_400, 333, 'low')).toEqual([{ quality: 'low', fps: 3 }])
  })

  it('device kinds', () => {
    screenAs(true, 390, 844)
    expect(deviceKind()).toBe('phone')
    screenAs(true, 820, 1180)
    expect(deviceKind()).toBe('tablet')
    screenAs(false, 1920, 1080)
    expect(deviceKind()).toBe('desktop')
  })

  it('a failed send never throws', async () => {
    rpc.mockRejectedValueOnce(new Error('offline'))
    await expect(noteFrameRate({ platform: 'web', device: 'phone', quality: 'low', fps: 20 })).resolves.toBeUndefined()
  })

  it('sends the reading with its platform and device', async () => {
    screenAs(false, 1920, 1080)
    for (let t = 0; t < 51_000; t += 16.7) sampleFrameRate(16.7, 'normal')
    await Promise.resolve()
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(rpc).toHaveBeenCalledWith('note_frame_rate', { p_platform: 'web', p_device: 'desktop', p_quality: 'normal', p_fps: 60 })
  })
})
