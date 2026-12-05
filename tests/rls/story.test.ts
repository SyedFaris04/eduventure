import { beforeAll, describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { rightAnswer as right } from './answers'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Step = { kind: string; target: string; amount: number }
type Story = {
  quest: { id: string; step: number; steps: Step[]; progress: number } | null
  done: string[]
  reward?: { quest: string; xp: number; gold: number; item: string | null; title: string | null }
}
const sync = async (c: SupabaseClient, event?: string, target?: string) => {
  const { data, error } = await c.rpc('story_sync', { p_event: event ?? null, p_target: target ?? null })
  if (error) throw error
  return data as Story
}

async function winBattle(c: SupabaseClient, monster = 'sproutling') {
  for (let i = 0; i < 12; i++) {
    const { data: s, error } = await c.rpc('start_encounter', { p_monster: monster })
    if (error) throw error
    await wait(1600)
    const { data } = await c.rpc('answer_question', { p_encounter: s.encounter_id, p_answer: right(s.question.id) })
    if (data.state.status === 'won') return
  }
  throw new Error('battle not won')
}

// Real Greenhaven harvest nodes, from the generated node list.
const dir = new URL('../../supabase/migrations/', import.meta.url)
const nodesSql = readFileSync(new URL(readdirSync(dir).filter((f) => f.endsWith('_harvest_nodes.sql')).sort().at(-1)!, dir), 'utf8')
const nodes = (kind: string) => [...nodesSql.matchAll(new RegExp(`\\('greenhaven', (\\d+), (\\d+), '${kind}'`, 'g'))].map((m) => ({ p_place: 'greenhaven', p_x: +m[1], p_y: +m[2] }))
async function slash(c: SupabaseClient, node: { p_place: string; p_x: number; p_y: number }) {
  await wait(1600) // one harvest every 1.5 seconds at most
  const { error } = await c.rpc('slash_harvest', node)
  if (error) throw error
}
const xp = async (c: SupabaseClient) => (await c.from('player_xp').select('xp').single()).data!.xp as number

// One guest only: Supabase limits guest sign-ins per hour (decision #20).
describe.skipIf(!url || !key)('story quests (live project)', () => {
  let a: SupabaseClient

  beforeAll(async () => {
    a = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await a.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    await a.rpc('set_birth_year', { p_year: 2000 })
    await a.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['mathematics'], goals: [], difficulty: 3 })
  })

  it('a new player starts chapter one by meeting Elder Rowan, and only the right step moves the story on', async () => {
    let s = await sync(a)
    expect(s.quest).toMatchObject({ id: 'gh_arrival', step: 1 })
    expect(s.quest!.steps[0]).toMatchObject({ kind: 'talk', target: 'elder' })
    expect(s.done).toEqual([])
    s = await sync(a, 'talk', 'shopkeeper') // the wrong person
    expect(s.quest).toMatchObject({ id: 'gh_arrival', step: 1 })
    s = await sync(a, 'win', 'sproutling') // a battle can't be claimed, only won
    expect(s.quest).toMatchObject({ id: 'gh_arrival', step: 1 })
  })

  it("a battle won before the step began doesn't count; one won during it does", async () => {
    await winBattle(a)
    let s = await sync(a, 'talk', 'elder')
    expect(s.quest).toMatchObject({ id: 'gh_arrival', step: 2, progress: 0 })
    expect(s.quest!.steps[1]).toMatchObject({ kind: 'win', amount: 1 })
    await winBattle(a)
    s = await sync(a)
    expect(s.quest).toMatchObject({ id: 'gh_arrival', step: 3 })
  })

  it('finishing a quest pays its reward once, from the server, and starts the next quest', async () => {
    const before = await xp(a)
    const s = await sync(a, 'talk', 'elder')
    expect(s.reward).toMatchObject({ quest: 'gh_arrival', xp: 30, gold: 20, item: 'leaf_crown' })
    expect(s.done).toEqual(['gh_arrival'])
    expect(s.quest).toMatchObject({ id: 'gh_supplies', step: 1 })
    expect(await xp(a)).toBe(before + 30)
    expect((await a.from('player_items').select('item_id').eq('item_id', 'leaf_crown')).data).toHaveLength(1)
    const again = await sync(a, 'talk', 'elder')
    expect(again.reward).toBeUndefined()
    expect(await xp(a)).toBe(before + 30)
  })

  it("Nori's supplies are handed over for real: the materials are taken, and missing ones keep the step open", async () => {
    let s = await sync(a, 'talk', 'shopkeeper')
    expect(s.quest).toMatchObject({ id: 'gh_supplies', step: 2 })
    expect(s.quest!.steps[1]).toMatchObject({ kind: 'deliver', target: 'wood', amount: 3 })
    s = await sync(a, 'deliver', 'wood')
    expect(s.quest!.step).toBe(2) // no wood yet
    const trees = nodes('harvest_tree')
    await slash(a, trees[0])
    await slash(a, trees[1])
    const wood = async () => ((await a.rpc('my_materials')).data as { materials: Record<string, number> }).materials.wood ?? 0
    const had = await wood()
    expect(had).toBeGreaterThanOrEqual(3)
    s = await sync(a, 'deliver', 'wood')
    expect(s.quest!.step).toBe(3)
    expect(await wood()).toBe(had - 3)
  })

  it('chapter two (Science Island) follows the first voyage, with its own boss and title', async () => {
    const { data } = await a.from('story_quests').select('id, chapter, sort, title').order('sort')
    const ids = data!.map((q) => q.id)
    expect(ids.slice(4, 10)).toEqual(['gh_voyage', 'sc_station', 'sc_samples', 'sc_experiment', 'sc_rafflesia', 'sc_voyage'])
    // Chapters three to five follow, each ending with a voyage; the last one sails home to Greenhaven.
    expect(ids.slice(10).filter((id) => id.endsWith('_voyage'))).toEqual(['mm_voyage', 'tc_voyage', 'lk_voyage'])
    const { data: home } = await a.from('story_steps').select('kind, target').eq('quest_id', 'lk_voyage').eq('step', 2)
    expect(home).toEqual([{ kind: 'sail', target: 'greenhaven' }])
    expect(data!.find((q) => q.id === 'sc_rafflesia')).toMatchObject({ chapter: 'science_island', title: 'forest_guardian' })
    const { data: steps } = await a.from('story_steps').select('kind, target').eq('quest_id', 'sc_rafflesia').eq('step', 2)
    expect(steps).toEqual([{ kind: 'boss', target: 'raja_rafflesia' }])
  })

  it('players can read their own progress but never write it, and nobody else can read it', async () => {
    expect((await a.from('story_progress').insert({ quest_id: 'gh_crystal', step: 3 })).error).not.toBeNull()
    expect((await a.from('story_progress').update({ step: 9 }).eq('quest_id', 'gh_supplies').select()).data ?? []).toEqual([])
    const mine = (await a.from('story_progress').select('quest_id, step')).data!
    expect(mine.map((r) => r.quest_id).sort()).toEqual(['gh_arrival', 'gh_supplies'])
    const other = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    expect((await other.from('story_progress').select('*')).data ?? []).toEqual([])
  })
})
