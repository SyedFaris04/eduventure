import { describe, expect, it } from 'vitest'
import { SKILL_TREE } from './skillTree'

describe('links between paths', () => {
  it("every 'after' names a path in the same subject", () => {
    let links = 0
    for (const [subject, paths] of Object.entries(SKILL_TREE)) {
      const ids = new Set(paths.map((p) => p.id))
      for (const p of paths) for (const a of p.after ?? []) {
        links++
        expect(ids.has(a), `${subject}: ${p.id} after ${a}`).toBe(true)
      }
    }
    expect(links).toBeGreaterThan(0)
  })

  it('no path comes after itself, directly or through others', () => {
    for (const [subject, paths] of Object.entries(SKILL_TREE)) {
      const after = new Map(paths.map((p) => [p.id, p.after ?? []]))
      const reaches = (from: string, target: string, seen = new Set<string>()): boolean =>
        (after.get(from) ?? []).some((a) => a === target || (!seen.has(a) && (seen.add(a), reaches(a, target, seen))))
      for (const p of paths) expect(reaches(p.id, p.id), `${subject}: ${p.id}`).toBe(false)
    }
  })
})
