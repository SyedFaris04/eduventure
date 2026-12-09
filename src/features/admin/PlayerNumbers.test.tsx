import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stats = vi.hoisted(() => ({
  current: {
    since: '2026-12-05',
    totals: { players: 3, questions: 40 },
    return: { day1: { players: 2, returned: 1 }, day7: { players: 0, returned: 0 } },
    variety: { players: 2, average: 1.5 },
    coop: { started: 4, won: 3, lost: 1, abandoned: 0, right_per_fighter: 6.5 },
    class_challenges: { started: 3, claimed: 5 },
    days: [
      { day: '2026-12-06', new: 2, active: 3, questions: 30, correct: 24, first_wins: 2, first_quests: 1, followed: 2, returned_weak: 1, missions_given: 6, missions_done: 4 },
      { day: '2026-12-05', new: 1, active: 1, questions: 10, correct: 5, first_wins: 1, first_quests: 0, followed: 0, returned_weak: 0, missions_given: 3, missions_done: 0 },
    ],
  },
}))
const rpc = vi.hoisted(() => vi.fn(async (fn: string) => ({ data: fn === 'admin_stats' ? stats.current : null, error: null })))
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))

const { PlayerNumbers } = await import('./PlayerNumbers')
const show = () => render(<QueryClientProvider client={new QueryClient()}><PlayerNumbers /></QueryClientProvider>)

describe('PlayerNumbers', () => {
  afterEach(() => rpc.mockClear())

  it('shows real players day by day, newest first, with the share of right answers', async () => {
    show()
    const rows = within(await screen.findByRole('table')).getAllByRole('row')
    expect(rows[1].textContent).toContain('2026-12-06')
    expect(rows[1].textContent).toContain('80%') // 24 of 30 right
    expect(rows[2].textContent).toContain('2026-12-05')
    expect(screen.getByText(/3 real players since 2026-12-05/)).toBeTruthy()
  })

  it('shows followed and back-to-weak columns', async () => {
    show()
    const table = within(await screen.findByRole('table'))
    expect(table.getByRole('columnheader', { name: 'Followed a suggestion' })).toBeTruthy()
    expect(table.getByRole('columnheader', { name: 'Back to a weak topic' })).toBeTruthy()
    const cells = within(table.getAllByRole('row')[1]).getAllByRole('cell').map((c) => c.textContent)
    expect(cells.slice(-2)).toEqual(['2', '1'])
  })

  it('shows missions done and weekly variety', async () => {
    show()
    const table = within(await screen.findByRole('table'))
    expect(table.getByRole('columnheader', { name: 'Missions done' })).toBeTruthy()
    expect(within(table.getAllByRole('row')[1]).getByText('4 of 6')).toBeTruthy()
    expect(screen.getByText('Kinds of activity per player this week: 1.5 (2 players)')).toBeTruthy()
  })

  it('shows team boss fights', async () => {
    show()
    expect(await screen.findByText('Team boss fights: 4 started · 3 won · 1 lost · 0 abandoned · 6.5 right answers per fighter')).toBeTruthy()
  })

  it('shows class challenges', async () => {
    show()
    expect(await screen.findByText('Class challenges: 3 started · 5 rewards claimed')).toBeTruthy()
  })

  it('shows return as a count out of the players who could have come back', async () => {
    show()
    expect(await screen.findByText('Came back the next day: 1 of 2')).toBeTruthy()
    expect(screen.getByText('Came back 7 days later: none yet')).toBeTruthy()
  })

  it('says plainly when there are no real players yet', async () => {
    stats.current = { ...stats.current, totals: { players: 0, questions: 0 }, days: [] }
    show()
    expect(await screen.findByText(/No real players yet/)).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })
})
