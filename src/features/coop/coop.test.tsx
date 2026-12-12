import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import type { MyParty, PartyMember } from '../party/partyApi'
import type { CoopState } from './coopApi'
import type { PublicQuestion } from '../battle/questionSchema'
import { MIN_READ_MS } from '../battle/BattlePanel'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
vi.mock('../character/useCharacter', () => ({ useProgression: () => ({ data: { xp: 9999, level: 9, gold: 0 }, isError: false }) }))
vi.mock('../battle/BattlePanel', async (orig) => ({ ...(await orig<object>()), useProgressRefresh: () => ({ setTotals: () => undefined, refreshAll: async () => undefined }) }))
vi.mock('../../world3d/SnapshotImage', () => ({ Snapshot: () => null }))
const api = vi.hoisted(() => ({
  mine: null as unknown as MyParty,
  state: null as unknown as CoopState,
  stateError: null as string | null,
  stateCalls: 0,
  rpc: vi.fn(),
}))
vi.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    rpc: (fn: string, args?: object) => {
      if (fn === 'my_party') return Promise.resolve({ data: api.mine, error: null })
      if (fn === 'coop_state') {
        api.stateCalls++
        return Promise.resolve(api.stateError ? { data: null, error: { message: api.stateError } } : { data: api.state, error: null })
      }
      return api.rpc(fn, args)
    },
  },
}))

const { BossPanel } = await import('../battle/BossPanel')
const { CoopJoinPrompt } = await import('./CoopJoinPrompt')
const { CoopPanel } = await import('./CoopPanel')
const { CoopResume } = await import('./CoopResume')
const { useGame } = await import('../../game/store')
const { usePlace } = await import('../../game/placeStore')

const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>)
const member = (m: Partial<PartyMember>): PartyMember => ({ public_id: 'p', name: null, appearance: {} as PartyMember['appearance'], leader: false, online: true, place: 'mathematics_mountains', slot: 0, you: false, ...m })
const party = ({ iLead = true, ainaAt = 'mathematics_mountains', fight = null }: { iLead?: boolean; ainaAt?: string; fight?: NonNullable<MyParty['party']>['fight'] } = {}): MyParty => ({
  party: {
    id: 'party-1',
    can_say: true,
    fight,
    members: [member({ public_id: 'p-me', name: 'Me', leader: iLead, you: true }), member({ public_id: 'p-aina', name: 'Aina', leader: !iLead, place: ainaAt })],
    lines: [],
  },
  invites: [],
})
const question = { id: 'q1', type: 'mcq', prompt: 'What is 2 + 2?', options: [{ id: 'a', text: '4' }, { id: 'b', text: '5' }], unit: null, difficulty: 1, subject: 'mathematics', status: 'published' } as PublicQuestion
const fighter = (f: Partial<CoopState['fighters'][number]>): CoopState['fighters'][number] => ({ public_id: 'p', name: null, appearance: {} as never, hearts: 3, right: 0, status: 'in', leader: false, you: false, ...f })
const you = (y: Partial<NonNullable<CoopState['you']>> = {}): NonNullable<CoopState['you']> => ({
  run_id: 'r1', hearts: 3, right: 1, status: 'active', helpers: { second_chance_left: false, fifty_used: false, hidden: [] }, question, reward: null, won: false, ...y,
})
const state = (s: Partial<CoopState> = {}): CoopState => ({
  fight_id: 'f1', boss_id: 'abacus_titan', status: 'active', forming_until: new Date(Date.now() + 20_000).toISOString(), nobody_joined: false,
  round: 1, rounds: 4, need: 6, progress: 2,
  fighters: [fighter({ public_id: 'p-me', name: 'Me', leader: true, you: true, right: 1 }), fighter({ public_id: 'p-hafiz', name: 'Hafiz', hearts: 2, right: 2 }), fighter({ public_id: 'p-mei', name: 'Mei', hearts: 0, status: 'out' })],
  feed: [{ public_id: 'p-hafiz', name: 'Hafiz', kind: 'hit', emote: null, at: new Date().toISOString() }],
  you: you(),
  ...s,
})

