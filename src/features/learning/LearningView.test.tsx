import { beforeAll, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { LearningView } from './LearningView'
import type { TopicRow } from './mastery'

const now = new Date('2026-11-29T12:00:00Z')
const row = (over: Partial<TopicRow>): TopicRow => ({
  subject_id: 'mathematics', topic: 'Fractions', attempts: 0, correct: 0, mastery: 0.5, strength_days: 1, due_at: '2026-11-30T00:00:00Z', last_seen: '2026-11-29T00:00:00Z', ...over,
})
const rows = [
  row({ topic: 'Fractions', attempts: 12, correct: 11, mastery: 0.86, strength_days: 8 }),
  row({ topic: 'Decimals', attempts: 5, correct: 2, mastery: 0.43, due_at: '2026-11-28T00:00:00Z' }),
  row({ subject_id: 'science', topic: 'Plants', attempts: 8, correct: 7, mastery: 0.78, strength_days: 4 }),
]
const answers = [
  { correct: true, created_at: '2026-11-28T10:00:00Z' },
  { correct: false, created_at: '2026-11-27T10:00:00Z' },
  { correct: true, created_at: '2026-11-20T10:00:00Z' },
]

describe('My learning', () => {
  beforeAll(async () => {
    await initI18n()
  })

  it('with nothing answered yet, it says how progress will appear (no made-up numbers)', () => {
    render(<LearningView rows={[]} answers={[]} now={now} />)
    expect(screen.getByText(/Answer a few questions in battle/)).toBeTruthy()
  })

  it('the overview shows levels, the week, what to revise, subjects strongest first', () => {
    render(<LearningView rows={rows} answers={answers} now={now} />)
    const levels = screen.getByRole('list', { name: 'Your topics' })
    expect(within(levels).getByText('Mastered').parentElement!.textContent).toMatch(/1/)
    expect(screen.getByText('1 of 2 right')).toBeTruthy() // this week
    expect(screen.getByText('1 of 1 right')).toBeTruthy() // last week
    expect(within(screen.getByRole('list', { name: 'Ready to revise' })).getByText(/Decimals/)).toBeTruthy()
    const subjects = within(screen.getByRole('list', { name: 'Subjects, strongest first' })).getAllByRole('listitem')
    expect(subjects.map((s) => s.textContent)).toEqual([expect.stringMatching(/Science/), expect.stringMatching(/Mathematics/)])
  })

  it('the skill tree shows each path, with later topics dimmed (never locked) until the one before reaches Improving', () => {
    render(<LearningView rows={rows} answers={answers} now={now} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Skill tree' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Subject' }), { target: { value: 'mathematics' } })
    const path = screen.getByRole('list', { name: 'Fractions to ratios' })
    expect(within(path).getByText('Fractions').closest('li')!.textContent).toMatch(/Mastered/)
    expect(within(path).getByText('Percentages').closest('li')!.textContent).toMatch(/Best after Decimals reaches Improving/)
  })

  it('paths show what they come after, and the suggested topic is marked Next', () => {
    const suggestion = { subject: 'mathematics', topic: 'Decimals', island: 'mathematics_mountains', reason: 'due' as const, detail: { days: 2 } }
    render(<LearningView rows={rows} answers={answers} now={now} suggestion={suggestion} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Skill tree' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Subject' }), { target: { value: 'mathematics' } })
    const section = screen.getByRole('list', { name: 'Fractions to ratios' }).closest('section')!
    expect(within(section).getByText('After Numbers')).toBeInTheDocument()
    expect(within(section).getByText('Decimals').closest('li')!.textContent).toMatch(/Next/)
    expect(within(section).getByText('Fractions').closest('li')!.textContent).not.toMatch(/Next/)
  })

  it('every topic opens its sheet, including one not reached yet', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LearningView rows={rows} answers={answers} now={now} topics={[]} quests={[]} />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Skill tree' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Subject' }), { target: { value: 'mathematics' } })
    fireEvent.click(within(screen.getByRole('list', { name: 'Fractions to ratios' })).getByRole('button', { name: /^Percentages/ }))
    expect(screen.getByRole('dialog', { name: 'Percentages' })).toBeInTheDocument()
    expect(screen.getByText('Not at your level yet')).toBeInTheDocument()
  })

  it('a child with an approved parent is told the parent can see this', () => {
    const { unmount } = render(<LearningView rows={rows} answers={answers} now={now} />)
    expect(screen.queryByText("Your parent can see your levels and what's next.")).toBeNull()
    unmount()
    render(<LearningView rows={rows} answers={answers} now={now} parentCanSee />)
    expect(screen.getByText("Your parent can see your levels and what's next.")).toBeTruthy()
  })
})
