import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import type { StudentQuest } from '../teacher/MyClassesCard'
import type { TopicRow } from './mastery'
import type { AvailableTopic } from './next'
import { TopicSheet } from './TopicSheet'

const api = vi.hoisted(() => ({ setFocus: vi.fn() }))
vi.mock('./focusApi', async (orig) => ({ ...(await orig<typeof import('./focusApi')>()), setFocus: api.setFocus }))

const row: TopicRow = { subject_id: 'mathematics', topic: 'Fractions', attempts: 5, correct: 4, mastery: 5 / 7, strength_days: 1, due_at: '2026-01-02T00:00:00Z', last_seen: '2026-01-01T00:00:00Z' }
const available: AvailableTopic = { subject: 'mathematics', topic: 'Fractions', island: 'mathematics_mountains', questions: 9, objectives: ['Compare fractions', 'Add fractions with the same denominator'] }
const quest = (topic: string): StudentQuest => ({ id: topic, subject: 'mathematics', topic, tp: null, target: 10, due_on: '2099-01-01', island: 'mathematics_mountains', progress: 3 })

function show(p: Partial<Parameters<typeof TopicSheet>[0]> = {}) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TopicSheet subject="mathematics" topic="Fractions" row={row} available={available} quests={[quest('Fractions'), quest('Ratio')]} isNext={false} onClose={() => undefined} {...p} />
    </QueryClientProvider>,
  )
  return screen.getByRole('dialog', { name: p.topic ?? 'Fractions' })
}

beforeAll(async () => {
  await initI18n()
})
beforeEach(() => {
  api.setFocus.mockReset().mockResolvedValue({ subject: 'mathematics', topic: 'Fractions', reason: 'chosen', island: 'mathematics_mountains', expires_at: '2099-01-01T00:00:00Z', left: 5 })
})

it('shows level, objectives and quests for the topic', () => {
  const sheet = show()
  expect(within(sheet).getByText('Improving')).toBeInTheDocument()
  expect(within(sheet).getByText('4 of 5 right')).toBeInTheDocument()
  expect(within(sheet).getByText('Returning monsters bring it back on Mathematics Mountains')).toBeInTheDocument()
  expect(within(sheet).getByText('Compare fractions')).toBeInTheDocument()
  const quests = within(sheet).getByRole('list', { name: 'Class quests' })
  expect(within(quests).getAllByRole('listitem')).toHaveLength(1)
})

it('Focus on this sets a chosen focus', async () => {
  const sheet = show()
  fireEvent.click(within(sheet).getByRole('button', { name: /Focus on this/ }))
  await waitFor(() => expect(api.setFocus).toHaveBeenCalledWith('mathematics', 'Fractions', 'chosen'))
  expect(await within(sheet).findByText('Focus: Fractions, on Mathematics Mountains')).toBeInTheDocument()
})

it("a topic not open at the player's level says so and has no button", () => {
  const sheet = show({ topic: 'Integration', row: undefined, available: undefined, quests: [] })
  expect(within(sheet).getByText('Not at your level yet')).toBeInTheDocument()
  expect(within(sheet).queryByRole('button', { name: /Focus on this/ })).toBeNull()
})