describe('fighting a boss together', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.mine = party()
    api.state = state()
    api.stateCalls = 0
    api.stateError = null
    api.rpc.mockResolvedValue({ data: null, error: null })
    usePlace.setState({ place: 'mathematics_mountains', visiting: null })
    useGame.setState({ boss: null, coop: null, battle: null })
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('the leader with a friend on the island chooses; alone sees the solo fight', async () => {
    api.rpc.mockImplementation(async (fn: string) => ({ data: fn === 'start_coop' ? state({ status: 'forming' }) : null, error: null }))
    useGame.setState({ boss: 'abacus_titan' })
    wrap(<BossPanel />)
    expect(await screen.findByRole('button', { name: 'Fight alone' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Fight together' }))
    await waitFor(() => expect(useGame.getState()).toMatchObject({ coop: 'f1', boss: null }))
    expect(api.rpc).toHaveBeenCalledWith('start_coop', { p_boss: 'abacus_titan' })
    cleanup()

    api.mine = party({ ainaAt: 'greenhaven' })
    useGame.setState({ boss: 'abacus_titan', coop: null })
    wrap(<BossPanel />)
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('start_boss', { p_boss: 'abacus_titan' }))
    expect(screen.queryByRole('button', { name: 'Fight together' })).toBeNull()
  })

  it('the choice is made once: a party poll during a solo fight does not replace it', async () => {
    api.mine = party({ ainaAt: 'greenhaven' })
    useGame.setState({ boss: 'abacus_titan' })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={qc}><MemoryRouter><BossPanel /></MemoryRouter></QueryClientProvider>)
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('start_boss', { p_boss: 'abacus_titan' }))
    api.mine = party() // Aina arrives on the boss's island
    await act(() => qc.invalidateQueries())
    await act(() => new Promise((r) => setTimeout(r, 50)))
    expect(screen.queryByRole('button', { name: 'Fight together' })).toBeNull()
  })

  it('members get a join prompt, not during a battle', async () => {
    api.mine = party({ iLead: false, fight: { id: 'f1', boss_id: 'abacus_titan', status: 'forming', forming_until: new Date(Date.now() + 20_000).toISOString(), joined: false, leader: false } })
    api.rpc.mockImplementation(async (fn: string) => ({ data: fn === 'join_coop' ? state({ status: 'forming' }) : null, error: null }))
    useGame.setState({ battle: {} as never })
    wrap(<CoopJoinPrompt />)
    await act(() => new Promise((r) => setTimeout(r, 50)))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    act(() => useGame.setState({ battle: null }))
    const prompt = await screen.findByRole('alertdialog', { name: 'Aina is fighting the Abacus Titan' })
    fireEvent.click(within(prompt).getByRole('button', { name: 'Join' }))
    await waitFor(() => expect(useGame.getState().coop).toBe('f1'))
    expect(api.rpc).toHaveBeenCalledWith('join_coop', { p_fight: 'f1' })
  })

  it('forming: the leader starts or cancels; nobody joined offers the solo fight', async () => {
    useGame.setState({ coop: 'f1' })
    api.state = state({ status: 'forming', fighters: [fighter({ public_id: 'p-me', name: 'Me', leader: true, you: true })], you: you({ question: null }) })
    wrap(<CoopPanel />)
    expect((await screen.findByRole('button', { name: 'Start' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy()
    cleanup()

    api.state = state({ status: 'forming', fighters: [fighter({ public_id: 'p-me', name: 'Me', leader: true, you: true }), fighter({ public_id: 'p-aina', name: 'Aina' })], you: you({ question: null }) })
    wrap(<CoopPanel />)
    const start = await screen.findByRole('button', { name: 'Start' })
    await waitFor(() => expect((start as HTMLButtonElement).disabled).toBe(false))
    expect(screen.getByText('Aina')).toBeTruthy()
    fireEvent.click(start)
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('begin_coop', { p_fight: 'f1' }))
    cleanup()

    api.state = state({ status: 'cancelled', nobody_joined: true, fighters: [], feed: [], you: null })
    wrap(<CoopPanel />)
    expect(await screen.findByText('Nobody joined')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Fight alone' }))
    expect(useGame.getState()).toMatchObject({ coop: null, boss: 'abacus_titan' })
  })

  it('the fight shows the shared health, every fighter and the feed', async () => {
    useGame.setState({ coop: 'f1' })
    api.rpc.mockImplementation(async (fn: string) => ({ data: fn === 'answer_coop' ? { correct: true, correct_answer: 'a', explanation: '', wrong_reason: null, missions_completed: [], second_chance: false, totals: { xp: 1, level: 1, gold: 1 }, reward: null, state: state({ progress: 3 }) } : null, error: null }))
    // Timed from before the render: the panel's reading pause starts when the question shows, never earlier.
    const shown = Date.now()
    wrap(<CoopPanel />)
    expect(await screen.findByLabelText('Boss health: 4 of 6')).toBeTruthy()
    const team = screen.getByRole('list', { name: 'Team' })
    const rows = within(team).getAllByRole('listitem')
    expect(within(rows[1]).getByText('Hafiz')).toBeTruthy()
    expect(within(rows[1]).getByLabelText('2 hearts left')).toBeTruthy()
    expect(within(rows[1]).getByText('2 right')).toBeTruthy()
    expect(within(rows[2]).getByText('out')).toBeTruthy()
    expect(screen.getByText('Hafiz hit the boss!')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /4/ }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('answer_coop', { p_fight: 'f1', p_answer: { choice: 'a' } }), { timeout: 3000 })
    expect(Date.now() - shown).toBeGreaterThanOrEqual(MIN_READ_MS)
  })

  it('after the fight: your share, or why not', async () => {
    useGame.setState({ coop: 'f1' })
    api.state = state({ status: 'won', you: you({ status: 'won', won: true, question: null, reward: { xp: 94, gold: 50, share: 0.625, already_today: false, leveled_up: false } }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText('+94 XP')).toBeTruthy()
    expect(screen.getByText('+50 gold')).toBeTruthy()
    cleanup()
    api.state = state({ status: 'won', you: you({ status: 'lost', won: false, question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText('You needed 3 right answers to share the win')).toBeTruthy()
    cleanup()
    api.state = state({ status: 'lost', you: you({ status: 'lost', question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText('Your team lost this time')).toBeTruthy()
    cleanup()
    api.state = state({ status: 'abandoned', you: you({ status: 'fled', question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText('The fight ended because nobody was playing')).toBeTruthy()
  })

  it('a member whose forming fight is called off is told so, and the polling stops', async () => {
    useGame.setState({ coop: 'f1' })
    api.state = state({ status: 'forming', fighters: [fighter({ public_id: 'p-aina', name: 'Aina', leader: true }), fighter({ public_id: 'p-me', name: 'Me', you: true })], you: you({ question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText('Waiting for Aina to start the fight.')).toBeTruthy()
    api.stateError = 'Fight not found' // the leader cancelled or left: every run is gone
    expect(await screen.findByText('The team fight was called off.', {}, { timeout: 3000 })).toBeTruthy()
    expect(screen.queryByText('Waiting for Aina to start the fight.')).toBeNull()
    const calls = api.stateCalls
    await act(() => new Promise((r) => setTimeout(r, 2500)))
    expect(api.stateCalls).toBe(calls)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(useGame.getState().coop).toBeNull()
  })

  it('a right answer that lands just after the final hit shows the win, not an error', async () => {
    useGame.setState({ coop: 'f1' })
    api.rpc.mockImplementation(async (fn: string) => (fn === 'answer_coop' ? { data: null, error: { message: 'This fight has ended' } } : { data: null, error: null }))
    wrap(<CoopPanel />)
    fireEvent.click(await screen.findByRole('button', { name: /4/ }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('answer_coop', expect.anything()), { timeout: 3000 })
    await act(() => new Promise((r) => setTimeout(r, 50)))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('out of the fight: out of hearts, or out for being away (hearts left)', async () => {
    useGame.setState({ coop: 'f1' })
    api.state = state({ you: you({ status: 'out', hearts: 0, question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText("You're out of hearts. Cheer your team on!")).toBeTruthy()
    cleanup()
    api.state = state({ you: you({ status: 'out', hearts: 3, question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText("You're out of this fight. Cheer your team on!")).toBeTruthy()
  })

  it("Fight alone after nobody joined goes straight to the solo fight, even with the party still there", async () => {
    useGame.setState({ coop: 'f1', boss: null })
    api.state = state({ status: 'cancelled', nobody_joined: true, fighters: [], feed: [], you: null })
    wrap(
      <>
        <CoopPanel />
        <BossPanel />
      </>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Fight alone' }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('start_boss', { p_boss: 'abacus_titan' }))
    expect(screen.queryByRole('button', { name: 'Fight together' })).toBeNull()
  })

  it("the level-up shows when a teammate's answer won the fight", async () => {
    useGame.setState({ coop: 'f1' })
    api.state = state({ status: 'won', you: you({ status: 'won', won: true, question: null, reward: { xp: 150, gold: 80, share: 1, already_today: false, leveled_up: true } }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText('Level up! You are now level 9.')).toBeTruthy()
  })

  it("no join prompt until the server knows the player is on the boss's island", async () => {
    api.mine = party({ iLead: false, fight: { id: 'f7', boss_id: 'abacus_titan', status: 'forming', forming_until: new Date(Date.now() + 20_000).toISOString(), joined: false, leader: false } })
    api.mine.party!.members[0] = { ...api.mine.party!.members[0], place: 'greenhaven' } // still sailing, by the server's last poll
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={qc}><MemoryRouter><CoopJoinPrompt /></MemoryRouter></QueryClientProvider>)
    await waitFor(() => expect(qc.getQueryState(['party', 'u'])?.status).toBe('success'))
    await act(() => new Promise((r) => setTimeout(r, 50)))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    const p = api.mine.party!
    api.mine = { ...api.mine, party: { ...p, members: [{ ...p.members[0], place: 'mathematics_mountains' }, ...p.members.slice(1)] } } // the next poll has arrived
    await act(() => qc.invalidateQueries())
    expect(await screen.findByRole('alertdialog', { name: 'Aina is fighting the Abacus Titan' })).toBeTruthy()
  })

  it('a phone that slept comes back to an ended fight', async () => {
    api.mine = party({ fight: null })
    useGame.setState({ coop: 'f1' })
    api.state = state({ status: 'lost', you: you({ status: 'lost', hearts: 2, question: null }) })
    wrap(
      <>
        <CoopResume />
        <CoopPanel />
      </>,
    )
    expect(await screen.findByText('Your team lost this time')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /4/ })).toBeNull()
    await act(() => new Promise((r) => setTimeout(r, 2500)))
    expect(api.stateCalls).toBeLessThanOrEqual(2)
    expect(useGame.getState().coop).toBe('f1')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(useGame.getState().coop).toBeNull()
  })

  it('emotes work in the fight, also when out', async () => {
    useGame.setState({ coop: 'f1' })
    api.state = state({ you: you({ status: 'out', hearts: 0, question: null }) })
    wrap(<CoopPanel />)
    expect(await screen.findByText("You're out of hearts. Cheer your team on!")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Emotes' }))
    const group = screen.getByRole('group', { name: 'Emotes' })
    expect(within(group).getAllByRole('button')).toHaveLength(6)
    fireEvent.click(within(group).getByText('👋'))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('coop_emote', { p_fight: 'f1', p_emote: 'wave' }))
  })

  it("an active fight I'm in reopens by itself", async () => {
    // A fight id of its own: fights the player closed (earlier tests) never reopen by themselves.
    api.mine = party({ iLead: false, fight: { id: 'f9', boss_id: 'abacus_titan', status: 'active', forming_until: new Date().toISOString(), joined: true, leader: false } })
    wrap(<CoopResume />)
    await waitFor(() => expect(useGame.getState().coop).toBe('f9'))
  })

  it('Leave fight asks first', async () => {
    useGame.setState({ coop: 'f1' })
    wrap(<CoopPanel />)
    fireEvent.click(await screen.findByRole('button', { name: 'Leave fight' }))
    expect(api.rpc).not.toHaveBeenCalledWith('leave_coop', expect.anything())
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('leave_coop', { p_fight: 'f1' }))
  })
})
