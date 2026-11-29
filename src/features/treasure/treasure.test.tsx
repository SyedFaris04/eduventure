import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'

const rpc = vi.hoisted(() => vi.fn(async (_fn: string, args: { p_x: number }) => (args.p_x === 1 ? { data: { gold: 20, xp: 10, leveled_up: false, totals: { xp: 30, level: 1, gold: 40 } }, error: null } : { data: null, error: { message: 'Already opened' } })))
vi.mock('../../services/supabase', () => ({ supabase: { rpc, from: () => ({ select: () => ({ eq: async () => ({ data: [], error: null }) }) }) }, isSupabaseConfigured: true }))
vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))

const { ChestOpener } = await import('./ChestOpener')

describe('opening a treasure chest', () => {
  beforeAll(async () => {
    await initI18n()
    usePlace.setState({ place: 'greenhaven' })
  })
  afterEach(() => {
    rpc.mockClear()
    useGame.setState({ chestReq: null })
  })

  it('asks the server for this island’s chest and shows what it held', async () => {
    const client = new QueryClient()
    const refresh = vi.spyOn(client, 'invalidateQueries')
    render(<QueryClientProvider client={client}><ChestOpener /></QueryClientProvider>)
    act(() => useGame.setState({ chestReq: { x: 1, y: 1, seq: 1 } }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('open_chest', { p_place: 'greenhaven', p_x: 1, p_y: 1 }))
    expect(await screen.findByText(/Treasure! \+20 gold, \+10 XP/)).toBeTruthy()
    expect(refresh).toHaveBeenCalledWith({ queryKey: ['my-chests', 'u', 'greenhaven'] })
  })

  it('a chest already opened says so', async () => {
    render(<QueryClientProvider client={new QueryClient()}><ChestOpener /></QueryClientProvider>)
    act(() => useGame.setState({ chestReq: { x: 2, y: 2, seq: 2 } }))
    expect(await screen.findByText(/already opened/i)).toBeTruthy()
  })
})
