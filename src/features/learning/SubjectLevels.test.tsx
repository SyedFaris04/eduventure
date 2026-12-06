import { beforeAll, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { initI18n } from '../../i18n'
import type { TopicRow } from './mastery'
import { SubjectLevels } from './SubjectLevels'

const row = (subject_id: string, topic: string, attempts: number, correct: number, strength_days = 1): TopicRow =>
  ({ subject_id, topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' })

beforeAll(async () => {
  await initI18n()
})

it('counts topics at each level per subject, in words', () => {
  render(<SubjectLevels rows={[row('mathematics', 'Fractions', 10, 10, 8), row('mathematics', 'Decimals', 1, 1), row('mathematics', 'Ratio', 2, 0), row('science', 'Plants', 5, 1)]} />)
  const maths = within(screen.getByRole('list', { name: 'Mathematics' })).getAllByRole('listitem')
  expect(maths.map((li) => li.textContent)).toEqual([expect.stringMatching(/Exploring\s*2/), expect.stringMatching(/Mastered\s*1/)])
  const science = within(screen.getByRole('list', { name: 'Science' })).getAllByRole('listitem')
  expect(science.map((li) => li.textContent)).toEqual([expect.stringMatching(/Learning\s*1/)])
})
