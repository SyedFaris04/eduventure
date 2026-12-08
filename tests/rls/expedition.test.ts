import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// The Lost Treasure Expedition (decision #94) against the live project. Every expedition made here is test_only, so
// real players never see it, and the owner's draft expedition is never touched.
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })

/** A test guest; a null birth year leaves it unset (the under-13 rules apply). */
async function guest(birthYear: number | null = 2000) {
  const c = newClient()
  const { error } = await c.auth.signInAnonymously({ options: { data: { test: true } } })
  if (error) throw error
  if (birthYear !== null) await c.rpc('set_birth_year', { p_year: birthYear })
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

type Version = { en: string; ms: string; hint_en: string; hint_ms: string }
type FileClue = { idx: number; place: string; spot: { x: number; y: number }; versions: Record<'under13' | 'teen' | 'adult', Version> }
const FILE = (JSON.parse(readFileSync('content/expeditions/lost-treasure.json', 'utf8')) as { clues: FileClue[] }).clues
type MyExpedition = {
  id: string; name: string; ends_at: string; preview: boolean; found: number[]; total: number
  clue: { idx: number; place: string; text: string; hint: string | null } | null; complete: boolean; vault_opened: boolean; can_open_vault: boolean
}
type HubItem = { id: string; kind: string; found?: number; total?: number; complete?: boolean; vault_opened?: boolean }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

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

// Three guests (the hourly guest limit, decision #20): no birth year, 13 to 17, and 18 and over.
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('expedition play', () => {
  let admin: SupabaseClient
  let child: SupabaseClient
  let teen: SupabaseClient
  let adult: SupabaseClient
  const live = testExpedition()
  const adultsOnly = testExpedition({ age_bands: ['adult'] })
  beforeAll(async () => {
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    for (const p of [live, adultsOnly]) {
      const saved = await admin.rpc('admin_save_event', { p })
      if (saved.error) throw saved.error
      const scheduled = await admin.rpc('admin_schedule_event', { p_id: p.id })
      if (scheduled.error) throw scheduled.error
    }
    ;[child, teen, adult] = await Promise.all([guest(null), guest(2011), guest(2000)])
  })
  afterAll(async () => {
    for (const p of [live, adultsOnly]) await admin?.rpc('admin_end_event', { p_id: p.id })
  })

  const mine = async (c: SupabaseClient, lang = 'en') => {
    const { data, error } = await c.rpc('my_expedition', { p_lang: lang })
    if (error) throw error
    return data as MyExpedition | null
  }
  const dig = (c: SupabaseClient, place: string, x: number, y: number, event = live.id) => c.rpc('dig', { p_event: event, p_place: place, p_x: x, p_y: y })
  /** Digs the clue's own spot, after the 2-second limit. */
  const digRight = async (c: SupabaseClient, idx: number) => {
    await wait(2100)
    const f = FILE[idx - 1]
    const { data, error } = await dig(c, f.place, f.spot.x, f.spot.y)
    if (error) throw error
    return data as { found: boolean; found_count: number; complete: boolean }
  }

  it('a wrong dig finds nothing; the hint comes after three; a right dig gives the fragment', async () => {
    expect((await mine(adult))?.id).toBe(live.id)
    const c1 = FILE[0]
    for (let i = 1; i <= 3; i++) {
      if (i > 1) await wait(2100)
      const { data, error } = await dig(adult, c1.place, c1.spot.x + 3, c1.spot.y)
      expect(error).toBeNull()
      expect(data).toMatchObject({ found: false, found_count: 0 })
      const hint = (await mine(adult))?.clue?.hint
      if (i < 3) expect(hint).toBeNull()
      else expect(hint).toBe(c1.versions.adult.hint_en)
    }
    expect(await digRight(adult, 1)).toMatchObject({ found: true, found_count: 1, complete: false })
    const m = await mine(adult)
    expect(m?.found).toEqual([1])
    expect(m?.clue?.idx).toBe(2)
    expect(m?.clue?.hint).toBeNull()
  })

  it('off the clue\'s island, out of order and too fast are refused', async () => {
    await wait(2100)
    expect((await dig(teen, 'science_island', 24, 52)).error?.message).toMatch(/Not on this island/)
    const c3 = FILE[2]
    const { data, error } = await dig(teen, FILE[0].place, c3.spot.x, c3.spot.y)
    expect(error).toBeNull()
    expect(data).toMatchObject({ found: false })
    expect((await dig(teen, FILE[0].place, FILE[0].spot.x, FILE[0].spot.y)).error?.message).toMatch(/Too fast/)
  })

  it('a double tap finds one fragment', async () => {
    await wait(2100)
    const c1 = FILE[0]
    const both = await Promise.all([dig(child, c1.place, c1.spot.x, c1.spot.y), dig(child, c1.place, c1.spot.x, c1.spot.y)])
    expect(both.filter((r) => r.data?.found === true)).toHaveLength(1)
    expect(both.filter((r) => /Too fast/.test(r.error?.message ?? ''))).toHaveLength(1)
    expect((await mine(child))?.found).toEqual([1])
  })

  it('the spots are never sent', async () => {
    for (const c of [child, teen, adult]) expect(JSON.stringify(await mine(c))).not.toMatch(/"(x|y|spot)"/)
  })

  it('the clue matches the age group and the language', async () => {
    const at = async (c: SupabaseClient, lang: string) => {
      const m = await mine(c, lang)
      return { idx: m!.clue!.idx, text: m!.clue!.text }
    }
    const child1 = await at(child, 'en')
    expect(child1.text).toBe(FILE[child1.idx - 1].versions.under13.en)
    const teen1 = await at(teen, 'en')
    expect(teen1.text).toBe(FILE[teen1.idx - 1].versions.teen.en)
    const adultMs = await at(adult, 'ms')
    expect(adultMs.text).toBe(FILE[adultMs.idx - 1].versions.adult.ms)
    const adultJa = await at(adult, 'ja')
    expect(adultJa.text).toBe(FILE[adultJa.idx - 1].versions.adult.en)
  })

  it('the vault needs all five fragments and pays once', async () => {
    expect((await adult.rpc('open_vault', { p_event: live.id })).error?.message).toMatch(/all five/)
    for (let idx = ((await mine(adult))?.found.length ?? 0) + 1; idx <= 5; idx++) await digRight(adult, idx)
    const done = await mine(adult)
    expect(done).toMatchObject({ found: [1, 2, 3, 4, 5], clue: null, complete: true, vault_opened: false, can_open_vault: true })
    const { data, error } = await adult.rpc('open_vault', { p_event: live.id })
    expect(error).toBeNull()
    expect(data).toEqual({ item: 'explorer_hat', achievement: 'treasure_seeker' })
    expect((await adult.rpc('open_vault', { p_event: live.id })).error?.message).toMatch(/Already opened/)
    const hub = (await adult.rpc('my_events')).data as { live: HubItem[] }
    expect(hub.live.find((e) => e.id === live.id)).toMatchObject({ kind: 'expedition', found: 5, total: 5, complete: true, vault_opened: true })
  })

  it("who can't take part can't dig", async () => {
    await wait(2100)
    const c1 = FILE[0]
    expect((await dig(child, c1.place, c1.spot.x, c1.spot.y, adultsOnly.id)).error?.message).toMatch(/isn't on/)
    expect((await mine(child))?.id).not.toBe(adultsOnly.id)
  })
})
