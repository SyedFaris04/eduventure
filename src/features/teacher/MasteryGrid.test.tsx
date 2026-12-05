import { beforeAll, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { initI18n } from '../../i18n'
import type { TopicRow } from '../learning/mastery'
import { MasteryGrid } from './MasteryGrid'

const row = (topic: string, attempts: number, correct: number): TopicRow =>
  ({ subject_id: 'mathematics', topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' })

beforeAll(async () => {
  await initI18n()
})

it('shows a level word in each cell, labelled for screen readers', () => {
  render(<MasteryGrid subject="mathematics" students={[{ name: 'Aina', questions: 5, correct: 4, mastery: [row('Fractions', 4, 3)] }, { name: 'Badrul', questions: 0, correct: 0, mastery: [] }]} />)
  expect(screen.getByRole('table')).toBeInTheDocument()
  expect(screen.getByRole('columnheader', { name: 'Fractions' })).toBeInTheDocument()
  expect(screen.getByLabelText('Aina, Fractions: Improving')).toHaveTextContent('Improving')
  expect(screen.getByLabelText('Badrul, Fractions: Not started')).toBeInTheDocument()
})

it('the empty state when no student has tried the subject', () => {
  render(<MasteryGrid subject="science" students={[{ name: 'Aina', questions: 5, correct: 4, mastery: [row('Fractions', 4, 3)] }]} />)
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.getByText('No mastery yet: students need to answer questions first')).toBeInTheDocument()
})
