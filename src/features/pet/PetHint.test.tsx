import { beforeAll, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import { PetHint } from './PetHint'
import type { Pet } from './petRules'

const pet = (p: Partial<Pet>): Pet => ({ species: 'kancil', name: 'comel', stage: 'young', form: null, points: 0, branches: { science: 0, maths: 0, technology: 0, language: 0 }, look: {}, ...p })
const numeric = { id: 'q1', type: 'numeric', subject: 'mathematics' } as const

describe('the pet hint in battle', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it('a baby pet has no hint yet; a young pet offers one', () => {
    const { rerender } = render(<PetHint pet={pet({ stage: 'baby' })} question={numeric} />)
    expect(screen.queryByRole('button', { name: /Ask Comel/ })).toBeNull()
    rerender(<PetHint pet={pet({})} question={numeric} />)
    expect(screen.getByRole('button', { name: /Ask Comel/ })).toBeTruthy()
  })

  it('asking shows how to think about the question and its subject, and the next question starts fresh', () => {
    const { rerender } = render(<PetHint pet={pet({})} question={numeric} />)
    fireEvent.click(screen.getByRole('button', { name: /Ask Comel/ }))
    const hint = screen.getByRole('note')
    expect(hint.textContent).toMatch(/Estimate first/)
    expect(hint.textContent).toMatch(/numbers are easier on paper/)
    rerender(<PetHint pet={pet({})} question={{ id: 'q2', type: 'mcq', subject: 'biology' }} />)
    expect(screen.queryByRole('note')).toBeNull()
    expect(screen.getByRole('button', { name: /Ask Comel/ })).toBeTruthy()
  })
})
