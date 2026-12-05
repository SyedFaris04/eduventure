import { beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'

// A phone held sideways: the Journal shows the missions three blocks at a time, never shrunk to fit.
vi.mock('../../app/useShortScreen', () => ({ useShortScreen: () => true }))
const row = (o: object) => ({ subject: null, progress: 0, target: 5, completed: false, claimed: false, xp: 10, gold: 5, festival: null, tokens: 0, ends_on: null, ...o })
const missions = [
  row({ id: '1', template_id: 'd_correct_10', period: 'daily', target: 10 }),
  row({ id: '2', template_id: 'w_correct_50', period: 'weekly', target: 50 }),
  row({ id: '3', template_id: 'f_school_holiday_daily', period: 'daily', festival: 'school_holiday', tokens: 2 }),
]
vi.mock('../../services/supabase', () => ({
  supabase: {
    rpc: async (fn: string) => ({ data: fn === 'my_missions' ? missions : { count: 0, best: 0, today: false, rest_available: false, view: 'count', week: [], shields: 0, month_days: 0 }, error: null }),
    from: () => ({ update: () => ({ eq: () => ({ neq: async () => ({}) }) }) }),
  },
}))

const { MissionsPanel } = await import('./MissionsPanel')
const show = (columns: boolean) => render(<QueryClientProvider client={new QueryClient()}><MissionsPanel uid="u" columns={columns} /></QueryClientProvider>)

describe('MissionsPanel on a sideways phone', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it('pages the streak and mission lists three at a time in the Journal', async () => {
    show(true)
    await screen.findAllByRole('progressbar') // the missions have loaded
    expect(screen.getByRole('region', { name: 'Today' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'School holiday' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(await screen.findByRole('region', { name: 'School holiday' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Today' })).toBeNull()
  })

  it('shows everything at once outside the Journal', async () => {
    show(false)
    expect(await screen.findByRole('region', { name: 'School holiday' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Today' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull()
  })
})
