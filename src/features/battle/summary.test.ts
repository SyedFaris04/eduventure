import { describe, expect, it } from 'vitest'
import type { TopicRow } from '../learning/mastery'
import { battleSummary, type Answered } from './summary'

const row = (topic: string, attempts: number, correct: number): TopicRow =>
  ({ subject_id: 'mathematics', topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' })
const a = (topic: string, correct: boolean): Answered => ({ subject: 'mathematics', topic, correct })

describe('the learning summary after a battle', () => {
  it('counts right answers and lists up to three topics in the order met', () => {
    const s = battleSummary([a('Decimals', true), a('Fractions', false), a('Decimals', true), a('Ratio', true), a('Angles', true)], [], [])
    expect(s.right).toBe(4)
    expect(s.total).toBe(5)
    expect(s.topics.map((x) => [x.topic, x.right, x.tried])).toEqual([['Decimals', 2, 2], ['Fractions', 0, 1], ['Ratio', 1, 1]])
  })

  it('marks a topic whose level went up', () => {
    const s = battleSummary([a('Fractions', true)], [row('Fractions', 2, 2)], [row('Fractions', 3, 3)])
    expect(s.topics[0]).toMatchObject({ topic: 'Fractions', level: 'improving', rose: true })
    expect(battleSummary([a('Fractions', true)], [row('Fractions', 3, 3)], [row('Fractions', 4, 4)]).topics[0].rose).toBe(false)
  })

  it("names the first wrong answer's topic to revise", () => {
    expect(battleSummary([a('Decimals', true), a('Ratio', false), a('Angles', false)], [], []).revise).toBe('Ratio')
    expect(battleSummary([a('Decimals', true)], [], []).revise).toBeNull()
  })

  it('without mastery rows it still counts, with no levels', () => {
    const s = battleSummary([a('Decimals', true), a('Ratio', false)], null, null)
    expect([s.right, s.total]).toEqual([1, 2])
    expect(s.topics.every((x) => x.level === null && !x.rose)).toBe(true)
    // Rows read only after the battle: the level shows, but a rise can't be claimed.
    expect(battleSummary([a('Fractions', true)], null, [row('Fractions', 3, 3)]).topics[0]).toMatchObject({ level: 'improving', rose: false })
  })
})
