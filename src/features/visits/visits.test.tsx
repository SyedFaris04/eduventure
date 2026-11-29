import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { usePlace } from '../../game/placeStore'
import { useGame } from '../../game/store'

const rpc = vi.hoisted(() =>
  vi.fn(async (fn: string, args?: Record<string, unknown>) => {
    if (fn === 'island_code') return { data: { code: 'K7M2PQ', open: false }, error: null }
    if (fn === 'set_island_visits') return args?.p_open ? { data: null, error: { message: 'Ask a parent to link their account first' } } : { data: { code: 'K7M2PQ', open: false }, error: null }
    if (fn === 'my_island_compliments') return { data: [{ phrase: 'c02', count: 3 }], error: null }
    if (fn === 'visit_island') return args?.p_code === 'NOPE12' ? { data: null, error: { message: 'This island is closed to visitors' } } : { data: { name: 'Aina', items: [{ id: 1, item: 'bush_round', x: 5, y: 5, rot: 0 }] }, error: null }
    if (fn === 'compliment_island') return { data: null, error: null }
    return { data: null, error: null }
  }),
)
vi.mock('../../services/supabase', () => ({ supabase: { rpc }, isSupabaseConfigured: true }))

const { VisitorsPanel } = await import('./VisitorsPanel')
const { VisitBanner } = await import('./VisitBanner')
const { VisitByCode } = await import('./VisitByCode')
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>)

describe('island visits', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => {
    rpc.mockClear()
    usePlace.setState({ visiting: null })
    useGame.setState({ travel: null, jetty: false })
  })

  it('the owner sees their code, the visitor board, and why opening was refused', async () => {
    wrap(<VisitorsPanel />)
    expect(await screen.findByText('K7M2PQ')).toBeTruthy()
    expect(await screen.findByText(/Lovely garden!/)).toBeTruthy()
    expect(screen.getByText('× 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('checkbox', { name: /Let visitors see my island/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/parent/)
  })

  it('a code takes the player to that island by boat; a closed one says so', async () => {
    wrap(<VisitByCode />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Island code' }), { target: { value: 'nope12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Visit' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/closed to visitors/)
    fireEvent.change(screen.getByRole('textbox', { name: 'Island code' }), { target: { value: 'k7m2pq' } })
    fireEvent.click(screen.getByRole('button', { name: 'Visit' }))
    await waitFor(() => expect(useGame.getState().travel).toEqual({ to: 'my_island' }))
    expect(rpc).toHaveBeenLastCalledWith('visit_island', { p_code: 'K7M2PQ' })
    expect(usePlace.getState().visiting).toMatchObject({ code: 'K7M2PQ', name: 'Aina' })
  })

  it('while visiting: a ready-made compliment, and Leave goes back to your own island', async () => {
    usePlace.setState({ visiting: { code: 'K7M2PQ', name: 'Aina', items: [] } })
    wrap(<VisitBanner />)
    expect(screen.getByText("Visiting Aina's island")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Leave a compliment' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cool design!' }))
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('compliment_island', { p_code: 'K7M2PQ', p_phrase: 'c06' }))
    expect(await screen.findByText('Compliment sent!')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(usePlace.getState().visiting).toBeNull()
  })
})
