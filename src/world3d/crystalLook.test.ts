import { describe, expect, it } from 'vitest'
import { GREENHAVEN } from '../game/maps/greenhaven'
import { parseMap } from '../game/map'
import { crystalLook, crystalRestored } from './crystalLook'

describe('the Knowledge Crystal', () => {
  it('stands once in Greenhaven, beside Elder Rowan', () => {
    const map = parseMap(GREENHAVEN)
    const crystals = map.props.filter((p) => p.kind === 'knowledge_crystal')
    expect(crystals).toHaveLength(1)
    const elder = map.npcs.find((n) => n.id === 'elder')!
    expect(Math.hypot(crystals[0].x - elder.x, crystals[0].y - elder.y)).toBeLessThan(4)
  })

  it('is dim and purple until the player restores it, then shines (the quest changes the world)', () => {
    expect(crystalRestored(['gh_arrival', 'gh_supplies', 'gh_corruption'])).toBe(false)
    expect(crystalRestored(['gh_arrival', 'gh_supplies', 'gh_corruption', 'gh_crystal'])).toBe(true)
    const dim = crystalLook(false)
    const bright = crystalLook(true)
    expect(dim.glow).toBeLessThan(bright.glow)
    expect(dim.fog).toBe(true)
    expect(bright.fog).toBe(false)
    expect(dim.color).not.toBe(bright.color)
  })
})
