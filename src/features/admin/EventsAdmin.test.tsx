import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { AdminEvent } from './eventForm'

const state = vi.hoisted(() => ({ events: [] as unknown[], rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))
vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'admin' } } }) }))

const { EventsAdmin } = await import('./EventsAdmin')
const show = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><EventsAdmin /></QueryClientProvider>)

const event = (over: Partial<AdminEvent>): AdminEvent => ({
  id: 'x', kind: 'challenge', festival_kind: null, name_en: 'X', name_ms: 'X', description_en: 'x', description_ms: 'x',
  starts_at: '2026-12-13T16:00:00+00:00', ends_at: '2026-12-20T16:00:00+00:00', published_at: null, ended_early_at: null, status: 'draft',
  min_level: 1, max_level: null, age_bands: ['under13', 'teen', 'adult'], reward_xp: 100, reward_gold: 50, reward_item: 'leaf_crown', test_only: false,
  objectives: [{ idx: 1, kind: 'answer_correct', subject_id: null, topic: null, island_id: null, target: 10 }], preview: false, expedition: null,
  ...over,
})
const festival = event({ id: 'year_end_2026', kind: 'festival', festival_kind: 'school_holiday', name_en: null, name_ms: null, description_en: null, description_ms: null,
  starts_at: '2026-12-04T16:00:00+00:00', ends_at: '2027-01-03T16:00:00+00:00', published_at: '2026-12-07T00:00:00+00:00', status: 'live', objectives: [], reward_xp: 0, reward_gold: 0, reward_item: null })
const draft = event({ id: 'fractions', name_en: 'Fractions Week' })
const live = event({ id: 'live_week', name_en: 'Live Week', status: 'live', published_at: '2026-12-01T00:00:00+00:00' })
const testOnly = event({ id: 'test_ev_1', name_en: 'Test thing', status: 'ended', test_only: true, published_at: '2026-12-01T00:00:00+00:00' })

function serve() {
  state.events = [festival, draft, live, testOnly]
  state.rpc.mockImplementation(async (name: string) => {
    if (name === 'admin_events') return { data: state.events, error: null }
    if (name === 'quest_catalog') return { data: [{ subject: 'mathematics', topic: 'Fractions', questions: 30 }], error: null }
    return { data: {}, error: null }
  })
}
const row = (name: string) => screen.getByRole('listitem', { name })

