import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { rightAnswer as right } from './answers'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
type Mission = { id: string; template_id: string; period: string; slot: string | null; progress: number; target: number; completed: boolean; claimed: boolean; festival?: string | null; can_swap: boolean; swapped: boolean }
// The three regular missions of a period (decision #92): not festival ones, not the Returning revision mission.
const regular = (m: Mission[], period: string) => m.filter((x) => x.period === period && !x.festival && x.template_id !== 'd_returning_3')

describe.skipIf(!url || !key)('missions and streaks (live project)', () => {
  let c: SupabaseClient
  let other: SupabaseClient
  const missions = async () => (await c.rpc('my_missions')).data as Mission[]

  beforeAll(async () => {
    c = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    other = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    for (const x of [c, other]) {
      const { error } = await x.auth.signInAnonymously({ options: { data: { test: true } } })
      if (error) throw error
      await x.rpc('set_birth_year', { p_year: 2000 })
      await x.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['mathematics'], goals: [], difficulty: 3 })
    }
  })

  it('two calls at the start of a period make one set, not two', async () => {
    const sets = await Promise.all(Array.from({ length: 4 }, async () => (await other.rpc('my_missions')).data as Mission[]))
    for (const m of sets) expect(regular(m, 'daily').map((x) => x.id).sort()).toEqual(regular(sets[0], 'daily').map((x) => x.id).sort())
    expect(regular(sets[0], 'daily')).toHaveLength(3)
  })

  it('gives every player 3 daily and 3 weekly missions, one per slot, starting at zero', async () => {
    const m = await missions()
    for (const period of ['daily', 'weekly']) {
      const set = regular(m, period)
      expect(set.map((x) => x.slot).sort(), period).toEqual(['learning', 'new', 'recent'])
      // A new player has no recent play: the recent slot is the battle mission.
      expect(set.find((x) => x.slot === 'recent')!.template_id).toBe(period === 'daily' ? 'd_defeat_3' : 'w_defeat_12')
      expect(set.every((x) => x.progress === 0 && !x.completed && !x.claimed)).toBe(true)
    }
    expect((await missions()).map((x) => x.id)).toEqual(m.map((x) => x.id)) // asking again does not create more
  })

  it('cannot claim an unfinished mission or somebody else’s', async () => {
    const m = await missions()
    expect((await c.rpc('claim_mission', { p_id: m[0].id })).error?.message).toMatch(/not complete/i)
    expect((await other.rpc('claim_mission', { p_id: m[0].id })).error?.message).toMatch(/not found/i)
  })

  it('counts correct answers and defeated monsters on the server, then pays a claim exactly once', { timeout: 120_000 }, async () => {
    // The learning missions (10 right, or 5 right in mathematics: this player's only subject) both count right answers.
    const learning = (m: Mission[]) => regular(m, 'daily').find((x) => x.slot === 'learning')!
    let completedSeen: string[] = []
    for (let i = 0; i < 16; i++) {
      const { data: s } = await c.rpc('start_encounter', { p_monster: 'sproutling' })
      await wait(1600)
      const { data } = await c.rpc('answer_question', { p_encounter: s.encounter_id, p_answer: right(s.question.id) })
      completedSeen = completedSeen.concat(data.missions_completed ?? [])
      if (learning(await missions()).completed) break
    }
    const m = await missions()
    const done = learning(m)
    expect(done).toMatchObject({ progress: done.target, completed: true, claimed: false })
    expect(completedSeen).toContain(done.template_id)
    expect(m.find((x) => x.template_id === 'd_defeat_3')!.progress).toBeGreaterThan(0)
    expect(regular(m, 'weekly').find((x) => x.slot === 'learning')!.progress).toBe(done.target)

    const before = (await c.from('player_wallets').select('gold').single()).data!.gold
    const claim = await c.rpc('claim_mission', { p_id: done.id })
    expect(claim.error).toBeNull()
    const after = (await c.from('player_wallets').select('gold').single()).data!.gold
    expect(Number(after)).toBe(Number(before) + claim.data.gold)
    expect((await c.rpc('claim_mission', { p_id: done.id })).error?.message).toMatch(/already claimed/i)
  })

  it('one swap a day, within the slot, never back to the same mission', async () => {
    const before = (await other.rpc('my_missions')).data as Mission[]
    const pick = regular(before, 'daily').find((x) => x.slot === 'new')!
    expect(pick.can_swap).toBe(true)
    const { data, error } = await other.rpc('swap_mission', { p_id: pick.id })
    expect(error).toBeNull()
    expect(data).toMatchObject({ id: pick.id, slot: 'new', progress: 0, swapped: true, can_swap: false })
    expect(data.template_id).not.toBe(pick.template_id)
    const after = (await other.rpc('my_missions')).data as Mission[]
    expect(after.filter((x) => x.template_id === data.template_id)).toHaveLength(1)
    const recent = regular(after, 'daily').find((x) => x.slot === 'recent')!
    expect(recent.can_swap).toBe(false)
    expect((await other.rpc('swap_mission', { p_id: recent.id })).error?.message).toMatch(/One swap a day/)
  })

  it("a weekly mission, another player's, or a finished one can't be swapped", async () => {
    const mine = (await missions()) as Mission[]
    expect((await c.rpc('swap_mission', { p_id: regular(mine, 'weekly')[0].id })).error?.message).toMatch(/Only today/)
    expect((await other.rpc('swap_mission', { p_id: regular(mine, 'daily')[0].id })).error?.message).toMatch(/not found/i)
    const done = mine.find((x) => x.claimed)!
    expect((await c.rpc('swap_mission', { p_id: done.id })).error?.message).toMatch(/Finished/)
  })

  it('tracks a learning streak that started today', async () => {
    const { data } = await c.rpc('my_streak')
    expect(data).toMatchObject({ current: 1, today_done: true })
    const { data: fresh } = await other.rpc('my_streak')
    expect(fresh).toMatchObject({ current: 0, today_done: false })
  })

  it('rejects an invalid time zone', async () => {
    const { error } = await c.from('user_settings').update({ timezone: 'Mars/Olympus' }).eq('user_id', (await c.auth.getUser()).data.user!.id)
    expect(error?.message).toMatch(/time zone/i)
  })
})
