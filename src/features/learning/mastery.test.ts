import { describe, expect, it } from 'vitest'
import { masteryLevel, summarize, treeState, weekly, type TopicRow } from './mastery'
import { SKILL_TREE } from './skillTree'

const now = new Date('2026-11-29T12:00:00Z')
const row = (over: Partial<TopicRow>): TopicRow => ({
  subject_id: 'mathematics', topic: 'Fractions', attempts: 0, correct: 0, mastery: 0.5, strength_days: 1, due_at: '2026-11-30T00:00:00Z', last_seen: '2026-11-29T00:00:00Z', ...over,
})

describe('six mastery levels', () => {
  it('one right answer is only Exploring; mastery needs many tries and remembering over time', () => {
    expect(masteryLevel(undefined)).toBe('not_started')
    expect(masteryLevel(row({ attempts: 1, correct: 1, mastery: 0.67 }))).toBe('exploring')
    expect(masteryLevel(row({ attempts: 5, correct: 2, mastery: 0.43 }))).toBe('learning')
    expect(masteryLevel(row({ attempts: 5, correct: 4, mastery: 0.63 }))).toBe('improving')
    // Right often, but never yet remembered across a spaced review: still Improving.
    expect(masteryLevel(row({ attempts: 8, correct: 8, mastery: 0.82, strength_days: 1 }))).toBe('improving')
    expect(masteryLevel(row({ attempts: 8, correct: 7, mastery: 0.73, strength_days: 4 }))).toBe('improving')
    expect(masteryLevel(row({ attempts: 8, correct: 7, mastery: 0.78, strength_days: 4 }))).toBe('confident')
    expect(masteryLevel(row({ attempts: 12, correct: 11, mastery: 0.86, strength_days: 8 }))).toBe('mastered')
    expect(masteryLevel(row({ attempts: 5, correct: 5, mastery: 0.86, strength_days: 8 }))).toBe('confident') // too few tries
  })
})

describe('the learning summary', () => {
  const rows = [
    row({ topic: 'Fractions', attempts: 12, correct: 11, mastery: 0.86, strength_days: 8 }),
    row({ topic: 'Decimals', attempts: 5, correct: 2, mastery: 0.43, due_at: '2026-11-28T00:00:00Z' }),
    row({ subject_id: 'science', topic: 'Plants', attempts: 8, correct: 7, mastery: 0.78, strength_days: 4 }),
    row({ subject_id: 'science', topic: 'Forces', attempts: 2, correct: 0, mastery: 0.25 }),
  ]

  it('counts levels, ranks subjects and lists topics due for revision', () => {
    const s = summarize(rows, now)
    expect(s.levels).toMatchObject({ mastered: 1, confident: 1, learning: 1, exploring: 1 })
    expect(s.subjects.map((x) => x.subject)).toEqual(['mathematics', 'science'])
    expect(s.subjects[0]).toMatchObject({ topics: 2, mastered: 1 })
    expect(s.due.map((r) => r.topic)).toEqual(['Decimals']) // its review time has come; Forces is not due yet
    expect(s.mastered.map((r) => r.topic)).toEqual(['Fractions'])
  })

  it('compares this week with last week from real answers, and says when there is too little to compare', () => {
    const day = (d: number, correct: boolean) => ({ correct, created_at: new Date(now.getTime() - d * 86_400_000).toISOString() })
    const w = weekly([day(1, true), day(2, true), day(3, false), day(9, false), day(10, false), day(11, true)], now)
    expect(w).toEqual({ thisWeek: { answers: 3, right: 2 }, lastWeek: { answers: 3, right: 1 } })
    expect(weekly([], now)).toEqual({ thisWeek: { answers: 0, right: 0 }, lastWeek: { answers: 0, right: 0 } })
  })
})

describe('the skill tree', () => {
  it('uses only topics that have questions in the bank, so every step can really be learnt', () => {
    type Bank = { subject: string; topic: string }[] | { questions: { subject: string; topic: string }[] }
    const files = import.meta.glob<Bank>('../../../content/questions/*.json', { eager: true, import: 'default' })
    const have = new Set<string>()
    for (const j of Object.values(files)) for (const q of Array.isArray(j) ? j : j.questions) have.add(`${q.subject}|${q.topic}`)
    expect(have.size).toBeGreaterThan(100)
    for (const [subject, paths] of Object.entries(SKILL_TREE))
      for (const p of paths) for (const topic of p.topics) expect(have.has(`${subject}|${topic}`), `${subject}: ${topic}`).toBe(true)
  })

  it('opens the next topic once the one before reaches Improving, and recommends the open topic to work on next', () => {
    const path = { id: 'fractions', topics: ['Fractions', 'Decimals', 'Percentages', 'Ratio'] }
    const t = treeState([path], [row({ topic: 'Fractions', attempts: 8, correct: 7, mastery: 0.78, strength_days: 4 }), row({ topic: 'Decimals', attempts: 1, correct: 1, mastery: 0.67 })])
    expect(t.paths[0].nodes.map((n) => [n.topic, n.level, n.open])).toEqual([
      ['Fractions', 'confident', true],
      ['Decimals', 'exploring', true],
      ['Percentages', 'not_started', false],
      ['Ratio', 'not_started', false],
    ])
    expect(t.next).toEqual({ path: 'fractions', topic: 'Decimals' })
  })

  it('recommends finishing a started topic before a new one, even on an earlier path', () => {
    const paths = [{ id: 'number', topics: ['Place value', 'Addition'] }, { id: 'fractions', topics: ['Fractions', 'Decimals'] }]
    expect(treeState(paths, [row({ topic: 'Fractions', attempts: 4, correct: 2, mastery: 0.5 })]).next).toEqual({ path: 'fractions', topic: 'Fractions' })
    expect(treeState(paths, []).next).toEqual({ path: 'number', topic: 'Place value' })
  })
})
