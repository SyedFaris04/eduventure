import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { byId, rightAnswer as right } from './answers'

// Class challenges (Phase 8, decision #97): the class's teacher starts one for that class; members see it in the
// Event Hub and their right answers count. The owner's admin account (from .env.test.local, never committed) plays
// the teacher and the parent; the class is archived and the child's link removed at the end. Milestones, rewards and
// the weekly cap are checked in tests/sql/class-ok.sql.
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const adultEmail = process.env.TEST_ADMIN_EMAIL
const adultPassword = process.env.TEST_ADMIN_PASSWORD
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const newClient = () => createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
const err = async (p: PromiseLike<{ error: { message: string } | null }>) => (await p).error?.message ?? null

type Report = { id: string; kind: string; subject: string; topic: string | null; target: number; status: string; total: number; students: { student_id: string; name: string | null; progress: number; done: boolean }[] }
type Hub = { live: { id: string; kind: string; class_name?: string; objectives: { shared?: boolean; progress: number; mine?: number; helpers?: number }[] }[] }

// One guest sign-in only: Supabase limits them per hour (decision #20).
describe.skipIf(!url || !key || !adultEmail || !adultPassword)('class challenges (live project)', () => {
  let child: SupabaseClient
  let teacher: SupabaseClient
  let childId = ''
  let classId = ''
  beforeAll(async () => {
    child = newClient()
    const { error } = await child.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    await child.rpc('set_birth_year', { p_year: new Date().getFullYear() - 12 })
    await child.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['science'], goals: [], difficulty: 3 })
    childId = (await child.auth.getUser()).data.user!.id
    teacher = newClient()
    const signIn = await teacher.auth.signInWithPassword({ email: adultEmail!, password: adultPassword! })
    if (signIn.error) throw signIn.error
    const made = await teacher.rpc('create_class', { p_name: 'Kelas Cabaran', p_school: null })
    if (made.error) throw made.error
    classId = made.data.id
    const ask = (await child.rpc('request_guardian_code')).data
    await teacher.rpc('approve_child', { p_code: ask.code, p_confirm: true })
    const joined = await child.rpc('join_class', { p_code: made.data.code })
    if (joined.error) throw joined.error
  }, 60_000)
  afterAll(async () => {
    if (classId) await teacher.rpc('archive_class', { p_class: classId })
    if (childId) await teacher.rpc('remove_child', { p_child: childId })
  })

  it("only the class's teacher starts one, within the limits", async () => {
    const start = (c: SupabaseClient, args: object) => c.rpc('start_class_challenge', { p_class: classId, p_kind: 'together', p_subject: 'science', p_topic: null, p_target: 10, p_days: 7, ...args })
    expect(await err(start(child, {}))).toMatch(/Not your class/)
    expect(await err(start(teacher, { p_target: 9 }))).toMatch(/Target out of range/)
    expect(await err(start(teacher, { p_kind: 'each', p_target: 4 }))).toMatch(/Target out of range/)
    expect(await err(start(teacher, { p_days: 6 }))).toMatch(/Choose 3, 7 or 14 days/)
    expect(await err(start(teacher, { p_topic: 'No such topic' }))).toMatch(/Unknown subject or topic/)
    expect(await err(start(teacher, { p_kind: 'everyone' }))).not.toBeNull()
  })

  it('a class goal: the report, one at a time, the Event Hub card, and a right answer counting', { timeout: 120_000 }, async () => {
    const { data: s } = await child.rpc('start_encounter', { p_monster: 'hornbill' })
    const q = byId.get(s.question.id)!
    const made = await teacher.rpc('start_class_challenge', { p_class: classId, p_kind: 'together', p_subject: q.subject, p_topic: null, p_target: 10, p_days: 7 })
    expect(made.error).toBeNull()
    const report = made.data as Report
    expect(report).toMatchObject({ kind: 'together', subject: q.subject, target: 10, status: 'live', total: 0 })
    expect(report.students).toEqual([expect.objectContaining({ student_id: childId, progress: 0, done: false })])
    expect(await err(teacher.rpc('start_class_challenge', { p_class: classId, p_kind: 'each', p_subject: q.subject, p_topic: null, p_target: 15, p_days: 3 }))).toMatch(
      /This class already has a challenge on/,
    )

    const hub = (await child.rpc('my_events', { p_lang: 'en' })).data as Hub
    const card = hub.live.find((e) => e.id === report.id)!
    expect(card).toMatchObject({ kind: 'class', class_name: 'Kelas Cabaran' })
    expect(card.objectives[0]).toMatchObject({ shared: true, progress: 0, mine: 0, helpers: 0 })
    expect(JSON.stringify(card)).not.toMatch(/student_id|students/) // no classmates in a student's card

    await wait(1600)
    expect((await child.rpc('answer_question', { p_encounter: s.encounter_id, p_answer: right(q.id) })).error).toBeNull()
    await child.rpc('flee_encounter', { p_encounter: s.encounter_id })
    const after = (await teacher.rpc('class_challenge', { p_class: classId })).data as Report
    expect(after.total).toBe(1)
    expect(after.students[0]).toMatchObject({ progress: 1, done: false })
  })

  it('only the teacher ends it; ended, it stays as the last challenge', async () => {
    const live = (await teacher.rpc('class_challenge', { p_class: classId })).data as Report
    expect(await err(child.rpc('end_class_challenge', { p_event: live.id }))).toMatch(/Not your challenge/)
    expect(await err(teacher.rpc('end_class_challenge', { p_event: live.id }))).toBeNull()
    expect(((await teacher.rpc('class_challenge', { p_class: classId })).data as Report).status).toBe('ended')
    expect(((await child.rpc('my_events', { p_lang: 'en' })).data as Hub).live.some((e) => e.id === live.id)).toBe(false)
  })
})
