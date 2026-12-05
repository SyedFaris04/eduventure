import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { rightAnswer as right } from './answers'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Achievement = { id: string; category: string; goal: number; progress: number; earned_at: string | null; new: boolean }
const mine = async (c: SupabaseClient) => {
  const { data, error } = await c.rpc('my_achievements')
  if (error) throw error
  return data as Achievement[]
}
const one = (list: Achievement[], id: string) => list.find((a) => a.id === id)!

async function winBattle(c: SupabaseClient) {
  for (let i = 0; i < 12; i++) {
    const { data: s, error } = await c.rpc('start_encounter', { p_monster: 'sproutling' })
    if (error) throw error
    await wait(1600)
    const { data } = await c.rpc('answer_question', { p_encounter: s.encounter_id, p_answer: right(s.question.id) })
    if (data.state.status === 'won') return
  }
  throw new Error('battle not won')
}

// One guest only: Supabase limits guest sign-ins per hour (decision #20).
describe.skipIf(!url || !key)('achievements (live project)', () => {
  let a: SupabaseClient

  beforeAll(async () => {
    a = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await a.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    await a.rpc('set_birth_year', { p_year: 2000 })
    await a.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['mathematics'], goals: [], difficulty: 3 })
  })

  it('lists every achievement in its category with real progress, and nothing earned for a new player', async () => {
    const list = await mine(a)
    expect(list.length).toBeGreaterThanOrEqual(18)
    expect(new Set(list.map((x) => x.category))).toEqual(new Set(['exploration', 'learning', 'combat', 'collection', 'social', 'events']))
    expect(list.every((x) => x.progress === 0 && x.earned_at === null)).toBe(true)
    expect(one(list, 'monster_hunter')).toMatchObject({ category: 'combat', goal: 10 })
  })

  it('counts what the server saw, and marks an achievement new only the first time it is earned', { timeout: 90_000 }, async () => {
    await winBattle(a)
    let list = await mine(a)
    expect(one(list, 'monster_hunter').progress).toBe(1)
    expect(one(list, 'island_explorer').progress).toBe(1) // a win on Greenhaven
    expect(one(list, 'first_answers').progress).toBeGreaterThanOrEqual(3)
    // A first quest done: the story's talk-and-win steps.
    await a.rpc('story_sync', { p_event: 'talk', p_target: 'elder' })
    await winBattle(a)
    await a.rpc('story_sync', { p_event: 'talk', p_target: 'elder' })
    list = await mine(a)
    expect(one(list, 'first_adventure')).toMatchObject({ progress: 1, new: true })
    expect(one(list, 'first_adventure').earned_at).not.toBeNull()
    expect(one(list, 'collector').progress).toBe(1) // the Leaf Crown from that quest
    const started = Date.now()
    list = await mine(a)
    expect(Date.now() - started).toBeLessThan(2000) // counting every achievement stays quick
    expect(one(list, 'first_adventure')).toMatchObject({ progress: 1, new: false })
  })

  it('players can read their own achievements but never write them, and nobody else can read them', async () => {
    expect((await a.from('player_achievements').insert({ achievement_id: 'all_bosses' })).error).not.toBeNull()
    const own = (await a.from('player_achievements').select('achievement_id')).data!
    expect(own.map((r) => r.achievement_id)).toEqual(['first_adventure'])
    const anon = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    expect((await anon.rpc('my_achievements')).error).not.toBeNull()
    expect((await anon.from('player_achievements').select('*')).data ?? []).toEqual([])
  })
})
