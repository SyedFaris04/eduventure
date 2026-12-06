import { describe, expect, it } from 'vitest'
import type { Level, TopicRow } from '../learning/mastery'
import { gridTopics, masteryCsv, type GridStudent } from './masteryCsv'

const row = (topic: string, attempts: number, correct: number, subject_id = 'mathematics'): TopicRow =>
  ({ subject_id, topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days: 1, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' })
const student = (name: string | null, mastery: TopicRow[]): GridStudent => ({ name, questions: 12, correct: 9, mastery })
const word = (l: Level) => ({ not_started: 'Not started', exploring: 'Exploring', learning: 'Learning', improving: 'Improving', confident: 'Confident', mastered: 'Mastered' })[l]

describe('the class mastery CSV', () => {
  it('lists the topics any student tried, in skill-tree order, then by name', () => {
    const s = [student('Aina', [row('Fractions', 1, 1), row('Zebra sums', 1, 0)]), student('Badrul', [row('Place value', 4, 3), row('Plants', 2, 2, 'science')])]
    expect(gridTopics(s, 'mathematics')).toEqual(['Place value', 'Fractions', 'Zebra sums'])
  })

  it('writes a header and one line per student with level names', () => {
    const csv = masteryCsv([student('Aina', [row('Fractions', 1, 1)]), student('Badrul', [row('Place value', 4, 3)])], 'mathematics', word)
    expect(csv).toBe('Student,Place value,Fractions,Questions this week,Right this week\r\nAina,Not started,Exploring,12,9\r\nBadrul,Improving,Not started,12,9\r\n')
  })

  it('quotes commas and quotes', () => {
    expect(masteryCsv([student('Ali, "Jr"', [row('Fractions', 1, 1)])], 'mathematics', word).split('\r\n')[1]).toBe('"Ali, ""Jr""",Exploring,12,9')
  })

  it('defuses spreadsheet formulas', () => {
    const line = masteryCsv([student('=HYPERLINK("x")', [row('Fractions', 1, 1)])], 'mathematics', word).split('\r\n')[1]
    expect(line.startsWith(`"'=HYPERLINK(""x"")"`)).toBe(true)
    for (const lead of ['+1', '-1', '@x']) expect(masteryCsv([student(lead, [row('Fractions', 1, 1)])], 'mathematics', word).split('\r\n')[1]).toMatch(/^'/)
  })

  it('a student with no name is written (no name)', () => {
    expect(masteryCsv([student(null, [row('Fractions', 1, 1)])], 'mathematics', word).split('\r\n')[1]).toBe('(no name),Exploring,12,9')
  })
})
