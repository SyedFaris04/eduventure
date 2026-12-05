import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const year = new Date().getFullYear()

async function player(birthYear: number) {
  const c = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await c.auth.signInAnonymously({ options: { data: { test: true } } })
  if (error) throw error
  await c.rpc('set_birth_year', { p_year: birthYear })
  return c
}
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null

// Three guests only: Supabase limits guest sign-ins per hour (decision #20).
describe.skipIf(!url || !key)('island visits (live project)', () => {
  let owner: SupabaseClient
  let visitor: SupabaseClient
  let child: SupabaseClient
  let code: string

  beforeAll(async () => {
    owner = await player(2000)
    visitor = await player(2001)
    child = await player(year - 9)
  })

  it('every island has a short code, and visits are closed until the owner opens them', async () => {
    const { data } = await owner.rpc('island_code')
    code = (data as { code: string }).code
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/)
    expect((await owner.rpc('island_code')).data).toMatchObject({ code, open: false })
    expect(await err(visitor.rpc('visit_island', { p_code: code }))).toMatch(/closed to visitors/)
    expect(await err(visitor.rpc('visit_island', { p_code: 'ZZZZZ9' }))).toMatch(/No island with that code/)
  })

  it('once open, a visitor sees the island (no changing it) and may leave one ready-made compliment a day', async () => {
    expect(await err(owner.rpc('set_island_visits', { p_open: true }))).toBeNull()
    const { data, error } = await visitor.rpc('visit_island', { p_code: code })
    expect(error).toBeNull()
    expect(data).toMatchObject({ items: [], buildings: [] }) // a hero name too, once the owner has made a hero
    expect(await err(visitor.rpc('compliment_island', { p_code: code, p_phrase: 'c01' }))).toBeNull()
    expect(await err(visitor.rpc('compliment_island', { p_code: code, p_phrase: 'c02' }))).toMatch(/Already complimented today/)
    expect(await err(visitor.rpc('compliment_island', { p_code: code, p_phrase: 'you are great, call me' }))).toMatch(/Unknown compliment/)
    expect(await err(owner.rpc('compliment_island', { p_code: code, p_phrase: 'c01' }))).toMatch(/your own island/)
  })

  it('the owner sees how many of each compliment, never who sent them', async () => {
    const { data } = await owner.rpc('my_island_compliments')
    expect(data).toEqual([{ phrase: 'c01', count: 1 }])
  })

  it('a child without a linked parent cannot open their island or visit; a block stops visits', async () => {
    expect(await err(child.rpc('set_island_visits', { p_open: true }))).toMatch(/parent/)
    expect(await err(child.rpc('visit_island', { p_code: code }))).toMatch(/parent/)
    const visitorId = ((await visitor.rpc('my_room_card')).data as { public_id: string }).public_id
    await owner.rpc('block_player', { p_public_id: visitorId })
    expect(await err(visitor.rpc('visit_island', { p_code: code }))).toMatch(/closed to visitors/) // a block looks like a closed island
  })

  it('nobody reads or writes the visit tables directly', async () => {
    expect((await visitor.from('island_visit_settings').select('*')).data ?? []).toEqual([])
    expect((await visitor.from('island_compliments').select('*')).data ?? []).toEqual([])
    expect((await visitor.from('island_compliments').insert({ phrase: 'c01' })).error).not.toBeNull()
  })
})
