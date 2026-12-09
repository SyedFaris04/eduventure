import { describe, expect, it } from 'vitest'
import { CATALOGUE, HERO_ITEMS } from './catalogue'
import { PET_ITEMS } from './PetCorner'
import en from '../../i18n/locales/en.json'

describe('the catalogue', () => {
  it('the explorer hat is a reward, never sold', () => {
    expect(CATALOGUE.find((i) => i.id === 'explorer_hat')).toMatchObject({ slot: 'accessory', reward: true })
    expect(HERO_ITEMS.map((i) => i.id)).not.toContain('explorer_hat')
    expect(PET_ITEMS.some((i) => 'reward' in i)).toBe(false)
  })

  it("the notebooks' pet charms are rewards (page 3 of each book), never sold, and named", () => {
    const charms = { pet_charm_greenhaven: 'pet_hat', pet_charm_science: 'pet_neck', pet_charm_maths: 'pet_neck', pet_charm_tech: 'pet_hat', pet_charm_language: 'pet_hat' }
    const names = (en as unknown as { character: { opt: Record<string, string> } }).character.opt
    for (const [id, slot] of Object.entries(charms)) {
      expect(CATALOGUE.find((i) => i.id === id), id).toMatchObject({ slot, rarity: 'rare', price: 1, reward: true })
      expect(PET_ITEMS.map((i) => i.id), id).not.toContain(id)
      expect(names[id], id).toBeTruthy()
    }
  })
})
