import { describe, expect, it } from 'vitest'
import { PERSONALITIES } from '../../features/pet/personality'
import { idleMotion } from './idle'

describe("a pet's idle motion follows its personality", () => {
  it('each personality moves differently, and gently', () => {
    const signature = (p: (typeof PERSONALITIES)[number]) => [0.3, 1.1, 2.5].map((t) => Object.values(idleMotion(p, t)).map((v) => v.toFixed(3)).join()).join('|')
    expect(new Set(PERSONALITIES.map(signature)).size).toBe(PERSONALITIES.length)
    for (const p of PERSONALITIES)
      for (let t = 0; t < 10; t += 0.13) {
        const m = idleMotion(p, t)
        expect(m.y).toBeGreaterThanOrEqual(0)
        expect(m.y).toBeLessThanOrEqual(0.08) // a hop, never a leap off the ground
        expect(Math.abs(m.turn)).toBeLessThanOrEqual(0.6)
        expect(Math.abs(m.tilt)).toBeLessThanOrEqual(0.2)
      }
  })
})
