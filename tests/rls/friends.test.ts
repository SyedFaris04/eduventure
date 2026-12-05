import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
// The parent is the owner's admin account from .env.test.local (never committed); its links are removed at the end.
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
type Rights = { can_friend: boolean; can_chat: boolean; can_type: boolean; reason: string | null }
type Friend = { public_id: string; name: string | null; online: boolean; chat: 'typed' | 'phrases' | 'none'; unread: number }
type Mine = { rights: Rights; code: string | null; friends: Friend[]; incoming: { public_id: string }[]; outgoing: { public_id: string }[] }
const mine = async (c: SupabaseClient) => (await c.rpc('my_friends')).data as Mine
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null
const uidOf = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id
const send = (c: SupabaseClient, to: string, m: { phrase?: string; body?: string }) =>
  c.rpc('send_friend_message', { p_public_id: to, p_phrase: m.phrase ?? null, p_body: m.body ?? null })

// Four guest sign-ins only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('friends and friend chat (live project)', () => {
  let adultGuest: SupabaseClient
  let teenA: SupabaseClient
  let teenB: SupabaseClient
  let child: SupabaseClient
  let admin: SupabaseClient
  const ids: string[] = []
  let a: Mine, b: Mine, c: Mine

  beforeAll(async () => {
    adultGuest = await guest(2000)
    teenA = await guest(year - 15)
    teenB = await guest(year - 14)
    child = await guest(year - 9)
    admin = newClient()
    const { error } = await admin.auth.signInWithPassword({ email: adminEmail!, password: adminPassword! })
    if (error) throw error
    for (const kid of [teenA, teenB, child]) {
      const { data } = await kid.rpc('request_guardian_code')
      await admin.rpc('approve_child', { p_code: (data as { code: string }).code, p_confirm: true })
      ids.push(await uidOf(kid))
    }
    a = await mine(teenA)
    b = await mine(teenB)
    c = await mine(child)
  })
  afterAll(async () => {
    for (const id of ids) await admin.rpc('remove_child', { p_child: id })
  })

  it('who may have friends follows the camp board: adult guests and players without a parent may not', async () => {
    const g = await mine(adultGuest)
    expect(g.rights).toMatchObject({ can_friend: false, reason: 'guest' })
    expect(g.code).toBeNull()
    expect(a.rights).toEqual({ can_friend: true, can_chat: true, can_type: true, reason: null })
    expect(c.rights).toEqual({ can_friend: true, can_chat: true, can_type: false, reason: null })
    expect(a.code).toMatch(/^[A-Z2-9]{6}$/)
    expect(await err(adultGuest.rpc('add_friend', { p_code: a.code }))).toMatch(/cannot add friends/)
  })

  it('friends only by code: a request, then the other accepts (or adds back)', async () => {
    expect(await err(teenA.rpc('add_friend', { p_code: 'ZZZZZZ' }))).toMatch(/No player with that code/)
    expect(await err(teenA.rpc('add_friend', { p_code: a.code }))).toMatch(/No player with that code/) // yourself
    expect((await teenA.rpc('add_friend', { p_code: b.code })).data).toEqual({ status: 'requested' })
    expect((await mine(teenB)).incoming).toHaveLength(1)
    const aId = (await mine(teenB)).incoming[0].public_id
    expect(await err(teenB.rpc('answer_friend_request', { p_public_id: aId, p_accept: true }))).toBeNull()
    const friends = (await mine(teenA)).friends
    expect(friends).toHaveLength(1)
    expect(friends[0]).toMatchObject({ chat: 'typed', unread: 0 })
    // The child adds teen A, and A adds the child back: friends at once.
    expect((await child.rpc('add_friend', { p_code: a.code })).data).toEqual({ status: 'requested' })
    expect((await teenA.rpc('add_friend', { p_code: c.code })).data).toEqual({ status: 'friends' })
    expect((await mine(teenA)).friends.map((f) => f.chat).sort()).toEqual(['phrases', 'typed'])
    expect(await err(teenA.rpc('add_friend', { p_code: b.code }))).toMatch(/Already friends/)
  })

  it('teens type filtered text; under-13s, and anyone writing to them, use ready-made phrases', async () => {
    const [bFriend, childFriend] = await Promise.all([mine(teenA)]).then(([m]) => [m.friends.find((f) => f.chat === 'typed')!, m.friends.find((f) => f.chat === 'phrases')!])
    expect(await err(send(teenA, bFriend.public_id, { body: 'Want to study maths after school?' }))).toBeNull()
    expect(await err(send(teenA, bFriend.public_id, { body: 'call me 012 345 6789' }))).toMatch(/Not allowed: phone/)
    expect(await err(send(teenA, bFriend.public_id, { body: 'add me on whatsapp' }))).toMatch(/Not allowed: contact/)
    expect(await err(send(teenA, childFriend.public_id, { body: 'hello there' }))).toMatch(/Ready-made phrases only/)
    expect(await err(send(teenA, childFriend.public_id, { phrase: 'f01' }))).toBeNull()
    expect(await err(send(teenA, childFriend.public_id, { phrase: 'x99' }))).toMatch(/Unknown phrase/)
    const aFromChild = (await mine(child)).friends[0]
    expect(aFromChild).toMatchObject({ chat: 'phrases', unread: 1 })
    expect(await err(send(child, aFromChild.public_id, { body: 'hi' }))).toMatch(/Ready-made phrases only/)
    const chat = (await child.rpc('friend_chat', { p_public_id: aFromChild.public_id })).data as { phrase: string | null; body: string | null; mine: boolean }[]
    expect(chat).toEqual([expect.objectContaining({ phrase: 'f01', body: null, mine: false })])
    expect((await mine(child)).friends[0].unread).toBe(0) // reading the chat marks it read
  })

  it('a parent can turn friend chat off; the friendship stays', async () => {
    const childId = ids[2]
    expect(await err(admin.rpc('set_child_friend_chat', { p_child: childId, p_on: false }))).toBeNull()
    expect((await mine(child)).rights).toMatchObject({ can_friend: true, can_chat: false })
    const aFromChild = (await mine(child)).friends[0]
    expect(await err(send(child, aFromChild.public_id, { phrase: 'f02' }))).toMatch(/cannot chat/)
    expect((await mine(teenA)).friends.find((f) => f.chat === 'none')).toBeTruthy()
    await admin.rpc('set_child_friend_chat', { p_child: childId, p_on: true })
  })

  it('a reported message is hidden from the reader and kept for moderators; nobody reads the tables directly', async () => {
    const aFromB = (await mine(teenB)).friends[0]
    const chat = (await teenB.rpc('friend_chat', { p_public_id: aFromB.public_id })).data as { id: number }[]
    expect(await err(teenB.rpc('report_friend_message', { p_id: chat[0].id, p_reason: 'bad_behaviour' }))).toBeNull()
    expect((await teenB.rpc('friend_chat', { p_public_id: aFromB.public_id })).data).toEqual([])
    for (const t of ['friend_messages', 'friendships', 'friend_requests', 'friend_codes']) expect((await teenA.from(t).select('*')).data ?? []).toEqual([])
    expect(await err(teenA.from('friend_messages').insert({ body: 'x' }))).not.toBeNull()
  })

  it('removing a friend ends the chat', async () => {
    const bId = (await mine(teenA)).friends.find((f) => f.chat === 'typed')!.public_id
    expect(await err(teenA.rpc('remove_friend', { p_public_id: bId }))).toBeNull()
    expect(await err(send(teenA, bId, { phrase: 'f01' }))).toMatch(/Not friends/)
    expect((await mine(teenB)).friends).toEqual([])
  })
})
