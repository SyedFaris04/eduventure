import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { masteryLevel } from './mastery'

// The server's mastery_level (decision #98) must give the same level as the app. tests/sql/analytics-ok.sql checks
// these cases against the server; this test checks the same lines against the app, so the two can't drift.
const sql = readFileSync('tests/sql/analytics-ok.sql', 'utf8')
const block = sql.slice(sql.indexOf('-- level cases start'), sql.indexOf('-- level cases end'))
const cases = [...block.matchAll(/\((\d+), ([\d.]+), ([\d.]+), '(\w+)'\)/g)].map((m) => ({
  attempts: Number(m[1]),
  mastery: Number(m[2]),
  strength_days: Number(m[3]),
  level: m[4],
}))

describe('mastery levels on the server and in the app', () => {
  it('the SQL level cases match the app\'s levels', () => {
    expect(cases.length).toBeGreaterThanOrEqual(11)
    for (const c of cases) {
      const row = { subject_id: 'science', topic: 't', attempts: c.attempts, correct: 0, mastery: c.mastery, strength_days: c.strength_days, due_at: '', last_seen: '' }
      expect(masteryLevel(row), `${c.attempts}/${c.mastery}/${c.strength_days}`).toBe(c.level)
    }
  })
})