describe('EventsAdmin', () => {
  afterEach(() => state.rpc.mockReset())

  it('lists events with their status; test events only when asked', async () => {
    serve()
    show()
    expect(within(await screen.findByRole('listitem', { name: 'Fractions Week' })).getByText('Draft')).toBeInTheDocument()
    expect(within(row('Live Week')).getByText('Live')).toBeInTheDocument()
    expect(within(row('Festival: year_end_2026')).getByText('Live')).toBeInTheDocument()
    expect(screen.queryByRole('listitem', { name: 'Test thing' })).toBeNull()
    fireEvent.click(screen.getByLabelText('Show test events'))
    expect(within(row('Test thing')).getByText('Ended')).toBeInTheDocument()
  })

  it('saving sends the payload', async () => {
    serve()
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'New event' }))
    const form = screen.getByRole('form', { name: 'Event form' })
    const type = (label: string, value: string) => fireEvent.change(within(form).getByLabelText(label), { target: { value } })
    type('Name (English)', 'Fractions Week')
    type('Name (Malay)', 'Minggu Pecahan')
    type('Description (English)', 'A week of fractions.')
    type('Description (Malay)', 'Seminggu pecahan.')
    type('Starts (Malaysia time)', '2026-12-14T00:00')
    type('Ends (Malaysia time)', '2026-12-21T00:00')
    type('XP', '100')
    fireEvent.click(within(form).getByRole('button', { name: 'Save draft' }))
    await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('admin_save_event', expect.anything()))
    const p = state.rpc.mock.calls.find((c) => c[0] === 'admin_save_event')![1].p
    expect(p).toMatchObject({
      name_en: 'Fractions Week', name_ms: 'Minggu Pecahan', starts_at: '2026-12-13T16:00:00.000Z', ends_at: '2026-12-20T16:00:00.000Z', reward_xp: 100,
      objectives: [{ kind: 'answer_correct', subject_id: null, topic: null, island_id: null, target: 10 }],
    })
    expect(p.id).toMatch(/^fractions_week_/)
  })

  it('each field is named by its label alone', async () => {
    serve()
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'New event' }))
    const form = screen.getByRole('form', { name: 'Event form' })
    expect(within(form).getByRole('combobox', { name: 'Activity' })).toHaveValue('answer_correct')
    expect(within(form).getByRole('spinbutton', { name: 'Target' })).toHaveValue(10)
    expect(within(form).getByRole('combobox', { name: 'Item' })).toHaveValue('')
  })

  it("a live event's goals are read-only", async () => {
    serve()
    show()
    fireEvent.click(within(await screen.findByRole('listitem', { name: 'Live Week' })).getByRole('button', { name: 'Edit' }))
    const form = screen.getByRole('form', { name: 'Event form' })
    expect(within(form).getByLabelText('Target')).toBeDisabled()
    expect(within(form).getByLabelText('XP')).toBeDisabled()
    expect(within(form).getByLabelText('Starts (Malaysia time)')).toBeDisabled()
    expect(within(form).getByLabelText('Ends (Malaysia time)')).toBeEnabled()
  })

  it('a festival shows only its dates', async () => {
    serve()
    show()
    fireEvent.click(within(await screen.findByRole('listitem', { name: 'Festival: year_end_2026' })).getByRole('button', { name: 'Edit' }))
    const form = screen.getByRole('form', { name: 'Event form' })
    expect(within(form).queryByLabelText('Name (English)')).toBeNull()
    expect(within(form).queryByLabelText('Target')).toBeNull()
    expect(within(form).getByLabelText('First day')).toHaveValue('2026-12-05')
    expect(within(form).getByLabelText('Last day')).toHaveValue('2027-01-03')
  })

  it('an expedition shows its dates, levels and age groups only', async () => {
    serve()
    state.events.push(event({ id: 'lost_treasure_2026', kind: 'expedition', expedition: 'lost_treasure', name_en: 'Lost Treasure Expedition', objectives: [], reward_xp: 0, reward_gold: 0, reward_item: null }))
    show()
    fireEvent.click(within(await screen.findByRole('listitem', { name: 'Expedition: Lost Treasure Expedition' })).getByRole('button', { name: 'Edit' }))
    const form = screen.getByRole('form', { name: 'Event form' })
    expect(within(form).getByLabelText('Starts (Malaysia time)')).toBeInTheDocument()
    expect(within(form).getByLabelText('Lowest level')).toBeInTheDocument()
    expect(within(form).queryByLabelText('Name (English)')).toBeNull()
    expect(within(form).queryByLabelText('Target')).toBeNull()
    expect(within(form).queryByLabelText('XP')).toBeNull()
  })

  it("an expedition's report counts each age group", async () => {
    serve()
    state.events.push(event({ id: 'lost_treasure_2026', kind: 'expedition', expedition: 'lost_treasure', name_en: 'Lost Treasure Expedition', status: 'live', published_at: '2026-12-01T00:00:00+00:00', objectives: [] }))
    const base = state.rpc.getMockImplementation()!
    state.rpc.mockImplementation(async (name: string, args: unknown) =>
      name === 'admin_event_report'
        ? { data: { bands: [{ band: 'under13', started: 4, finished: 1, returned: 2 }, { band: 'teen', started: 0, finished: 0, returned: 0 }, { band: 'adult', started: 3, finished: 3, returned: 1 }] }, error: null }
        : base(name, args),
    )
    show()
    fireEvent.click(within(await screen.findByRole('listitem', { name: 'Expedition: Lost Treasure Expedition' })).getByRole('button', { name: 'Report' }))
    const table = await screen.findByRole('table', { name: 'Expedition report' })
    expect(within(table).getByRole('columnheader', { name: 'Came back' })).toBeInTheDocument()
    expect(within(within(table).getByRole('row', { name: /Under 13/ })).getAllByRole('cell').map((c) => c.textContent)).toEqual(['Under 13', '4', '1', '2'])
  })

  it('a previewed event always offers Stop preview, even once ended or when it is a test event', async () => {
    serve()
    state.events.push(event({ id: 'old_preview', name_en: 'Old preview', status: 'ended', test_only: true, published_at: '2026-12-01T00:00:00+00:00', preview: true }))
    show()
    expect(within(await screen.findByRole('listitem', { name: 'Old preview' })).getByRole('button', { name: 'Stop preview' })).toBeInTheDocument()
  })

  it('Delete only on drafts', async () => {
    serve()
    show()
    expect(within(await screen.findByRole('listitem', { name: 'Fractions Week' })).getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(within(row('Live Week')).queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(within(row('Festival: year_end_2026')).queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(within(row('Live Week')).getByRole('button', { name: 'End now' })).toBeInTheDocument()
    expect(within(row('Fractions Week')).getByRole('button', { name: 'Schedule' })).toBeInTheDocument()
  })
})
