import type { Theme } from '../game/map'
import type { QualityLevel } from './quality'

/**
 * Weather (decision #73): each island has its own, and it changes every few minutes on a shared clock, so players
 * on the same island see the same sky. Purely for looks: nothing in the game depends on it.
 */
export type Weather = 'clear' | 'rain' | 'snow' | 'mist' | 'petals' | 'leaves' | 'sparks'
export const SPELL_MS = 6 * 60_000

const CYCLE: Record<Theme, Weather[]> = {
  kampung: ['clear', 'leaves', 'clear', 'rain'],
  rainforest: ['rain', 'mist', 'clear', 'rain'],
  alpine: ['snow', 'mist', 'clear', 'snow'],
  kingdom: ['petals', 'clear', 'petals', 'rain'],
  tech: ['sparks', 'clear', 'rain', 'sparks'],
}

export const weatherAt = (theme: Theme, now: number): Weather => {
  const c = CYCLE[theme]
  return c[Math.floor(now / SPELL_MS) % c.length]
}

type Look = {
  /** Particles on High; Normal draws a third as many. */
  count: number
  /** Speed in units a second: down for falling things, up for sparks. */
  speed: number
  /** Sideways sway (snow, petals, leaves drift as they fall). */
  sway: number
  /** The fog's distances are multiplied by this. */
  fog: number
  /** How far the sky and fog turn towards grey, 0 to 1. */
  grey: number
}

export const WEATHER: Record<Weather, Look> = {
  clear: { count: 0, speed: 0, sway: 0, fog: 1, grey: 0 },
  rain: { count: 1000, speed: 14, sway: 0, fog: 0.75, grey: 0.35 },
  snow: { count: 800, speed: 1.2, sway: 0.6, fog: 0.85, grey: 0.15 },
  mist: { count: 0, speed: 0, sway: 0, fog: 0.5, grey: 0.3 },
  petals: { count: 300, speed: 0.9, sway: 1.1, fog: 1, grey: 0 },
  leaves: { count: 180, speed: 1, sway: 1.3, fog: 1, grey: 0 },
  sparks: { count: 300, speed: 0.7, sway: 0.25, fog: 1, grey: 0 },
}

export function weatherCount(w: Weather, level: QualityLevel, reduced: boolean): number {
  if (reduced || level === 'low') return 0
  return level === 'high' ? WEATHER[w].count : Math.round(WEATHER[w].count / 3)
}

/** The box of weather around the player: wide enough to fill the screen at the farthest zoom. */
export const BOX = { w: 24, h: 7 }
const wrap = (v: number, size: number) => ((v % size) + size) % size

/**
 * Where particle `seed` is at time `t` (seconds). Particles sit still in the world, wrapping round the box as the
 * player walks, so walking through rain looks like walking through rain, not dragging it along.
 */
export function particleAt(w: Weather, seed: readonly [number, number, number, number], t: number, around: { x: number; z: number }) {
  const look = WEATHER[w]
  const [sx, sy, sz, phase] = seed
  const fall = look.speed * t
  const swayX = Math.sin(t * 0.9 + phase * 6.28) * look.sway
  const swayZ = Math.cos(t * 0.7 + phase * 6.28) * look.sway * 0.6
  const drift = w === 'rain' ? fall * 0.12 : 0 // rain slants a little with the wind
  const x = around.x - BOX.w / 2 + wrap(sx * BOX.w + drift + swayX - (around.x - BOX.w / 2), BOX.w)
  const z = around.z - BOX.w / 2 + wrap(sz * BOX.w + swayZ - (around.z - BOX.w / 2), BOX.w)
  const y = w === 'sparks' ? wrap(sy * BOX.h + fall, BOX.h) : BOX.h - wrap(sy * BOX.h + fall, BOX.h)
  return { x, y, z, spin: t * (1 + phase) * (look.sway > 0.5 ? 2 : 0) }
}
