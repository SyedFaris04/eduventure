import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Parties (Phase 6, decision #95): friends added by code team up, 2–4 at a time. Every member must be friends with
// every other member, the friend rules decide who may join, and party lines follow each player's chat level.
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
type Member = { public_id: string; name: string | null; leader: boolean; online: boolean; place: string | null; slot: number | null; you: boolean }
type Party = {
  party: { id: string; can_say: boolean; members: Member[]; lines: { public_id: string; line: string }[] } | null
  invites: { invite_id: string; from: { public_id: string }; expires_at: string }[]
}
const myParty = async (c: SupabaseClient, place: string | null = null, slot: number | null = null) => {
  const { data, error } = await c.rpc('my_party', { p_place: place, p_slot: slot })
  if (error) throw error
  return data as Party
}
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null
const uidOf = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id
const pubOf = async (c: SupabaseClient) => ((await c.rpc('my_room_card')).data as { public_id: string }).public_id
const codeOf = async (c: SupabaseClient) => ((await c.rpc('my_friends')).data as { code: string }).code
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function befriend(x: SupabaseClient, y: SupabaseClient) {
  await x.rpc('add_friend', { p_code: await codeOf(y) })
  await y.rpc('add_friend', { p_code: await codeOf(x) })
}
const invite = (from: SupabaseClient, to: string) => from.rpc('invite_to_party', { p_public_id: to })
async function accept(c: SupabaseClient) {
  const inv = (await myParty(c)).invites[0]
  return err(c.rpc('answer_party_invite', { p_invite: inv.invite_id, p_accept: true }))
}

// Four guest sign-ins only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key || !adminEmail || !adminPassword)('parties (live project)', () => {
  let adultGuest: SupabaseClient
  let teenA: SupabaseClient
  let teenB: SupabaseClient
  let child: SupabaseClient
  let admin: SupabaseClient
  const ids: string[] = []
  let pubA: string, pubB: string, pubC: string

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
    await befriend(teenA, teenB)
    await befriend(teenA, child)
    await befriend(teenB, child)
    ;[pubA, pubB, pubC] = await Promise.all([pubOf(teenA), pubOf(teenB), pubOf(child)])
  })
  afterAll(async () => {
    for (const c of [teenA, teenB, child]) await c?.rpc('leave_party')
    for (const id of ids) await admin.rpc('remove_child', { p_child: id })
  })

  it("adult guests can't party, and players who can't have friends can't be invited", async () => {
    expect(await err(invite(adultGuest, pubA))).toMatch(/cannot join parties/)
    // A stranger hears only that they aren't friends, never why else they couldn't join (decision #95, clean-up).
    expect(await err(invite(teenA, await pubOf(adultGuest)))).toMatch(/Only friends can be invited/)
    expect((await myParty(teenA)).party).toBeNull()
  })

  it('an invitation makes a party; accepting joins it', async () => {
    expect(await err(invite(teenA, pubB))).toBeNull()
    const waiting = await myParty(teenB)
    expect(waiting.invites).toHaveLength(1)
    expect(waiting.invites[0].from.public_id).toBe(pubA)
    expect(await accept(teenB)).toBeNull()
    for (const c of [teenA, teenB]) {
      const p = (await myParty(c)).party!
      expect(p.members).toHaveLength(2)
      expect(p.members.find((m) => m.public_id === pubA)).toMatchObject({ leader: true, online: true })
      expect(p.members.find((m) => m.public_id === pubB)).toMatchObject({ leader: false, online: true })
    }
  })

  it('every member must be friends with every other member', async () => {
    expect(await err(teenB.rpc('remove_friend', { p_public_id: pubC }))).toBeNull()
    expect(await err(invite(teenA, pubC))).toMatch(/Only friends/)
    await befriend(teenB, child)
  })

  it('one party each, and one waiting invitation per pair', async () => {
    expect(await err(invite(teenA, pubB))).toMatch(/Already in your party/)
    expect(await err(invite(teenA, pubC))).toBeNull()
    expect(await err(invite(teenA, pubC))).toMatch(/Already invited/)
  })

  it("party lines follow each player's chat level", async () => {
    expect(await accept(child)).toBeNull()
    expect(await err(teenA.rpc('say_party', { p_line: 'ready' }))).toBeNull()
    expect((await myParty(teenB)).party!.lines[0]).toMatchObject({ public_id: pubA, line: 'ready' })
    expect(await err(teenA.rpc('say_party', { p_line: 'thanks' }))).toMatch(/Too fast/)
    await wait(3100)
    expect(await err(teenA.rpc('say_party', { p_line: 'hello' }))).toMatch(/Unknown line/)
    // A parent turns the child's friend chat off: the child neither sends nor sees lines.
    await admin.rpc('set_child_friend_chat', { p_child: ids[2], p_on: false })
    const p = (await myParty(child)).party!
    expect(p.can_say).toBe(false)
    expect(p.lines).toEqual([])
    expect(await err(child.rpc('say_party', { p_line: 'ready' }))).toMatch(/Chat is off/)
    await admin.rpc('set_child_friend_chat', { p_child: ids[2], p_on: true })
    expect((await myParty(child)).party!.can_say).toBe(true)
  })

  it('places are kept only for the five islands, and shown to the party', async () => {
    await myParty(teenA, 'science_island', 2)
    await myParty(teenB, 'my_island', 3)
    expect((await myParty(teenB, 'my_island', 3)).party!.members.find((m) => m.public_id === pubA)).toMatchObject({ place: 'science_island', slot: 2 })
    expect((await myParty(teenA, 'science_island', 2)).party!.members.find((m) => m.public_id === pubB)).toMatchObject({ place: null })
  })

  it('a child a parent hides leaves the party at the next poll', async () => {
    await admin.rpc('set_child_visible', { p_child: ids[2], p_visible: false })
    expect((await myParty(teenA)).party!.members.map((m) => m.public_id)).not.toContain(pubC)
    expect((await myParty(child)).party).toBeNull()
    await admin.rpc('set_child_visible', { p_child: ids[2], p_visible: true })
  })

  it('when the leader leaves, the member who joined first leads', async () => {
    expect(await err(invite(teenB, pubC))).toBeNull()
    expect(await accept(child)).toBeNull()
    expect(await err(teenA.rpc('leave_party'))).toBeNull()
    const p = (await myParty(teenB)).party!
    expect(p.members.map((m) => m.public_id).sort()).toEqual([pubB, pubC].sort())
    expect(p.members.find((m) => m.public_id === pubB)!.leader).toBe(true)
    expect((await myParty(teenA)).party).toBeNull()
  })

  it('blocking a member removes the blocked player; a party of one ends', async () => {
    expect(await err(teenB.rpc('block_player', { p_public_id: pubC }))).toBeNull()
    expect((await myParty(child)).party).toBeNull()
    expect((await myParty(teenB)).party).toBeNull()
  })
})
