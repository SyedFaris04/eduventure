import { Capacitor } from '@capacitor/core'
import { supabase } from '../services/supabase'
import type { QualityLevel } from './quality'

/** One frame-rate reading (decision #98). Stored only as a daily total; no player id, model or screen size. */
export type FrameReading = { platform: 'web' | 'android'; device: 'phone' | 'tablet' | 'desktop'; quality: QualityLevel; fps: number }

/**
 * Averages frames over `windowMs` of play at one graphics level, after `warmupMs` of play while the world settles.
 * A frame longer than `maxGapMs` (a hidden tab, a locked phone, the world paused under a battle) isn't play and is
 * left out: over a second, as Auto quality's pause, so even a phone drawing 2 or 3 frames a second is still read.
 * A level change starts the window again, and each level is read once.
 */
export function createFrameRateSampler({ warmupMs = 20_000, windowMs = 30_000, maxGapMs = 1000 } = {}) {
  let warm = 0
  const read = new Set<QualityLevel>()
  let win: { level: QualityLevel; frames: number; ms: number } | null = null
  return {
    sample(dtMs: number, level: QualityLevel): { quality: QualityLevel; fps: number } | null {
      if (dtMs > maxGapMs) return null
      if (warm < warmupMs) {
        warm += dtMs
        return null
      }
      if (read.has(level)) {
        win = null
        return null
      }
      if (!win || win.level !== level) win = { level, frames: 0, ms: 0 }
      win.frames++
      win.ms += dtMs
      if (win.ms < windowMs) return null
      read.add(level)
      const fps = Math.round(win.frames / (win.ms / 1000))
      win = null
      return { quality: level, fps }
    },
  }
}

/** Touch with a short screen side is a phone; other touch a tablet; the rest a computer. */
export function deviceKind(): FrameReading['device'] {
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches)
  if (!coarse) return 'desktop'
  return Math.min(window.screen.width, window.screen.height) < 600 ? 'phone' : 'tablet'
}

// shortcut: an iOS app would report 'web'; add 'ios' to the server's list when there is one.
export const platformKind = (): FrameReading['platform'] => (Capacitor.getPlatform() === 'android' ? 'android' : 'web')

/** Sends a reading and forgets it: a failure (offline, signed out) is never the player's problem. */
export async function noteFrameRate(r: FrameReading): Promise<void> {
  try {
    await supabase?.rpc('note_frame_rate', { p_platform: r.platform, p_device: r.device, p_quality: r.quality, p_fps: r.fps })
  } catch {
    // dropped on purpose
  }
}

// One sampler for the whole visit, like Auto's quality monitor, so each level is read at most once.
let sampler: ReturnType<typeof createFrameRateSampler> | null = null

/** The world calls this every frame with the frame time and the graphics level it is drawing at. */
export function sampleFrameRate(dtMs: number, level: QualityLevel) {
  sampler ??= createFrameRateSampler()
  const r = sampler.sample(dtMs, level)
  if (r) void noteFrameRate({ platform: platformKind(), device: deviceKind(), quality: r.quality, fps: r.fps })
}
