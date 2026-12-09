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
      { day: '2026-12-06', new: 2, active: 4, questions: 30, correct: 24, first_wins: 2, first_quests: 1, followed: 2, returned_weak: 1, missions_given: 6, missions_done: 4, level_ups: { improving: 6, confident: 2, mastered: 1 } },
      { day: '2026-12-05', new: 1, active: 1, questions: 10, correct: 5, first_wins: 1, first_quests: 0, followed: 0, returned_weak: 0, missions_given: 3, missions_done: 0, level_ups: { improving: 0, confident: 0, mastered: 0 } },
    ],
    events: [
      { id: 'fractions_week', kind: 'challenge', festival_kind: null, expedition: null, name_en: 'Fractions Week', starts_at: '2026-12-14T00:00:00+08:00', ends_at: '2026-12-21T00:00:00+08:00', status: 'live', played: 40, took_part: 12, finished: 5 },
      { id: 'raya_2027', kind: 'festival', festival_kind: 'raya', expedition: null, name_en: null, starts_at: '2027-02-09T00:00:00+08:00', ends_at: '2027-03-19T00:00:00+08:00', status: 'live', played: 0, took_part: 0, finished: 0 },
    ],
    frame_rates: [
      { platform: 'android', device: 'phone', quality: 'low', readings: 10, bands: { under_20: 3, '20_29': 5, '30_44': 2, '45_plus': 0 } },
    ],
  },
}))
const base = structuredClone(stats.current)
const rpc = vi.hoisted(() => vi.fn(async (fn: string) => ({ data: fn === 'admin_stats' ? stats.current : null, error: null })))
vi.mock('../../services/supabase', () => ({ supabase: { rpc } }))

const { PlayerNumbers } = await import('./PlayerNumbers')
const show = () => render(<QueryClientProvider client={new QueryClient()}><PlayerNumbers /></QueryClientProvider>)

describe('PlayerNumbers', () => {
  afterEach(() => {
    rpc.mockClear()
    stats.current = structuredClone(base)
  })

  it('shows real players day by day, newest first, with the share of right answers', async () => {
    show()
    const rows = within((await screen.findAllByRole('table'))[0]).getAllByRole('row')
    expect(rows[1].textContent).toContain('2026-12-06')
    expect(rows[1].textContent).toContain('80%') // 24 of 30 right
    expect(rows[2].textContent).toContain('2026-12-05')
    expect(screen.getByText(/3 real players since 2026-12-05/)).toBeTruthy()
  })

  it('shows followed and back-to-weak columns', async () => {
    show()
    const table = within((await screen.findAllByRole('table'))[0])
    expect(table.getByRole('columnheader', { name: 'Followed a suggestion' })).toBeTruthy()
    expect(table.getByRole('columnheader', { name: 'Back to a weak topic' })).toBeTruthy()
    const cells = within(table.getAllByRole('row')[1]).getAllByRole('cell').map((c) => c.textContent)
    expect(cells.slice(-2)).toEqual(['2', '1'])
  })

  it('shows missions done and weekly variety', async () => {
    show()
    const table = within((await screen.findAllByRole('table'))[0])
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

  it('shows events with who took part out of who played', async () => {
    show()
    const events = await screen.findByRole('region', { name: 'Events' })
    const rows = within(events).getAllByRole('row')
    expect(rows[1].textContent).toContain('Fractions Week')
    expect(rows[1].textContent).toContain('12 of 40 who played (30%)')
    expect(within(rows[1]).getByText('5')).toBeTruthy()
    expect(rows[2].textContent).toContain('Ramadan and Hari Raya')
  })

  it('shows learning gains per day', async () => {
    show()
    const gains = await screen.findByRole('region', { name: 'Learning gains' })
    const row = within(gains).getAllByRole('row')[1]
    expect([...row.querySelectorAll('td')].map((c) => c.textContent)).toEqual(['2026-12-06', '6', '2', '1', '2.3'])
  })

  it('shows frame rates by platform, device and setting', async () => {
    show()
    const rates = await screen.findByRole('region', { name: 'Frame rates' })
    const row = within(rates).getAllByRole('row')[1]
    expect([...row.querySelectorAll('td')].map((c) => c.textContent)).toEqual(['Android app', 'Phone', 'Low', '10', '30%', '50%', '20%', '0%'])
  })

  it('each new section says plainly when it is empty', async () => {
    stats.current = {
      ...stats.current,
      events: [],
      frame_rates: [],
      days: stats.current.days.map((d) => ({ ...d, level_ups: { improving: 0, confident: 0, mastered: 0 } })),
    }
    show()
    expect(await screen.findByText('No events in these days.')).toBeTruthy()
    expect(screen.getByText('No level-ups yet.')).toBeTruthy()
    expect(screen.getByText('No readings yet.')).toBeTruthy()
  })

  it('says plainly when there are no real players yet', async () => {
    stats.current = { ...stats.current, totals: { players: 0, questions: 0 }, days: [] }
    show()
    expect(await screen.findByText(/No real players yet/)).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })
})
