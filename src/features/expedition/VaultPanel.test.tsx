import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18n from 'i18next'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { DEFAULT_APPEARANCE } from '../character/appearance'
import type { Expedition } from './expeditionApi'

const state = vi.hoisted(() => ({ rpc: vi.fn(), save: vi.fn(), vault: { data: null, error: null } as { data: unknown; error: unknown } }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
vi.mock('../character/useCharacter', () => ({
  saveCharacter: state.save,
  useMyCharacter: () => ({ data: { name: 'Aisyah', appearance: DEFAULT_APPEARANCE } }),
}))
const { VaultPanel } = await import('./VaultPanel')

const done: Expedition = {
  id: 'lt', name: 'Lost Treasure Expedition', ends_at: '2027-01-03T16:00:00Z', preview: false, found: [1, 2, 3, 4, 5], total: 5,
  clue: null, complete: true, vault_opened: false, can_open_vault: true,
}
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <VaultPanel uid="u" />
    </QueryClientProvider>,
  )

describe('VaultPanel', () => {
  beforeAll(async () => {
    await initI18n()
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    state.rpc.mockReset()
    state.save.mockReset()
    useGame.setState({ vault: null })
  })
  const serve = () =>
    state.rpc.mockImplementation(async (name: string) => (name === 'my_expedition' ? { data: done, error: null } : name === 'open_vault' ? state.vault : { data: null, error: null }))

  it('opening shows the hat and wears it', async () => {
    state.vault = { data: { item: 'explorer_hat', achievement: 'treasure_seeker' }, error: null }
    serve()
    useGame.setState({ vault: 'chest' })
    show()
    expect(await screen.findByText('You found the Lost Treasure!')).toBeTruthy()
    expect(state.rpc).toHaveBeenCalledWith('open_vault', { p_event: 'lt' })
    expect(screen.getByText("Explorer's hat")).toBeTruthy()
    expect(screen.getByText('The Treasure Map is ready for your museum on My island.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Wear it' }))
    await waitFor(() => expect(state.save).toHaveBeenCalledWith('u', 'Aisyah', expect.objectContaining({ accessory: 'explorer_hat' })))
  })

  it('Already opened says so', async () => {
    state.vault = { data: null, error: { message: 'Already opened' } }
    serve()
    useGame.setState({ vault: 'chest' })
    show()
    expect(await screen.findByText("You've already opened this treasure.")).toBeTruthy()
  })
})
