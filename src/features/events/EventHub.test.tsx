import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import i18n from 'i18next'
import { initI18n } from '../../i18n'
import type { GameEvent, MyEvents } from './eventsApi'

const state = vi.hoisted(() => ({ events: { live: [], upcoming: [], past: [] } as unknown as MyEvents, rpc: vi.fn() }))
vi.mock('../../services/supabase', () => ({ supabase: { rpc: state.rpc } }))

const { EventHub } = await import('./EventHub')
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><EventHub uid="u" /></MemoryRouter>
    </QueryClientProvider>,
  )

const challenge = (over: Partial<GameEvent> = {}): GameEvent => ({
  id: 'fractions', kind: 'challenge', name: 'Fractions Week', description: 'A week of fractions.',
  starts_at: '2026-12-13T16:00:00Z', ends_at: '2026-12-20T16:00:00Z', status: 'live',
  objectives: [
    { idx: 1, kind: 'answer_topic', subject: 'mathematics', topic: 'Fractions', island: null, target: 2, progress: 1 },
    { idx: 2, kind: 'lesson', subject: null, topic: null, island: null, target: 1, progress: 0 },
  ],
  reward: { xp: 100, gold: 50, item: 'leaf_crown' }, complete: false, claimed: false, can_claim: false, preview: false,
  ...over,
})

