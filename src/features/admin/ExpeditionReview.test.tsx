import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
const { ExpeditionReview } = await import('./ExpeditionReview')

const version = (who: string) => ({ en: `${who} words`, ms: `${who} kata`, hint_en: `${who} hint`, hint_ms: `${who} petunjuk` })
const clue = (idx: number, status = 'review') => ({
  expedition: 'lost_treasure', idx, place: idx === 1 ? 'greenhaven' : 'science_island', x: 12, y: 30, landmark_kind: 'prop', landmark: 'well',
  subject_id: 'science', objective: `Objective ${idx}`, source: `Source ${idx}`, licence: 'CC BY 4.0', solution: `Solution ${idx}`,
  versions: { under13: version('Child'), teen: version('Teen'), adult: version('Adult') }, status, reviewed_by: null, reviewed_at: null,
})
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ExpeditionReview isAdmin />
    </QueryClientProvider>,
  )
const serve = () =>
  state.rpc.mockImplementation(async (name: string) => (name === 'admin_expedition_clues' ? { data: [1, 2, 3, 4, 5].map((i) => clue(i)), error: null } : { data: null, error: null }))

describe('ExpeditionReview', () => {
  afterEach(() => state.rpc.mockReset())

  it('lists each clue with its answer', async () => {
    serve()
    show()
    const section = await screen.findByRole('region', { name: 'Expedition clues' })
    const items = await within(section).findAllByRole('listitem')
    expect(items).toHaveLength(5)
    const first = within(items[0])
    expect(first.getByText(/Greenhaven/)).toBeInTheDocument()
    expect(first.getByText(/well/)).toBeInTheDocument()
    expect(first.getByText(/Spot 12, 30/)).toBeInTheDocument()
    expect(first.getByText('In review')).toBeInTheDocument()
    for (const who of ['Child', 'Teen', 'Adult']) expect(first.getByText(new RegExp(`${who} words`))).toBeInTheDocument()
    expect(first.getByText(/Solution 1/)).toBeInTheDocument()
    expect(first.getByText(/Source 1/)).toBeInTheDocument()
    expect(state.rpc).toHaveBeenCalledWith('admin_expedition_clues', { p_expedition: 'lost_treasure' })
  })

  it('Publish publishes', async () => {
    serve()
    show()
    const items = await within(await screen.findByRole('region', { name: 'Expedition clues' })).findAllByRole('listitem')
    const calls = () => state.rpc.mock.calls.filter((c) => c[0] === 'admin_expedition_clues').length
    const before = calls()
    fireEvent.click(within(items[0]).getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('admin_publish_clue', { p_expedition: 'lost_treasure', p_idx: 1 }))
    await waitFor(() => expect(calls()).toBeGreaterThan(before))
  })
})
