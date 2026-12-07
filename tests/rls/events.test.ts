import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
// The owner's admin account (in .env.test.local, never committed). Every event made here is test_only, so real
// players never see it.
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })

async function guest(birthYear = 2000) {
  const c = newClient()
  const { error } = await c.auth.signInAnonymously({ options: { data: { test: true } } })
  if (error) throw error
  await c.rpc('set_birth_year', { p_year: birthYear })
  await c.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['mathematics'], goals: [], difficulty: 3 })
  return c
}

const iso = (fromNowMs: number) => new Date(Date.now() + fromNowMs).toISOString()
let n = 0
/** A test-only challenge that started a minute ago and ends in two hours. */
const testEvent = (over: Record<string, unknown> = {}) => ({
  id: `test_ev_${Date.now()}_${n++}`,
  name_en: 'Test event', name_ms: 'Acara ujian', description_en: 'A test event.', description_ms: 'Acara ujian.',
  starts_at: iso(-60_000), ends_at: iso(2 * 3600_000), min_level: 1, max_level: null, age_bands: ['under13', 'teen', 'adult'],
  objectives: [{ kind: 'answer_correct', target: 2 }], reward_xp: 50, reward_gold: 20, reward_item: null, test_only: true,
  ...over,
})

type AdminEvent = { id: string; status: string; objectives: { idx: number; kind: string; target: number }[] }
type Report = { history: { action: string }[] }

describe.skipIf(!url || !key || !adminEmail || !adminPassword)('events: admin', () => {
  let admin: SupabaseClient
  let player: SupabaseClient
  beforeAll(async () => {
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    player = await guest()
  })

  const save = (p: object) => admin.rpc('admin_save_event', { p })
  const find = async (id: string) => ((await admin.rpc('admin_events')).data as AdminEvent[]).find((e) => e.id === id)

  it('only admins manage events', async () => {
    const calls = [
      player.rpc('admin_save_event', { p: testEvent() }),
      player.rpc('admin_schedule_event', { p_id: 'cny_2027' }),
      player.rpc('admin_end_event', { p_id: 'cny_2027' }),
      player.rpc('admin_delete_event', { p_id: 'cny_2027' }),
      player.rpc('admin_preview_event', { p_id: 'cny_2027' }),
      player.rpc('admin_events'),
      player.rpc('admin_event_report', { p_id: 'cny_2027' }),
    ]
    for (const { error } of await Promise.all(calls)) {
      expect(error?.code).toBe('42501')
      expect(error?.message).toMatch(/Admins only/)
    }
  })

  it('saving is checked', async () => {
    const goal = { kind: 'answer_correct', target: 2 }
    expect((await save(testEvent({ objectives: [goal, goal, goal, goal] }))).error?.message).toMatch(/At most 3 goals/)
    expect((await save(testEvent({ reward_xp: 400 }))).error?.message).toMatch(/capped at 300 XP and 150 gold/)
    expect((await save(testEvent({ reward_item: 'pet_marigold' }))).error?.message).toMatch(/can't be a reward/)
    expect((await save(testEvent({ objectives: [{ kind: 'answer_topic', subject_id: 'mathematics', topic: 'No such topic here', target: 5 }] })))
      .error?.message).toMatch(/can't be done/)
  })

  it('a draft, then scheduled, then ended, with its history', async () => {
    const ev = testEvent()
    const { error } = await save(ev)
    expect(error).toBeNull()
    expect((await find(ev.id))?.status).toBe('draft')
    expect((await admin.rpc('admin_schedule_event', { p_id: ev.id })).error).toBeNull()
    expect((await find(ev.id))?.status).toBe('live')
    expect((await admin.rpc('admin_end_event', { p_id: ev.id })).error).toBeNull()
    expect((await find(ev.id))?.status).toBe('ended')
    const { data } = await admin.rpc('admin_event_report', { p_id: ev.id })
    expect((data as Report).history.map((h) => h.action)).toEqual(['event.ended', 'event.scheduled', 'event.created'])
    expect((await save({ ...ev, ends_at: iso(3 * 3600_000) })).error?.message).toMatch(/has ended can't change/)
  })

  it("a live event's goals are locked, its end is not", async () => {
    const ev = testEvent()
    await save(ev)
    await admin.rpc('admin_schedule_event', { p_id: ev.id })
    const changed = await save({ ...ev, objectives: [{ kind: 'answer_correct', target: 5 }] })
    expect(changed.error?.message).toMatch(/goals and rewards can't change/)
    expect((await save({ ...ev, reward_gold: 30 })).error?.message).toMatch(/goals and rewards can't change/)
    const later = iso(5 * 3600_000)
    const { error } = await save({ ...ev, ends_at: later })
    expect(error).toBeNull()
    expect(new Date(((await find(ev.id)) as unknown as { ends_at: string }).ends_at).toISOString()).toBe(later)
    await admin.rpc('admin_end_event', { p_id: ev.id })
  })

  it('only drafts can be deleted', async () => {
    const ev = testEvent()
    await save(ev)
    await admin.rpc('admin_schedule_event', { p_id: ev.id })
    await admin.rpc('admin_end_event', { p_id: ev.id })
    expect((await admin.rpc('admin_delete_event', { p_id: ev.id })).error?.message).toMatch(/Only drafts can be deleted/)
    expect((await admin.rpc('admin_delete_event', { p_id: 'cny_2027' })).error?.message).toMatch(/Only drafts can be deleted/)
    const fresh = testEvent()
    await save(fresh)
    expect((await admin.rpc('admin_delete_event', { p_id: fresh.id })).error).toBeNull()
    expect(await find(fresh.id)).toBeUndefined()
  })

  it("a festival's dates are all that change, and it can't be ended early", async () => {
    const before = (await find('year_end_2027')) as unknown as { starts_at: string; ends_at: string; objectives: unknown[] }
    const { error } = await save({ id: 'year_end_2027', starts_at: before.starts_at, ends_at: before.ends_at, reward_xp: 300, objectives: [{ kind: 'lesson', target: 1 }] })
    expect(error).toBeNull()
    expect(await find('year_end_2027')).toMatchObject({ objectives: [], reward_xp: 0 })
    expect((await admin.rpc('admin_end_event', { p_id: 'year_end_2026' })).error?.message).toMatch(/festival's dates/)
  })
})
