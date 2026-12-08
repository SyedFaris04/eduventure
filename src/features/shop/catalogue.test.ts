import { describe, expect, it } from 'vitest'
import { CATALOGUE, HERO_ITEMS } from './catalogue'
import { PET_ITEMS } from './PetCorner'

describe('the catalogue', () => {
  it('the explorer hat is a reward, never sold', () => {
    expect(CATALOGUE.find((i) => i.id === 'explorer_hat')).toMatchObject({ slot: 'accessory', reward: true })
    expect(HERO_ITEMS.map((i) => i.id)).not.toContain('explorer_hat')
    expect(PET_ITEMS.some((i) => 'reward' in i)).toBe(false)
  })
})
