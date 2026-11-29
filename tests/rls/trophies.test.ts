import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { rightAnswer as right } from './answers'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

// One guest only: Supabase limits guest sign-ins per hour (decision #20).
describe.skipIf(!url || !key)('boss trophies on My island (live project)', () => {
  let a: SupabaseClient
  const place = (item: string, x: number, y: number) => a.rpc('place_island_item', { p_item: item, p_x: x, p_y: y, p_rot: 0 })

  beforeAll(async () => {
    a = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await a.auth.signInAnonymously()
    if (error) throw error
    await a.rpc('set_birth_year', { p_year: 2000 })
    await a.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['mathematics'], goals: [], difficulty: 3 })
  })

  it('each boss has a trophy in the catalogue, free of materials', async () => {
    const { data } = await a.from('island_catalog').select('id, category, cost, boss').eq('category', 'trophies').order('sort')
    expect(data!.map((r) => [r.id, r.boss])).toEqual([
      ['trophy_guardian', 'guardian'], ['trophy_rafflesia', 'raja_rafflesia'], ['trophy_abacus', 'abacus_titan'], ['trophy_glitch', 'glitch_golem'], ['trophy_lexicon', 'lexicon_dragon'],
    ])
    expect(data!.every((r) => Object.keys(r.cost).length === 0)).toBe(true)
  })

  it('a trophy needs its boss beaten, costs nothing, and stands on the island once', { timeout: 150_000 }, async () => {
    expect((await place('trophy_guardian', 6, 6)).error?.message).toMatch(/Beat the boss first/)
    let { data: state } = await a.rpc('start_boss')
    for (let i = 0; i < 12 && state.status === 'active'; i++) {
      await wait(1600)
      const { data, error } = await a.rpc('answer_boss', { p_run: state.run_id, p_answer: right(state.question.id) })
      expect(error).toBeNull()
      state = data.state
    }
    expect(state.status).toBe('won')
    const first = await place('trophy_guardian', 6, 6)
    expect(first.error).toBeNull()
    expect(Object.values((first.data as { materials: Record<string, number> }).materials).every((n) => n === 0)).toBe(true)
    expect((await place('trophy_guardian', 10, 10)).error?.message).toMatch(/already placed/)
    expect((await place('trophy_rafflesia', 10, 10)).error?.message).toMatch(/Beat the boss first/) // another boss's trophy
  })
})
