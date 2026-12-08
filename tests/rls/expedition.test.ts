import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// The Lost Treasure Expedition (decision #94) against the live project. Every expedition made here is test_only, so
// real players never see it, and the owner's draft expedition is never touched.
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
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
const newId = () => `test_exp_${Date.now().toString(36)}_${n++}`
/** A test-only Lost Treasure expedition that started a minute ago and ends in a day. */
const testExpedition = (over: Record<string, unknown> = {}) => ({
  id: newId(), kind: 'expedition', expedition: 'lost_treasure', test_only: true, starts_at: iso(-60_000), ends_at: iso(86_400_000), ...over,
})

type AdminEvent = { id: string; kind: string; status: string; name_en: string; expedition: string | null }
type Clue = { idx: number; place: string; x: number; y: number; versions: object; status: string }

describe.skipIf(!url || !key || !adminEmail || !adminPassword)('expedition admin', () => {
  let admin: SupabaseClient
  let player: SupabaseClient
  const made: string[] = []
  beforeAll(async () => {
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    player = await guest()
  })
  afterAll(async () => {
    for (const id of made) await admin?.rpc('admin_end_event', { p_id: id })
  })

  const save = (p: object) => admin.rpc('admin_save_event', { p })
  const find = async (id: string) => ((await admin.rpc('admin_events')).data as AdminEvent[]).find((e) => e.id === id)

  it('only admins manage expeditions and read clues', async () => {
    const calls = [
      await player.rpc('admin_expedition_clues', { p_expedition: 'lost_treasure' }),
      await player.rpc('admin_publish_clue', { p_expedition: 'lost_treasure', p_idx: 1 }),
      await player.rpc('admin_save_event', { p: testExpedition() }),
    ]
    for (const r of calls) expect(r.error?.message).toMatch(/Admins only/)
  })

  it('a test expedition is made, scheduled and ended from /admin', async () => {
    const p = testExpedition()
    made.push(p.id)
    expect((await save(p)).error).toBeNull()
    expect(await find(p.id)).toMatchObject({ kind: 'expedition', expedition: 'lost_treasure', status: 'draft', name_en: 'Lost Treasure Expedition' })
    expect((await admin.rpc('admin_schedule_event', { p_id: p.id })).error).toBeNull()
    expect((await find(p.id))?.status).toBe('live')
    expect((await admin.rpc('admin_end_event', { p_id: p.id })).error).toBeNull()
    expect((await find(p.id))?.status).toBe('ended')
  })

  it("an expedition's edits are limited", async () => {
    const p = testExpedition({ name_en: 'Renamed' })
    made.push(p.id)
    expect((await save(p)).error).toBeNull()
    expect((await find(p.id))?.name_en).toBe('Lost Treasure Expedition')
    expect((await admin.rpc('admin_schedule_event', { p_id: p.id })).error).toBeNull()
    expect((await save({ id: p.id, starts_at: iso(-120_000) })).error?.message).toMatch(/start and who can take part/)
    expect((await save({ id: p.id, ends_at: iso(2 * 86_400_000) })).error).toBeNull()
    expect((await save(testExpedition({ expedition: 'nope' }))).error?.message).toMatch(/Unknown expedition/)
  })

  it("a reward-only item can't be a challenge's reward", async () => {
    const { error } = await save({
      id: newId(), name_en: 'Test event', name_ms: 'Acara ujian', description_en: 'A test event.', description_ms: 'Acara ujian.',
      starts_at: iso(-60_000), ends_at: iso(3600_000), objectives: [{ kind: 'answer_correct', target: 2 }], reward_item: 'explorer_hat', test_only: true,
    })
    expect(error?.message).toMatch(/can't be a reward/)
  })

  it('the clues are listed for the admin', async () => {
    const { data, error } = await admin.rpc('admin_expedition_clues', { p_expedition: 'lost_treasure' })
    expect(error).toBeNull()
    const clues = data as Clue[]
    expect(clues.map((c) => c.idx)).toEqual([1, 2, 3, 4, 5])
    for (const c of clues) expect(c).toMatchObject({ x: expect.any(Number), y: expect.any(Number), versions: expect.any(Object), status: expect.any(String) })
  })
})
