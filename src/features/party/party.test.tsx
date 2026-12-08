import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import type { MyParty, PartyMember } from './partyApi'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
vi.mock('../../world3d/SnapshotImage', () => ({ Snapshot: () => null }))
const api = vi.hoisted(() => ({
  mine: null as unknown as MyParty,
  rpc: vi.fn(),
}))
vi.mock('../../services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: { rpc: (fn: string, args?: object) => (fn === 'my_party' ? Promise.resolve({ data: api.mine, error: null }) : api.rpc(fn, args)) },
}))

const { PartyInvites } = await import('./PartyInvites')
const { useGame } = await import('../../game/store')
const { usePlace } = await import('../../game/placeStore')
const { PartyBar } = await import('./PartyBar')
const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>)

const member = (m: Partial<PartyMember>): PartyMember => ({ public_id: 'p', name: null, appearance: {} as PartyMember['appearance'], leader: false, online: true, place: 'greenhaven', slot: 0, you: false, ...m })
const threeOfUs = (): MyParty => ({
  party: {
    id: 'party-1',
    can_say: true,
    fight: null,
    members: [
      member({ public_id: 'p-me', name: 'Me', leader: true, you: true }),
      member({ public_id: 'p-hafiz', name: 'Hafiz', place: 'science_island' }),
      member({ public_id: 'p-mei', name: 'Mei', place: null, online: false }),
    ],
    lines: [{ public_id: 'p-hafiz', name: 'Hafiz', line: 'ready', at: new Date().toISOString() }],
  },
  invites: [],
})

describe('the party in the app', () => {
  beforeAll(async () => {
    await initI18n()
  })
  beforeEach(() => {
    api.mine = { party: null, invites: [] }
    api.rpc.mockResolvedValue({ data: null, error: null })
  })
  afterEach(() => vi.clearAllMocks())

  it('an invitation shows Accept and Decline, and accepting calls answer_party_invite', async () => {
    api.mine = { party: null, invites: [{ invite_id: 'i1', from: { public_id: 'p-aina', name: 'Aina' }, expires_at: new Date(Date.now() + 60_000).toISOString() }] }
    wrap(<PartyInvites />)
    const dialog = await screen.findByRole('alertdialog', { name: 'Aina invites you to a party' })
    expect(within(dialog).getByRole('button', { name: 'Decline' })).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('answer_party_invite', { p_invite: 'i1', p_accept: true }))
  })

  it('the bar is hidden without a party, and lists members with the leader, their island and offline', async () => {
    const { unmount } = wrap(<PartyBar />)
    await waitFor(() => expect(api.rpc).not.toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: /Party/ })).toBeNull()
    unmount()
    api.mine = threeOfUs()
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    const panel = await screen.findByRole('dialog', { name: 'Party' })
    const rows = within(panel).getAllByRole('listitem')
    expect(within(rows[0]).getByLabelText('Leader')).toBeTruthy()
    expect(within(rows[1]).getByText('Science Island')).toBeTruthy()
    expect(within(rows[2]).getByText('away')).toBeTruthy()
    expect(within(rows[2]).getByText('offline')).toBeTruthy()
  })

  it('party lines are buttons only when the player may chat; the latest shows', async () => {
    api.mine = threeOfUs()
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    const panel = await screen.findByRole('dialog', { name: 'Party' })
    expect(within(panel).getAllByText('Hafiz: Ready!').length).toBeGreaterThan(0)
    const lines = within(panel).getByRole('group', { name: 'Party lines' })
    expect(within(lines).getAllByRole('button')).toHaveLength(8)
    fireEvent.click(within(lines).getByRole('button', { name: 'Ready!' }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('say_party', { p_line: 'ready' }))
  })

  it('a line that arrives late (a slow poll, or a phone clock that is off) still shows for a moment', async () => {
    api.mine = threeOfUs()
    api.mine.party!.lines = [{ public_id: 'p-hafiz', name: 'Hafiz', line: 'thanks', at: new Date(Date.now() - 12_000).toISOString() }]
    wrap(<PartyBar />)
    expect(await screen.findByRole('status')).toHaveProperty('textContent', 'Hafiz: Thanks!')
  })

  it('no line buttons for a player whose chat is off', async () => {
    api.mine = threeOfUs()
    api.mine.party!.can_say = false
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    const panel = await screen.findByRole('dialog', { name: 'Party' })
    expect(within(panel).queryByRole('group', { name: 'Party lines' })).toBeNull()
  })

  it('Leave calls leave_party', async () => {
    api.mine = threeOfUs()
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Party' })).getByRole('button', { name: 'Leave' }))
    await waitFor(() => expect(api.rpc).toHaveBeenCalledWith('leave_party', undefined))
  })

  it('server errors show their translated text', async () => {
    api.mine = threeOfUs()
    api.rpc.mockResolvedValue({ data: null, error: { message: 'Too fast' } })
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    const panel = await screen.findByRole('dialog', { name: 'Party' })
    fireEvent.click(within(within(panel).getByRole('group', { name: 'Party lines' })).getByRole('button', { name: 'Thanks!' }))
    expect(await within(panel).findByText('Wait a moment before the next line.')).toBeTruthy()
  })

  it("Go to leader sails to the leader's island", async () => {
    usePlace.setState({ place: 'greenhaven' })
    api.mine = threeOfUs()
    const [me, hafiz] = api.mine.party!.members
    me.leader = false
    hafiz.leader = true
    hafiz.name = 'Aina'
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Party' })).getByRole('button', { name: 'Go to leader' }))
    expect(useGame.getState().travel).toEqual({ to: 'science_island' })
    useGame.setState({ travel: null })
  })

  it("Go to leader: disabled where the leader can't be followed or during a battle, and not shown to the leader", async () => {
    usePlace.setState({ place: 'greenhaven' })
    api.mine = threeOfUs()
    const [me, hafiz] = api.mine.party!.members
    me.leader = false
    Object.assign(hafiz, { leader: true, name: 'Aina', place: null })
    const { unmount } = wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    let panel = await screen.findByRole('dialog', { name: 'Party' })
    expect((within(panel).getByRole('button', { name: 'Go to leader' }) as HTMLButtonElement).disabled).toBe(true)
    expect(within(panel).getByText("Aina is somewhere you can't follow")).toBeTruthy()
    unmount()

    hafiz.place = 'science_island'
    useGame.setState({ battle: {} as never })
    const second = wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    panel = await screen.findByRole('dialog', { name: 'Party' })
    expect((within(panel).getByRole('button', { name: 'Go to leader' }) as HTMLButtonElement).disabled).toBe(true)
    useGame.setState({ battle: null })
    second.unmount()

    api.mine = threeOfUs()
    wrap(<PartyBar />)
    fireEvent.click(await screen.findByRole('button', { name: 'Party (3)' }))
    panel = await screen.findByRole('dialog', { name: 'Party' })
    expect(within(panel).queryByRole('button', { name: 'Go to leader' })).toBeNull()
  })
})
