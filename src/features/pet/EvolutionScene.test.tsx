import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import type { Pet } from './petRules'

vi.mock('../../world3d/SnapshotImage', () => ({ Snapshot: ({ alt }: { alt: string }) => <span>{alt}</span> }))
const { EvolutionScene, EVOLVE_MS } = await import('./EvolutionScene')

const pet = (p: Partial<Pet>): Pet => ({ species: 'kancil', name: 'comel', stage: 'baby', form: null, points: 0, branches: { science: 0, maths: 0, technology: 0, language: 0 }, look: {}, ...p })

describe('the evolution moment', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => vi.useRealTimers())

  it('builds up, flashes, then shows the new look and what the pet can do now', () => {
    vi.useFakeTimers()
    const done = vi.fn()
    render(<EvolutionScene before={pet({})} after={pet({ stage: 'young' })} onDone={done} />)
    expect(screen.getByRole('dialog').textContent).toMatch(/Something is happening/)
    act(() => vi.advanceTimersByTime(EVOLVE_MS.prepare + 5)) // the glow ends: the flash
    act(() => vi.advanceTimersByTime(EVOLVE_MS.flash + 5)) // the flash ends: the reveal
    const dialog = screen.getByRole('dialog')
    expect(dialog.textContent).toMatch(/Young/)
    expect(dialog.textContent).toMatch(/can give hints in battle/)
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(done).toHaveBeenCalled()
  })

  it('a fully grown pet shows its adult form', () => {
    vi.useFakeTimers()
    render(<EvolutionScene before={pet({ stage: 'young' })} after={pet({ stage: 'adult', form: 'maths' })} onDone={vi.fn()} />)
    act(() => vi.advanceTimersByTime(EVOLVE_MS.prepare + 5)) // the glow ends: the flash
    act(() => vi.advanceTimersByTime(EVOLVE_MS.flash + 5)) // the flash ends: the reveal
    expect(screen.getByRole('dialog').textContent).toMatch(/fully grown/)
  })
})
