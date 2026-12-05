import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

// One guest only: Supabase limits guest sign-ins per hour (decision #20).
describe.skipIf(!url || !key)('treasure chests (live project)', () => {
  let a: SupabaseClient
  const open = (place: string, x: number, y: number) => a.rpc('open_chest', { p_place: place, p_x: x, p_y: y })

  beforeAll(async () => {
    a = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await a.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    await a.rpc('set_birth_year', { p_year: 2000 })
  })

  it('a chest pays a small discovery reward once, from the server; a made-up chest pays nothing', async () => {
    const { data, error } = await open('greenhaven', 1, 1)
    expect(error).toBeNull()
    expect(data).toMatchObject({ gold: 20, xp: 10 })
    expect((await open('greenhaven', 1, 1)).error?.message).toMatch(/Already opened/)
    expect((await open('greenhaven', 2, 2)).error?.message).toMatch(/No treasure here/)
  })

  it('players read their own opened chests, never write them, and the Treasure Hunter achievement counts them', async () => {
    expect((await a.from('player_chests').select('place, x, y')).data).toEqual([{ place: 'greenhaven', x: 1, y: 1 }])
    expect((await a.from('player_chests').insert({ place: 'greenhaven', x: 50, y: 45 })).error).not.toBeNull()
    const { data } = await a.rpc('my_achievements')
    expect((data as { id: string; progress: number; goal: number }[]).find((x) => x.id === 'treasure_hunter')).toMatchObject({ progress: 1, goal: 5 })
  })
})
