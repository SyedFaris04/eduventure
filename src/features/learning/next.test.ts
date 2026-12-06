import { describe, expect, it } from 'vitest'
import type { TopicRow } from './mastery'
import { nextActivity, type AvailableTopic } from './next'

const now = new Date('2026-12-05T00:00:00Z')
const row = (subject_id: string, topic: string, attempts: number, correct: number, o: Partial<TopicRow> = {}): TopicRow =>
  ({ subject_id, topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z', ...o })
const open = (subject: string, ...topics: string[]): AvailableTopic[] => topics.map((topic) => ({ subject, topic, island: 'mathematics_mountains', questions: 5, objectives: [] }))
const maths = open('mathematics', 'Place value', 'Addition', 'Subtraction', 'Fractions', 'Decimals')

describe('the next best activity', () => {
  it('a due revision comes first, the most overdue one', () => {
    const rows = [
      row('mathematics', 'Decimals', 2, 1, { due_at: '2026-12-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' }),
      row('mathematics', 'Fractions', 2, 2, { due_at: '2026-12-03T00:00:00Z' }),
      row('mathematics', 'Addition', 5, 1),
    ]
    expect(nextActivity({ rows, topics: maths, now })).toMatchObject({ topic: 'Decimals', reason: 'due', island: 'mathematics_mountains', detail: { days: 4 } })
  })

  it('then the weakest topic at Learning level', () => {
    const rows = [row('mathematics', 'Addition', 5, 1), row('mathematics', 'Subtraction', 4, 2)]
    expect(nextActivity({ rows, topics: maths, now })).toMatchObject({ topic: 'Addition', reason: 'weakest', detail: { right: 1, tried: 5 } })
  })

  it('then the next topic in its path once the one before is Improving', () => {
    const rows = [row('mathematics', 'Place value', 4, 3)]
    expect(nextActivity({ rows, topics: maths, now })).toMatchObject({ topic: 'Addition', reason: 'next', detail: { path: 'number', after: 'Place value' } })
  })

  it('then something new: a first topic whose earlier paths are started', () => {
    const two = open('mathematics', 'Place value', 'Fractions')
    expect(nextActivity({ rows: [], topics: two, now })).toMatchObject({ topic: 'Place value', reason: 'new' })
    // Number is started and Addition isn't open here, so Fractions (after Number) is the new thing.
    expect(nextActivity({ rows: [row('mathematics', 'Place value', 1, 1)], topics: two, now })).toMatchObject({ topic: 'Fractions', reason: 'new' })
  })

  it('never offers a topic that is not open at the player\'s level', () => {
    const rows = [row('mathematics', 'Integration', 3, 1, { due_at: '2026-12-01T00:00:00Z' })]
    expect(nextActivity({ rows, topics: open('mathematics', 'Place value'), now })?.topic).not.toBe('Integration')
  })

  it('subjects without a skill tree still get a suggestion', () => {
    expect(nextActivity({ rows: [], topics: open('history', 'Melaka Sultanate'), now })).toMatchObject({ topic: 'Melaka Sultanate', reason: 'new' })
  })

  it('null when nothing is open', () => {
    expect(nextActivity({ rows: [row('mathematics', 'Addition', 5, 1)], topics: [], now })).toBeNull()
  })
})
