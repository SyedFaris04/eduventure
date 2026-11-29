import { describe, expect, it } from 'vitest'
import en from '../../i18n/locales/en.json'
import { QUESTION_TYPES } from '../battle/questionSchema'
import { hintFor, PERSONALITIES, personalityOf, canHint } from './personality'

describe('pet personality', () => {
  it('is one of five, and always the same for the same pet', () => {
    const p = personalityOf({ species: 'kancil', name: 'comel' })
    expect(PERSONALITIES).toContain(p)
    expect(personalityOf({ species: 'kancil', name: 'comel' })).toBe(p)
    const all = new Set(['kancil', 'beruang', 'naga'].flatMap((species) => ['comel', 'bulat', 'si_pintar', 'tompok', 'bintang', 'kiki', 'mochi', 'ombak'].map((name) => personalityOf({ species: species as 'kancil', name }))))
    expect(all.size).toBe(5) // every personality turns up across the real species and names
  })
})

describe('pet learning hints', () => {
  it('start when the pet is young, so a baby pet only cheers', () => {
    expect(canHint('baby')).toBe(false)
    expect(canHint('young')).toBe(true)
    expect(canHint('adult')).toBe(true)
  })

  it('are about how to think, by question format and subject, and never carry an answer', () => {
    expect(hintFor({ type: 'numeric', subject: 'mathematics' })).toEqual({ how: 'pet.hint.numeric', field: 'pet.hintField.maths' })
    expect(hintFor({ type: 'mcq', subject: 'biology' })).toEqual({ how: 'pet.hint.mcq', field: 'pet.hintField.science' })
    expect(hintFor({ type: 'fill_blank', subject: 'english' })).toEqual({ how: 'pet.hint.fill_blank', field: 'pet.hintField.language' })
    expect(hintFor({ type: 'ordering', subject: 'programming' })).toEqual({ how: 'pet.hint.ordering', field: 'pet.hintField.technology' })
    expect(hintFor({ type: 'true_false', subject: 'history' }).field).toBe('pet.hintField.general')
  })

  it('have words for every question format, subject field and personality', () => {
    const pet = (en as unknown as { pet: { hint: Record<string, string>; hintField: Record<string, string>; voice: Record<string, string[]>; personality: Record<string, string> } }).pet
    for (const t of QUESTION_TYPES) expect(pet.hint[t], t).toBeTruthy()
    for (const f of ['maths', 'science', 'language', 'technology', 'general']) expect(pet.hintField[f], f).toBeTruthy()
    for (const p of PERSONALITIES) {
      expect(pet.personality[p], p).toBeTruthy()
      expect(pet.voice[p]?.length, p).toBeGreaterThanOrEqual(3)
    }
  })
})
