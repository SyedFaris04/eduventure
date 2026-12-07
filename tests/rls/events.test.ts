import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { rightAnswer as right } from './answers'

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
type Report = { players: number; history: { action: string }[] }
type Goal = { idx: number; kind: string; target: number; progress: number }
type PlayerEvent = { id: string; kind: string; status: string; objectives?: Goal[]; complete?: boolean; claimed?: boolean; can_claim?: boolean }
type MyEvents = { live: PlayerEvent[]; upcoming: PlayerEvent[]; past: PlayerEvent[] }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** One right answer in a sproutling battle; returns the battle's state. */
async function answerRight(c: SupabaseClient) {
  const { data: s, error } = await c.rpc('start_encounter', { p_monster: 'sproutling' })
  if (error) throw error
  await wait(1600)
  const { data, error: e2 } = await c.rpc('answer_question', { p_encounter: s.encounter_id, p_answer: right(s.question.id) })
  if (e2) throw e2
  return data.state as { status: string }
}
async function winBattle(c: SupabaseClient) {
  for (let i = 0; i < 12; i++) if ((await answerRight(c)).status === 'won') return
  throw new Error('battle not won')
}
const myEvents = async (c: SupabaseClient) => {
  const { data, error } = await c.rpc('my_events')
  if (error) throw error
  return data as MyEvents
}
const all = (m: MyEvents) => [...m.live, ...m.upcoming, ...m.past]

// Two guests only: Supabase limits guest sign-ins per hour (decision #20).
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('events (live project)', () => {
  let admin: SupabaseClient
  let player: SupabaseClient
  let child: SupabaseClient
  beforeAll(async () => {
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    player = await guest()
    child = await guest(new Date().getFullYear() - 10)
  })
  afterAll(async () => {
    if (main) await admin?.rpc('admin_end_event', { p_id: main.id })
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
    // Each question counts once, so a topic goal can't ask for more right answers than the topic has questions.
    expect((await save(testEvent({ objectives: [{ kind: 'answer_topic', subject_id: 'mathematics', topic: 'Fractions', target: 150 }] })))
      .error?.message).toMatch(/Only \d+ questions there/)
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

  const scheduled = async (over: Record<string, unknown> = {}) => {
    const ev = testEvent(over)
    expect((await save(ev)).error).toBeNull()
    expect((await admin.rpc('admin_schedule_event', { p_id: ev.id })).error).toBeNull()
    return ev
  }
  const players = async (id: string) => ((await admin.rpc('admin_event_report', { p_id: id })).data as Report).players

  let main: ReturnType<typeof testEvent>
  it('late joining: a player who starts after the event began completes it and claims once', { timeout: 120_000 }, async () => {
    main = await scheduled({ objectives: [{ kind: 'answer_correct', target: 2 }, { kind: 'defeat_monsters', target: 1 }], reward_item: 'leaf_crown' })
    const mine = async () => (await myEvents(player)).live.find((e) => e.id === main.id)!
    expect((await mine()).objectives!.every((g) => g.progress === 0)).toBe(true)
    for (let i = 0; i < 3 && !(await mine()).complete; i++) await winBattle(player)
    const ev = await mine()
    expect(ev.objectives!.every((g) => g.progress >= g.target)).toBe(true)
    expect(ev).toMatchObject({ complete: true, claimed: false, can_claim: true })

    const xp = async () => Number((await player.from('player_xp').select('xp').single()).data!.xp)
    const gold = async () => Number((await player.from('player_wallets').select('gold').single()).data!.gold)
    const [xp0, gold0] = [await xp(), await gold()]
    const { data, error } = await player.rpc('claim_event_reward', { p_event: main.id })
    expect(error).toBeNull()
    expect(data).toMatchObject({ xp: 50, gold: 20, item: 'leaf_crown' })
    expect(await xp()).toBe(xp0 + 50)
    expect(await gold()).toBe(gold0 + 20)
    expect((await player.from('player_items').select('item_id').eq('item_id', 'leaf_crown')).data).toHaveLength(1)
    expect((await player.rpc('claim_event_reward', { p_event: main.id })).error?.message).toMatch(/already claimed/)
    expect(await mine()).toMatchObject({ claimed: true, can_claim: false })
  })

  it('claim before finishing is refused', async () => {
    expect((await child.rpc('claim_event_reward', { p_event: main.id })).error?.message).toMatch(/Not finished yet/)
  })

  it('eligibility is enforced', { timeout: 60_000 }, async () => {
    const adults = await scheduled({ age_bands: ['adult'] })
    const levelFive = await scheduled({ min_level: 5 })
    const seen = all(await myEvents(child)).map((e) => e.id)
    expect(seen).not.toContain(adults.id)
    expect(seen).not.toContain(levelFive.id)
    expect(seen).toContain(main.id)
    await answerRight(child)
    expect(await players(adults.id)).toBe(0)
    expect((await child.rpc('claim_event_reward', { p_event: adults.id })).error?.message).toMatch(/Not your event/)
    for (const id of [adults.id, levelFive.id]) await admin.rpc('admin_end_event', { p_id: id })
  })

  it("the server's clock decides", { timeout: 60_000 }, async () => {
    const tomorrow = await scheduled({ starts_at: iso(24 * 3600_000), ends_at: iso(48 * 3600_000) })
    const over = await scheduled()
    await admin.rpc('admin_end_event', { p_id: over.id })
    const m = await myEvents(player)
    expect(m.upcoming.map((e) => e.id)).toContain(tomorrow.id)
    expect(m.live.map((e) => e.id)).not.toContain(over.id)
    await answerRight(player)
    expect(await players(tomorrow.id)).toBe(0)
    expect(await players(over.id)).toBe(0)
    await admin.rpc('admin_end_event', { p_id: tomorrow.id })
  })

  it('a draft is invisible to players', async () => {
    const draft = testEvent()
    await save(draft)
    expect(all(await myEvents(player)).map((e) => e.id)).not.toContain(draft.id)
    await admin.rpc('admin_delete_event', { p_id: draft.id })
  })
})
