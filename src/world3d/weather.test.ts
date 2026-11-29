import { describe, expect, it } from 'vitest'
import { BOX, SPELL_MS, WEATHER, particleAt, weatherAt, weatherCount } from './weather'
import { THEMES } from './themes'
import type { Theme } from '../game/map'

const THEME_IDS = Object.keys(THEMES) as Theme[]

describe('weather', () => {
  it('each island has its own weather, the same for everyone at the same moment, changing every few minutes', () => {
    expect(weatherAt('rainforest', 0)).toBe('rain')
    expect(weatherAt('alpine', 0)).toBe('snow')
    expect(weatherAt('rainforest', 1000)).toBe(weatherAt('rainforest', 2000))
    const spells = THEME_IDS.map((th) => new Set(Array.from({ length: 8 }, (_, i) => weatherAt(th, i * SPELL_MS))))
    for (const s of spells) expect(s.size).toBeGreaterThan(1)
  })

  it('every island also has clear spells, so it never rains for ever', () => {
    for (const th of THEME_IDS) {
      const week = Array.from({ length: 8 }, (_, i) => weatherAt(th, i * SPELL_MS))
      expect(week, th).toContain('clear')
    }
  })

  it('fewer particles on Normal, none on Low or with reduced motion', () => {
    expect(weatherCount('rain', 'high', false)).toBeGreaterThan(weatherCount('rain', 'normal', false))
    expect(weatherCount('rain', 'normal', false)).toBeGreaterThan(0)
    expect(weatherCount('rain', 'low', false)).toBe(0)
    expect(weatherCount('rain', 'high', true)).toBe(0)
    expect(weatherCount('mist', 'high', false)).toBe(0) // mist is the fog alone
  })

  it('rain and snow fall, sparks rise, and every drop stays in a box around the player wherever they walk', () => {
    const seed = [0.3, 0.5, 0.7, 0.1] as const
    const around = { x: 40, z: 12 }
    const a = particleAt('rain', seed, 1, around)
    const b = particleAt('rain', seed, 1.05, around)
    expect(b.y).toBeLessThan(a.y)
    expect(particleAt('sparks', seed, 1.05, around).y).toBeGreaterThan(particleAt('sparks', seed, 1, around).y)
    for (const kind of ['rain', 'snow', 'petals', 'leaves', 'sparks'] as const) {
      for (let t = 0; t < 60; t += 3.7) {
        const p = particleAt(kind, seed, t, around)
        expect(Math.abs(p.x - around.x)).toBeLessThanOrEqual(BOX.w / 2)
        expect(Math.abs(p.z - around.z)).toBeLessThanOrEqual(BOX.w / 2)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(BOX.h)
      }
    }
  })

  it('rain and mist close the fog in and grey the sky; clear weather leaves them alone', () => {
    expect(WEATHER.clear.fog).toBe(1)
    expect(WEATHER.rain.fog).toBeLessThan(1)
    expect(WEATHER.mist.fog).toBeLessThan(WEATHER.rain.fog)
    expect(WEATHER.clear.grey).toBe(0)
    expect(WEATHER.rain.grey).toBeGreaterThan(0)
  })
})