describe('EventHub', () => {
  beforeAll(async () => {
    await initI18n()
    await i18n.changeLanguage('en')
  })
  afterEach(() => {
    state.events = { live: [], upcoming: [], past: [] }
    state.rpc.mockReset()
  })
  const serve = () =>
    state.rpc.mockImplementation(async (name: string) => (name === 'my_events' ? { data: state.events, error: null } : { data: null, error: null }))

  it("asks the server for the event names in the player's language", async () => {
    serve()
    await i18n.changeLanguage('ms')
    try {
      show()
      await waitFor(() => expect(state.rpc).toHaveBeenCalledWith('my_events', { p_lang: 'ms' }))
    } finally {
      await i18n.changeLanguage('en')
    }
  })

  it('shows an expedition with its fragments and Continue', async () => {
    const expedition = (over: Partial<GameEvent>): GameEvent => ({
      id: 'lt', kind: 'expedition', name: 'Lost Treasure Expedition', description: 'Find the five fragments.',
      starts_at: '2026-12-20T16:00:00Z', ends_at: '2027-01-03T16:00:00Z', status: 'live', preview: false,
      found: 2, total: 5, complete: false, vault_opened: false, ...over,
    })
    state.events = { live: [expedition({})], upcoming: [], past: [expedition({ id: 'old', status: 'ended', found: 3 })] }
    serve()
    show()
    expect(await screen.findByText('Fragments 2 / 5')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Continue' }).getAttribute('href')).toBe('/world')
    expect(screen.getByText('3 of 5 fragments')).toBeTruthy()
  })

  it('shows live, upcoming and past events, with goals and progress', async () => {
    state.events = {
      live: [challenge()],
      upcoming: [challenge({ id: 'later', name: 'Science Sprint', status: 'upcoming', starts_at: '2027-01-04T16:00:00Z' })],
      past: [challenge({ id: 'old', name: 'Island Week', status: 'ended', complete: true })],
    }
    serve()
    show()
    const live = await screen.findByRole('region', { name: 'On now' })
    expect(within(live).getByText('Fractions Week')).toBeInTheDocument()
    expect(within(live).getByText('Answer 2 Fractions questions correctly')).toBeInTheDocument()
    expect(within(live).getByText('Finish 1 lessons')).toBeInTheDocument()
    expect(within(live).getByText('1 / 2')).toBeInTheDocument()
    expect(within(live).getByText('0 / 1')).toBeInTheDocument()
    expect(within(live).getByText(/Until (20 Dec|Dec 20)/)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Coming up' })).getByText('Science Sprint')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Coming up' })).getByText(/Starts (5 Jan|Jan 5)/)).toBeInTheDocument()
    const past = screen.getByRole('region', { name: 'Past events' })
    expect(within(past).getByText('Island Week')).toBeInTheDocument()
    expect(within(past).getByText('Finished')).toBeInTheDocument()
  })

  it('Claim pays and then says Reward claimed', async () => {
    state.events = { live: [challenge({ complete: true, can_claim: true, objectives: [] })], upcoming: [], past: [] }
    serve()
    state.rpc.mockImplementation(async (name: string) => {
      if (name === 'claim_event_reward') {
        state.events = { live: [challenge({ complete: true, claimed: true, objectives: [] })], upcoming: [], past: [] }
        return { data: { xp: 100, gold: 50, item: 'leaf_crown' }, error: null }
      }
      return { data: state.events, error: null }
    })
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Claim reward' }))
    expect(await screen.findByText('Reward claimed')).toBeInTheDocument()
    expect(state.rpc).toHaveBeenCalledWith('claim_event_reward', { p_event: 'fractions' })
    expect(screen.queryByRole('button', { name: 'Claim reward' })).toBeNull()
  })

  it("no Claim button when it can't be claimed", async () => {
    state.events = {
      live: [challenge()],
      upcoming: [],
      past: [challenge({ id: 'old', name: 'Island Week', status: 'ended', complete: true, can_claim: false })],
    }
    serve()
    show()
    await screen.findByText('Island Week')
    expect(screen.queryByRole('button', { name: 'Claim reward' })).toBeNull()
  })

  it('a festival links to its missions and stall', async () => {
    state.events = {
      live: [{ id: 'year_end_2026', kind: 'festival', festival_kind: 'school_holiday', starts_at: '2026-12-04T16:00:00Z', ends_at: '2027-01-03T16:00:00Z', status: 'live', preview: false }],
      upcoming: [],
      past: [],
    }
    serve()
    show()
    expect(await screen.findByText('School holiday')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Festival missions' })).toHaveAttribute('href', '/journal?tab=missions')
    expect(screen.getByRole('link', { name: 'Festival stall' })).toHaveAttribute('href', '/shop?section=festival')
    expect(screen.getByText(/Until (3 Jan|Jan 3)/)).toBeInTheDocument()
  })

  const classChallenge = (over: Partial<GameEvent> = {}): GameEvent =>
    challenge({ id: 'class_abc', kind: 'class', class_name: '5 Bestari', name: 'Class challenge', description: 'A challenge from your teacher.',
      objectives: [{ idx: 1, kind: 'answer_subject', subject: 'science', topic: null, island: null, target: 15, progress: 4, mine: 4 }], reward: { xp: 100, gold: 50, item: null }, ...over })

  it("a class challenge: everyone's own goal, titled with the class", async () => {
    state.events = { live: [classChallenge()], upcoming: [], past: [] }
    serve()
    show()
    const card = (await screen.findByRole('heading', { name: 'Class challenge · 5 Bestari' })).closest('article')!
    expect(within(card).getByText('Answer 15 Science questions correctly')).toBeTruthy()
    expect(within(card).getByText('4 / 15')).toBeTruthy()
  })

  it("a finished class challenge the player can't claim (class closed, or they left it) says why", async () => {
    state.events = { live: [], upcoming: [], past: [classChallenge({ status: 'ended', complete: true, can_claim: false, left_class: true })] }
    serve()
    show()
    const card = (await screen.findByRole('heading', { name: 'Class challenge · 5 Bestari' })).closest('article')!
    expect(within(card).getByText('Finished')).toBeTruthy()
    expect(within(card).queryByRole('button', { name: 'Claim reward' })).toBeNull()
    expect(within(card).getByText(/no longer in this class/)).toBeTruthy()
  })

  it("a class goal: the class's total, how many have helped, and the player's own share, with no names", async () => {
    state.events = {
      live: [classChallenge({ objectives: [{ idx: 1, kind: 'answer_subject', subject: 'science', topic: null, island: null, target: 20, progress: 7, shared: true, mine: 2, helpers: 4 }] })],
      upcoming: [],
      past: [],
    }
    serve()
    show()
    const card = (await screen.findByRole('heading', { name: 'Class challenge · 5 Bestari' })).closest('article')!
    expect(within(card).getByText('Your class: 7 of 20')).toBeTruthy()
    expect(within(card).getByText('Players who have helped: 4')).toBeTruthy()
    expect(within(card).getByText('Your right answers: 2 (3 to share the reward)')).toBeTruthy()
  })

  it('a second class reward in a week says when it can be claimed, with no Claim button', async () => {
    state.events = { live: [classChallenge({ complete: true, can_claim: false, claim_after: '2026-12-15T04:00:00Z' })], upcoming: [], past: [] }
    serve()
    show()
    expect(await screen.findByText(/One class reward a week: claim this one from/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Claim' })).toBeNull()
  })

  it("a finished class challenge whose claim window closes before the weekly cap lifts says this week's class reward is had", async () => {
    state.events = { live: [classChallenge({ complete: true, can_claim: false, capped_out: true })], upcoming: [], past: [] }
    serve()
    show()
    expect(await screen.findByText("You've had this week's class reward.")).toBeTruthy()
    expect(screen.queryByText(/claim this one from/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Claim' })).toBeNull()
  })

  it('the empty state', async () => {
    serve()
    show()
    expect(await screen.findByText('No events right now. Check back soon.')).toBeInTheDocument()
  })

  it('a preview is labelled', async () => {
    state.events = { live: [challenge({ preview: true })], upcoming: [], past: [] }
    serve()
    show()
    expect(await screen.findByText('Preview (only you can see this)')).toBeInTheDocument()
  })
})
