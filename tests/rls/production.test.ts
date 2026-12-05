import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

type Building = { id: string; resource: string; unlock_level: number; level: number; per_hour: number; capacity: number; stored: number; next: { level: number; gold: number; wood: number; stone: number } | null }

// One guest only: Supabase limits guest sign-ins per hour (decision #20). The guest earns its gold and level 2 from
// the treasure chests (15 × 20 gold, 150 XP).
describe.skipIf(!url || !key)('island production buildings (live project)', () => {
  let a: SupabaseClient
  const mine = async () => (await a.rpc('my_buildings')).data as Building[]

  beforeAll(async () => {
    a = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await a.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    await a.rpc('set_birth_year', { p_year: 2000 })
    const chests = [
      ['greenhaven', 1, 1], ['greenhaven', 50, 45], ['greenhaven', 1, 49],
      ['science_island', 8, 4], ['science_island', 58, 53], ['science_island', 1, 55],
      ['mathematics_mountains', 29, 42], ['mathematics_mountains', 58, 1], ['mathematics_mountains', 1, 1],
      ['technology_city', 7, 5], ['technology_city', 58, 53], ['technology_city', 1, 58],
      ['language_kingdom', 4, 1], ['language_kingdom', 58, 53], ['language_kingdom', 1, 58],
    ] as const
    for (const [p_place, p_x, p_y] of chests) await a.rpc('open_chest', { p_place, p_x, p_y })
  })

  it('lists the four buildings, none owned yet, each with its price and the level it opens at', async () => {
    const list = await mine()
    expect(list.map((b) => [b.id, b.resource])).toEqual([['lumber_camp', 'wood'], ['stone_quarry', 'stone'], ['herb_garden', 'herbs'], ['gold_mine', 'gold']])
    expect(list.every((b) => b.level === 0 && b.stored === 0 && b.next?.level === 1)).toBe(true)
    expect(list.find((b) => b.id === 'gold_mine')!.unlock_level).toBe(5)
  })

  it('a building is bought once, with gold, from the level it opens at', async () => {
    expect((await a.rpc('buy_building', { p_building: 'gold_mine' })).error?.message).toMatch(/level 5/)
    expect((await a.rpc('buy_building', { p_building: 'castle' })).error?.message).toMatch(/No such building/)
    const { data, error } = await a.rpc('buy_building', { p_building: 'lumber_camp' })
    expect(error).toBeNull()
    expect(data).toMatchObject({ level: 1, gold: 300 - 150 })
    expect((await a.rpc('buy_building', { p_building: 'lumber_camp' })).error?.message).toMatch(/Already built/)
    const camp = (await mine()).find((b) => b.id === 'lumber_camp')!
    expect(camp).toMatchObject({ level: 1, per_hour: 6, capacity: 40, stored: 0, next: { level: 2, gold: 200, stone: 20, per_hour: 8, capacity: 60 } })
  })

  it('collecting needs something made; upgrading needs the gold and materials; nothing else can be touched', async () => {
    expect((await a.rpc('collect_building', { p_building: 'lumber_camp' })).error?.message).toMatch(/Nothing to collect yet/)
    expect((await a.rpc('collect_building', { p_building: 'stone_quarry' })).error?.message).toMatch(/Not built/)
    expect((await a.rpc('upgrade_building', { p_building: 'lumber_camp' })).error?.message).toMatch(/Not enough/)
    expect((await a.from('player_buildings').update({ level: 5 }).eq('building', 'lumber_camp').select()).data ?? []).toEqual([])
    expect((await a.from('player_buildings').insert({ building: 'stone_quarry', level: 5 })).error).not.toBeNull()
    expect((await mine()).find((b) => b.id === 'lumber_camp')!.level).toBe(1)
  })

  it('makes its resource steadily, up to its storage, then stops (the same sum the panel shows)', async () => {
    const pending = async (p_seconds: number) => (await a.rpc('production_pending', { p_per_hour: 6, p_capacity: 40, p_seconds })).data
    expect(await pending(0)).toBe(0)
    expect(await pending(599)).toBe(0)
    expect(await pending(600)).toBe(1)
    expect(await pending(3600 * 2)).toBe(12)
    expect(await pending(3600 * 100)).toBe(40)
  })
})
