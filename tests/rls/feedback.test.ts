import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
// The owner's admin account from .env.test.local (never committed) reads the inbox.
const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_PASSWORD
const year = new Date().getFullYear()

const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
async function guest(birthYear: number) {
  const c = newClient()
  const { error } = await c.auth.signInAnonymously({ options: { data: { test: true } } })
  if (error) throw error
  await c.rpc('set_birth_year', { p_year: birthYear })
  return c
}
type Send = { category: string; rating?: number; preset?: string; body?: string }
const send = (c: SupabaseClient, f: Send) =>
  c.rpc('send_feedback', { p_category: f.category, p_rating: f.rating ?? null, p_preset: f.preset ?? null, p_body: f.body ?? null, p_screen: '/world', p_device: 'test', p_version: 'test' })
type Item = { id: number; category: string; rating: number | null; preset: string | null; body: string | null; screen: string; age_band: string; status: string }

// Two guest sign-ins only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('send feedback (live project)', () => {
  let child: SupabaseClient
  let teen: SupabaseClient
  let admin: SupabaseClient
  const stamp = `qa ${Date.now().toString(36)}`

  beforeAll(async () => {
    child = await guest(year - 9)
    teen = await guest(year - 15)
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
  })

  it('anyone signed in can send a rating and a preset; under-13s cannot type', async () => {
    expect((await send(child, { category: 'like', rating: 5, preset: 'f01' })).error).toBeNull()
    expect((await send(child, { category: 'bug', body: 'my game broke' })).error?.message).toMatch(/Preset choices only/)
    expect((await send(child, { category: 'bug' })).error?.message).toMatch(/Empty/)
    expect((await send(child, { category: 'nonsense', rating: 3 })).error?.message).toMatch(/Unknown category/)
    expect((await send(child, { category: 'idea', preset: 'f99' })).error?.message).toMatch(/Unknown preset/)
  })

  it('13 and over may type, but never contact details or anything over 500 characters', async () => {
    expect((await send(teen, { category: 'bug', rating: 2, body: `${stamp} the boat ride froze on Science Island` })).error).toBeNull()
    expect((await send(teen, { category: 'other', body: 'call me 012-345 6789' })).error?.message).toMatch(/Not allowed: phone/)
    expect((await send(teen, { category: 'other', body: 'mail me at someone@example.com' })).error?.message).toMatch(/Not allowed: email/)
    expect((await send(teen, { category: 'other', body: 'x'.repeat(501) })).error?.message).toMatch(/Too long/)
  })

  it('five an hour at most, so a stuck button cannot flood the inbox', async () => {
    for (let i = 0; i < 4; i++) await send(teen, { category: 'idea', rating: 4 }) // the teen already sent one
    expect((await send(teen, { category: 'idea', rating: 4 })).error?.message).toMatch(/Too many/)
  })

  it('players cannot read feedback; the admin reads it (with the age band, never the identity) and marks it done', async () => {
    expect((await teen.from('feedback').select('*')).data ?? []).toEqual([])
    expect((await teen.rpc('feedback_inbox')).error?.message).toMatch(/Not allowed/)
    const inbox = (await admin.rpc('feedback_inbox')).data as Item[]
    const mine = inbox.find((f) => f.body?.startsWith(stamp))!
    expect(mine).toMatchObject({ category: 'bug', rating: 2, screen: '/world', age_band: 'teen', status: 'new' })
    expect(Object.keys(mine)).not.toContain('user_id')
    expect((await teen.rpc('close_feedback', { p_id: mine.id })).error?.message).toMatch(/Not allowed/)
    expect((await admin.rpc('close_feedback', { p_id: mine.id })).error).toBeNull()
    const after = (await admin.rpc('feedback_inbox')).data as Item[]
    expect(after.find((f) => f.id === mine.id)).toBeUndefined() // the inbox shows new feedback only
  })
})
