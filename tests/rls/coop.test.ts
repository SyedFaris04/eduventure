import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { rightAnswer as right, wrongAnswer as wrong } from './answers'

// The team boss fight (Phase 6, decision #95): the party leader starts it at the boss, members on that island join
// within 30 seconds, each fighter answers their own questions and has their own 3 hearts, and every right answer
// hits the one shared boss. A win pays each fighter with at least 3 right answers their share of the solo reward.
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
// The parent is the owner's admin account from .env.test.local (never committed); its links are removed at the end.
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const year = new Date().getFullYear()

const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
async function teen(birthYear: number) {
  const c = newClient()
  const { error } = await c.auth.signInAnonymously({ options: { data: { test: true } } })
  if (error) throw error
  await c.rpc('set_birth_year', { p_year: birthYear })
  await c.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['mathematics'], goals: [], difficulty: 3 })
  return c
}
type Fighter = { public_id: string; hearts: number; right: number; status: 'in' | 'out'; leader: boolean; you: boolean }
type State = {
  fight_id: string
  boss_id: string
  status: string
  round: number
  need: number
  progress: number
  fighters: Fighter[]
  feed: { public_id: string; kind: string; emote: string | null }[]
  you: { run_id: string; hearts: number; right: number; status: string; question: { id: string } | null; reward: { xp: number } | null; won: boolean }
}
type Answered = { correct: boolean; totals: { xp: number }; reward: { xp: number } | null; state: State }
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null
const uidOf = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id
const pubOf = async (c: SupabaseClient) => ((await c.rpc('my_room_card')).data as { public_id: string }).public_id
const codeOf = async (c: SupabaseClient) => ((await c.rpc('my_friends')).data as { code: string }).code
const xpOf = async (c: SupabaseClient) => ((await c.from('player_xp').select('xp').single()).data as { xp: number }).xp
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function befriend(x: SupabaseClient, y: SupabaseClient) {
  await x.rpc('add_friend', { p_code: await codeOf(y) })
  await y.rpc('add_friend', { p_code: await codeOf(x) })
}
async function call<T>(c: SupabaseClient, fn: string, args: object) {
  const { data, error } = await c.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}
const here = (c: SupabaseClient) => c.rpc('my_party', { p_place: 'greenhaven', p_slot: 0 })
const state = (c: SupabaseClient, fight: string) => call<State>(c, 'coop_state', { p_fight: fight })
async function answer(c: SupabaseClient, fight: string, ok: boolean) {
  const q = (await state(c, fight)).you.question!
  return call<Answered>(c, 'answer_coop', { p_fight: fight, p_answer: ok ? right(q.id) : wrong(q.id) })
}

