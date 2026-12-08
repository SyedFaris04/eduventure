import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeAll, describe, expect, it } from 'vitest'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const client = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })

type Stats = { since: string; totals: { players: number; questions: number }; days: { day: string; active: number; followed: number; returned_weak: number; missions_given: number; missions_done: number }[]; variety: { players: number; average: number | null }; coop: Record<'started' | 'won' | 'lost' | 'abandoned', number> & { right_per_fighter: number | null } }
const given = (s: Stats) => s.days.reduce((n, d) => n + d.missions_given, 0)
const playedOnShownDays = (s: Stats) => s.days.reduce((n, d) => n + d.active, 0)

// Decision #85: the owner's player numbers count real players only.
// shortcut: compares totals before and after, so a real player starting in the same seconds could make it fail; rerun.
describe.skipIf(!url || !adminEmail)('admin_stats', () => {
  const admin = client()
  const stats = async () => {
    const { data, error } = await admin.rpc('admin_stats')
    if (error) throw error
    return data as Stats
  }
  const guest = async (marked: boolean): Promise<SupabaseClient> => {
    const c = client()
    const { error } = await c.auth.signInAnonymously(marked ? { options: { data: { test: true } } } : undefined)
    if (error) throw error
    return c
  }

  beforeAll(async () => {
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
  })

  it('admin_stats has the co-op numbers', async () => {
    const { coop } = await stats()
    for (const k of ['started', 'won', 'lost', 'abandoned'] as const) expect(coop[k]).toBeGreaterThanOrEqual(0)
    expect(coop.right_per_fighter === null || coop.right_per_fighter >= 0).toBe(true)
  })

  it('is for admins only', async () => {
    const player = await guest(true)
    const { error } = await player.rpc('admin_stats')
    expect(error?.code).toBe('42501')
  })

  it('counts from 5 Dec 2026, newest day first', async () => {
    const s = await stats()
    expect(s.since).toBe('2026-12-05')
    expect(s.days.at(-1)!.day >= '2026-12-05').toBe(true)
    expect(s.days.map((d) => d.day)).toEqual([...s.days.map((d) => d.day)].sort().reverse())
  })

  it('leaves test accounts out and counts a real player', async () => {
    const before = await stats()
    const tester = await guest(true)
    await tester.rpc('note_play')
    expect((await stats()).totals.players).toBe(before.totals.players)

    // The one deliberate unmarked account in the tests: it marks itself at the end, so it never stays counted.
    const real = await guest(false)
    try {
      await real.rpc('note_play')
      const after = await stats()
      expect(after.totals.players).toBe(before.totals.players + 1)
      expect(playedOnShownDays(after)).toBe(playedOnShownDays(before) + 1)
      // Following a suggestion counts (one focus set today by this real player).
      await real.rpc('set_birth_year', { p_year: 2000 })
      await real.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['programming'], goals: [], difficulty: 3 })
      const [open] = (await real.rpc('my_topics')).data as { subject: string; topic: string }[]
      expect((await real.rpc('set_focus', { p_subject: open.subject, p_topic: open.topic, p_reason: 'weakest' })).error).toBeNull()
      const followed = await stats()
      expect(followed.days[0].followed).toBe(after.days[0].followed + 1)
      expect(followed.days[0].returned_weak).toBe(after.days[0].returned_weak) // coming back counts 1 to 7 days later
      // Its first look at its missions hands out three regular daily ones (decision #92).
      await real.rpc('my_missions')
      const missions = await stats()
      expect(given(missions)).toBe(given(followed) + 3)
      expect(missions.variety.players).toBeGreaterThanOrEqual(0)
      expect(missions.variety.average === null || typeof missions.variety.average === 'number').toBe(true)
    } finally {
      await real.auth.updateUser({ data: { test: true } })
    }
    expect((await stats()).totals.players).toBe(before.totals.players)
  })
})
