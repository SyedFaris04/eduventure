import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18n from 'i18next'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import type { Expedition } from './expeditionApi'

const state = vi.hoisted(() => ({ rpc: vi.fn(), dig: { data: null, error: null } as { data: unknown; error: unknown } }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
const { DigButton } = await import('./DigButton')

const onScience: Expedition = {
  id: 'lt', name: 'Lost Treasure Expedition', ends_at: '2027-01-03T16:00:00Z', preview: false, found: [1], total: 5,
  clue: { idx: 2, place: 'science_island', text: 'Find the scientist', hint: null }, complete: false, vault_opened: false, can_open_vault: false,
}
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DigButton uid="u" />
    </QueryClientProvider>,
  )

describe('DigButton', () => {
  beforeAll(async () => {
    await initI18n()
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    state.rpc.mockReset()
    usePlace.setState({ place: 'greenhaven' })
  })
  const serve = () =>
    state.rpc.mockImplementation(async (name: string) => (name === 'my_expedition' ? { data: onScience, error: null } : name === 'dig' ? state.dig : { data: null, error: null }))

  it("shows only on the current clue's island", async () => {
    serve()
    usePlace.setState({ place: 'science_island' })
    show()
    expect(await screen.findByRole('button', { name: 'Dig' })).toBeTruthy()
    usePlace.setState({ place: 'greenhaven' })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Dig' })).toBeNull())
  })

  it("sends the player's tile and shows the result", async () => {
    serve()
    usePlace.setState({ place: 'science_island' })
    useGame.setState({ player: { x: 10.4, y: 7.6 } })
    state.dig = { data: { found: true, found_count: 2, complete: false }, error: null }
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Dig' }))
    expect(await screen.findByText('You found map fragment 2!')).toBeTruthy()
    expect(state.rpc).toHaveBeenCalledWith('dig', { p_event: 'lt', p_place: 'science_island', p_x: 10, p_y: 7 })
    state.dig = { data: { found: false, found_count: 2, complete: false }, error: null }
    fireEvent.click(screen.getByRole('button', { name: 'Dig' }))
    expect(await screen.findByText('Nothing here.')).toBeTruthy()
  })

  it('a Too fast error says wait', async () => {
    serve()
    usePlace.setState({ place: 'science_island' })
    state.dig = { data: null, error: { message: 'Too fast' } }
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Dig' }))
    expect(await screen.findByText('Wait a moment before digging again.')).toBeTruthy()
  })

  // Review finding: after three misses the server unlocks the hint, but nothing told the player it was there.
  it('says when a miss has unlocked the hint on the Map', async () => {
    let misses = 0
    state.rpc.mockImplementation(async (name: string) => {
      if (name === 'dig') return (misses++, { data: { found: false, found_count: 1, complete: false }, error: null })
      if (name === 'my_expedition') return { data: { ...onScience, clue: { ...onScience.clue!, hint: misses >= 3 ? 'Look by the trees' : null } }, error: null }
      return { data: null, error: null }
    })
    usePlace.setState({ place: 'science_island' })
    useGame.setState({ player: { x: 10.5, y: 7.5 } })
    show()
    for (let i = 1; i <= 3; i++) {
      fireEvent.click(await screen.findByRole('button', { name: 'Dig' }))
      await waitFor(() => expect(misses).toBe(i))
      await waitFor(() => expect(screen.getByRole('button', { name: 'Dig' })).toBeEnabled())
      if (i < 3) expect(screen.getByRole('status').textContent).toBe('Nothing here.')
    }
    expect(await screen.findByText("Nothing here. There's a hint on your Map now.")).toBeTruthy()
  })
})
