import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
// The achievement rows, from every migration that adds some, in order.
const sql = Object.values(import.meta.glob<string>('../../../supabase/migrations/*_{achievements,museum,treasure,expedition,coop,lore,lore_achievements}.sql', { eager: true, query: '?raw', import: 'default' })).join('\n')
import en from '../../i18n/locales/en.json'
import { initI18n } from '../../i18n'
import { ACHIEVEMENTS, type Achievement } from './achievements'
import { AchievementsView } from './AchievementsView'
import { AchievementToast, useAchievementStore } from './AchievementToast'

const list = (over: Record<string, Partial<Achievement>> = {}): Achievement[] =>
  ACHIEVEMENTS.map((a) => ({ ...a, progress: 0, earned_at: null, new: false, ...over[a.id] }))

describe('achievements', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => useAchievementStore.setState({ queue: [] }))

  it('match the database, in order', () => {
    // A later migration may restate a row (on conflict … do update): the last one for an id wins; order is by sort.
    const rows = new Map([...sql.matchAll(/\('(\w+)', '(\w+)', (\d+), (\d+)\)/g)].map((m) => [m[1], { id: m[1], category: m[2], goal: Number(m[3]), sort: Number(m[4]) }]))
    expect(ACHIEVEMENTS).toEqual([...rows.values()].sort((a, b) => a.sort - b.sort).map(({ id, category, goal }) => ({ id, category, goal })))
  })

  it('each has a name and says how to earn it', () => {
    const text = (en as unknown as { achievements: Record<string, { name: string; how: string }> }).achievements
    for (const a of ACHIEVEMENTS) {
      expect(text[a.id]?.name, a.id).toBeTruthy()
      expect(text[a.id]?.how, a.id).toBeTruthy()
    }
  })

  it('cards are grouped by category: earned ones show when, the rest show how far along', () => {
    render(<AchievementsView list={list({ monster_hunter: { progress: 3 }, first_adventure: { progress: 1, earned_at: '2026-11-29T05:00:00Z' } })} />)
    const combat = screen.getByRole('list', { name: 'Combat' })
    const hunter = within(combat).getByText('Monster Hunter').closest('li')!
    expect(hunter.textContent).toMatch(/3\/10/)
    const first = within(screen.getByRole('list', { name: 'Exploration' })).getByText('First Adventure').closest('li')!
    expect(first.textContent).toMatch(/Earned/)
    expect(screen.getByText(`1 of ${ACHIEVEMENTS.length} earned`)).toBeTruthy()
  })

  it('a newly earned achievement is celebrated once, then goes away', () => {
    useAchievementStore.setState({ queue: ['monster_hunter'] })
    render(<AchievementToast />)
    const toast = screen.getByRole('status')
    expect(toast.textContent).toMatch(/Achievement unlocked!.*Monster Hunter/)
    fireEvent.click(within(toast).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
})
