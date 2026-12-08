import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18n from 'i18next'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import type { Expedition } from './expeditionApi'

const state = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
const { ExpeditionPanel } = await import('./ExpeditionPanel')

const expedition = (over: Partial<Expedition> = {}): Expedition => ({
  id: 'lt', name: 'Lost Treasure Expedition', ends_at: '2027-01-03T16:00:00Z', preview: false, found: [1, 2], total: 5,
  clue: { idx: 3, place: 'mathematics_mountains', text: 'Find the gate', hint: null },
  complete: false, vault_opened: false, can_open_vault: false, ...over,
})
const serve = (e: Expedition | null) =>
  state.rpc.mockImplementation(async (name: string) => (name === 'my_expedition' ? { data: e, error: null } : { data: null, error: null }))
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ExpeditionPanel uid="u" />
    </QueryClientProvider>,
  )

describe('ExpeditionPanel', () => {
  beforeAll(async () => {
    await initI18n()
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    state.rpc.mockReset()
    useGame.setState({ expedition: false })
  })

  it('shows the fragments and the current clue', async () => {
    serve(expedition())
    useGame.setState({ expedition: true })
    show()
    expect(await screen.findByText('Fragments 2 / 5')).toBeTruthy()
    expect(screen.getByText('Clue 3 · Mathematics Mountains')).toBeTruthy()
    expect(screen.getByText('Find the gate')).toBeTruthy()
    expect(screen.queryByText('Hint')).toBeNull()
  })

  it('shows the hint once the server gives it', async () => {
    serve(expedition({ clue: { idx: 3, place: 'mathematics_mountains', text: 'Find the gate', hint: 'Look for the beads' } }))
    useGame.setState({ expedition: true })
    show()
    expect(await screen.findByText('Look for the beads')).toBeTruthy()
    expect(screen.getByText('Hint')).toBeTruthy()
  })

  it('when complete, says where the door is', async () => {
    serve(expedition({ found: [1, 2, 3, 4, 5], clue: null, complete: true, can_open_vault: true }))
    useGame.setState({ expedition: true })
    show()
    // Review finding: the door is at the far north edge of a big island, so the Map names where (Lereng Batu, the northern hillside).
    expect(await screen.findByText("All five fragments! A door has opened in Lereng Batu, on Greenhaven's northern hillside.")).toBeTruthy()
    expect(screen.getByText('Fragments 5 / 5')).toBeTruthy()
  })

  it("asks for the player's language", async () => {
    serve(expedition())
    await i18n.changeLanguage('ms')
    try {
      useGame.setState({ expedition: true })
      show()
      await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('my_expedition', { p_lang: 'ms' }))
    } finally {
      await i18n.changeLanguage('en')
    }
  })
})