// Three guest sign-ins only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('team boss fights (live project)', () => {
  let lead: SupabaseClient
  let pal: SupabaseClient
  let third: SupabaseClient
  let admin: SupabaseClient
  const ids: string[] = []
  let pubLead: string, pubPal: string
  let fight: string
  const xpBefore: Record<string, number> = {}

  beforeAll(async () => {
    lead = await teen(year - 15)
    pal = await teen(year - 14)
    third = await teen(year - 13)
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    for (const kid of [lead, pal, third]) {
      const { data } = await kid.rpc('request_guardian_code')
      await admin.rpc('approve_child', { p_code: (data as { code: string }).code, p_confirm: true })
      ids.push(await uidOf(kid))
    }
    await befriend(lead, pal)
    await befriend(lead, third)
    await befriend(pal, third)
    ;[pubLead, pubPal] = await Promise.all([pubOf(lead), pubOf(pal)])
    for (const c of [pal, third]) {
      await lead.rpc('invite_to_party', { p_public_id: await pubOf(c) })
      const inv = ((await c.rpc('my_party')).data as { invites: { invite_id: string }[] }).invites[0]
      await c.rpc('answer_party_invite', { p_invite: inv.invite_id, p_accept: true })
    }
    for (const c of [lead, pal, third]) await here(c)
    ;[xpBefore.lead, xpBefore.pal, xpBefore.third] = await Promise.all([xpOf(lead), xpOf(pal), xpOf(third)])
  }, 60_000)
  afterAll(async () => {
    for (const c of [lead, pal, third]) await c?.rpc('leave_party')
    for (const id of ids) await admin.rpc('remove_child', { p_child: id })
  })

  it('only the leader starts; members join; the round size follows the fighters', async () => {
    expect(await err(pal.rpc('start_coop', { p_boss: 'guardian' }))).toMatch(/Only the party leader/)
    const formed = await call<State>(lead, 'start_coop', { p_boss: 'guardian' })
    expect(formed.status).toBe('forming')
    fight = formed.fight_id
    await call(pal, 'join_coop', { p_fight: fight })
    await call(third, 'join_coop', { p_fight: fight })
    const begun = await call<State>(lead, 'begin_coop', { p_fight: fight })
    expect(begun).toMatchObject({ status: 'active', round: 1, need: 6, progress: 0 })
    expect(begun.fighters).toHaveLength(3)
    for (const c of [lead, pal, third]) expect((await state(c, fight)).you.question).not.toBeNull()
  })

  it('each answers their own question and every right answer hits the shared boss', async () => {
    await wait(1600)
    expect((await answer(pal, fight, true)).state.progress).toBe(1)
    const seen = await state(lead, fight)
    expect(seen.progress).toBe(1)
    expect(seen.feed[0]).toMatchObject({ public_id: pubPal, kind: 'hit' })
    const missed = await answer(lead, fight, false)
    expect(missed.correct).toBe(false)
    expect(missed.state.you.hearts).toBe(2)
    expect(missed.state.progress).toBe(1)
    expect(await err(pal.rpc('coop_emote', { p_fight: fight, p_emote: 'wave' }))).toBeNull()
    expect(await err(pal.rpc('coop_emote', { p_fight: fight, p_emote: 'wave' }))).toMatch(/Too fast/)
  })

  it('two right answers at once both count', async () => {
    await wait(1600)
    const [a, b] = await Promise.all([answer(lead, fight, true), answer(third, fight, true)])
    expect(a.correct && b.correct).toBe(true)
    expect((await state(pal, fight)).progress).toBe(3)
  })

  it('own hearts: a fighter with none is out, and the rest go on', { timeout: 30_000 }, async () => {
    await wait(1600)
    await answer(third, fight, true)
    let s: State | undefined
    for (let i = 0; i < 3; i++) {
      await wait(1600)
      s = (await answer(third, fight, false)).state
    }
    expect(s!.you).toMatchObject({ hearts: 0, right: 2 })
    expect(s!.status).toBe('active')
    expect(s!.fighters.find((f) => f.you)!.status).toBe('out')
    expect(await err(third.rpc('answer_coop', { p_fight: fight, p_answer: {} }))).toMatch(/out of this fight/)
  })

  it('a solo fight is refused during a team fight', async () => {
    expect(await err(lead.rpc('start_boss', { p_boss: 'guardian' }))).toMatch(/team fight/)
    const run = (await state(lead, fight)).you.run_id
    expect(await err(lead.rpc('answer_boss', { p_run: run, p_answer: {} }))).toMatch(/not found/)
  })

  it('the win is decided once and pays by share, only from 3 right', { timeout: 120_000 }, async () => {
    let s = await state(lead, fight)
    let advanced = false
    let last: Answered[] = []
    while (s.status === 'active') {
      await wait(1600)
      last = await Promise.all([answer(lead, fight, true), answer(pal, fight, true)])
      s = last[1].state.status === 'won' ? last[1].state : last[0].state
      if (!advanced && s.round === 2) {
        advanced = true
        expect(s.need).toBe(4) // two fighters still in when round 2 began
      }
    }
    expect(advanced).toBe(true)
    expect(s.status).toBe('won')
    // The final hit was two answers at once; each was counted, and the fight paid once each.
    expect(last.every((x) => x.correct)).toBe(true)
    for (const [c, who] of [[lead, 'lead'], [pal, 'pal']] as const) {
      const mine = await state(c, fight)
      expect(mine.you.won).toBe(true)
      expect(mine.you.reward).toMatchObject({ xp: 150 })
      expect(mine.you.right).toBeGreaterThanOrEqual(8)
      expect(await xpOf(c)).toBe(xpBefore[who] + 150)
    }
    const third3 = await state(third, fight)
    expect(third3.you).toMatchObject({ won: false, reward: null })
    expect(await xpOf(third)).toBe(xpBefore.third)
    const list = (await call<{ id: string; progress: number }[]>(lead, 'my_achievements', {}))
    expect(list.find((a) => a.id === 'better_together')!.progress).toBe(1)
    expect(list.find((a) => a.id === 'boss_slayer')!.progress).toBeGreaterThanOrEqual(1)
  })

  it('the leader leaving a forming fight cancels it', async () => {
    await Promise.all([here(lead), here(pal)])
    const formed = await call<State>(lead, 'start_coop', { p_boss: 'guardian' })
    expect(((await pal.rpc('my_party')).data as { party: { fight: { id: string } | null } }).party.fight?.id).toBe(formed.fight_id)
    await call(lead, 'leave_coop', { p_fight: formed.fight_id })
    expect(((await pal.rpc('my_party')).data as { party: { fight: unknown } }).party.fight).toBeNull()
  })

  it("leaving a running fight doesn't end it", async () => {
    await Promise.all([here(lead), here(pal)])
    const formed = await call<State>(lead, 'start_coop', { p_boss: 'guardian' })
    await call(pal, 'join_coop', { p_fight: formed.fight_id })
    await call(lead, 'begin_coop', { p_fight: formed.fight_id })
    await call(lead, 'leave_coop', { p_fight: formed.fight_id })
    expect((await state(pal, formed.fight_id)).status).toBe('active')
    await call(pal, 'leave_coop', { p_fight: formed.fight_id })
    expect((await state(pal, formed.fight_id)).status).toBe('lost')
  })
})
