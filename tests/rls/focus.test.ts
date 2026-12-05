import { beforeAll, describe, expect, it } from 'vitest'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { byId, rightAnswer } from './answers'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Topic = { subject: string; topic: string; island: string; questions: number; objectives: string[] }

// One guest sign-in (decision #20). Primary programming has exactly one topic, so every battle answer is on it.
describe.skipIf(!url || !key)('the focus topic (live project)', () => {
  let a: SupabaseClient
  let uid: string
  let topic: Topic
  let set = 0 // set_focus calls that succeeded in this file
  const focus = async (reason = 'new') => {
    const r = await a.rpc('set_focus', { p_subject: topic.subject, p_topic: topic.topic, p_reason: reason })
    if (!r.error) set++
    return r
  }
  const myFocus = async () => (await a.rpc('my_focus')).data as { topic: string; left: number } | null

  beforeAll(async () => {
    a = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await a.auth.signInAnonymously({ options: { data: { test: true } } })
    if (error) throw error
    uid = (await a.auth.getUser()).data.user!.id
    await a.rpc('set_birth_year', { p_year: 2000 })
    await a.from('academic_profiles').insert({ level_id: 'primary', country_code: 'MY', curriculum_id: 'international', language: 'en', subject_ids: ['programming'], goals: [], difficulty: 3 })
  })

  it('my_topics lists the one programming topic open at primary, with its island and objectives', async () => {
    const { data, error } = await a.rpc('my_topics')
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    topic = data[0]
    expect(topic.subject).toBe('programming')
    expect(topic.island).toBe('technology_city')
    expect(topic.questions).toBeGreaterThan(0)
    expect(topic.objectives.length).toBeGreaterThanOrEqual(1)
    expect(topic.objectives.length).toBeLessThanOrEqual(3)
  })

  it("a topic outside the player's subjects or level is refused", async () => {
    const { error } = await a.rpc('set_focus', { p_subject: 'mathematics', p_topic: 'Fractions', p_reason: 'chosen' })
    expect(error?.message).toMatch(/not open to you/)
  })

  it('an unknown reason is refused', async () => {
    expect((await focus('because')).error).not.toBeNull()
  })

  it("the focus ends at the end of the player's own day", async () => {
    expect((await a.from('user_settings').update({ timezone: 'Pacific/Kiritimati' }).eq('user_id', uid).select()).data).toHaveLength(1)
    const { data, error } = await focus()
    expect(error).toBeNull()
    expect(data).toMatchObject({ subject: 'programming', topic: topic.topic, reason: 'new', island: 'technology_city', left: 5 })
    const ends = new Date(data.expires_at)
    expect(ends.getTime() - Date.now()).toBeLessThanOrEqual(24 * 3600_000)
    expect(ends.getTime()).toBeGreaterThan(Date.now())
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Pacific/Kiritimati', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ends)
    expect(clock).toBe('00:00')
  })

  it('the focus counts down with answers on its topic and ends after 5', { timeout: 60_000 }, async () => {
    for (let i = 1; i <= 5; i++) {
      const { data: s, error } = await a.rpc('start_encounter', { p_monster: 'sproutling' })
      expect(error).toBeNull()
      expect(s.question.subject).toBe('programming')
      await wait(1600)
      expect((await a.rpc('answer_question', { p_encounter: s.encounter_id, p_answer: rightAnswer(s.question.id) })).error).toBeNull()
      if (i === 1) expect((await myFocus())?.left).toBe(4)
    }
    expect(await myFocus()).toBeNull()
  })

  it('changing subjects drops a focus that is no longer open', async () => {
    expect((await focus()).error).toBeNull()
    expect((await myFocus())?.left).toBe(5)
    await a.from('academic_profiles').update({ subject_ids: ['mathematics'] }).eq('user_id', uid)
    expect(await myFocus()).toBeNull()
    await a.from('academic_profiles').update({ subject_ids: ['programming'] }).eq('user_id', uid)
    expect((await myFocus())?.topic).toBe(topic.topic)
  })

  it('the focus topic comes up about 4 times as often in battles', { timeout: 240_000 }, async () => {
    // Primary mathematics: Fractions is about 12% of the weight on its own, about 35% when it is the focus.
    await a.from('academic_profiles').update({ subject_ids: ['mathematics'] }).eq('user_id', uid)
    const fractions = async () => {
      let n = 0
      for (let i = 0; i < 80; i++) {
        const { data, error } = await a.rpc('start_encounter', { p_monster: 'sproutling' })
        expect(error).toBeNull()
        if (byId.get(data.question.id)?.topic === 'Fractions') n++
        await a.rpc('flee_encounter', { p_encounter: data.encounter_id }) // a new battle, so a new pick
      }
      return n
    }
    const plain = await fractions()
    const r = await a.rpc('set_focus', { p_subject: 'mathematics', p_topic: 'Fractions', p_reason: 'chosen' })
    expect(r.error).toBeNull()
    set++
    const focused = await fractions()
    await a.from('academic_profiles').update({ subject_ids: ['programming'] }).eq('user_id', uid)
    expect(focused, `plain ${plain}/80, focused ${focused}/80`).toBeGreaterThanOrEqual(15)
    expect(focused - plain, `plain ${plain}/80, focused ${focused}/80`).toBeGreaterThanOrEqual(6)
  })

  it('a 21st focus change in a day is refused', { timeout: 60_000 }, async () => {
    let refused = null
    for (let i = 0; i < 25 && !refused; i++) refused = (await focus('chosen')).error
    expect(refused?.message).toMatch(/Too many/)
    expect(set).toBe(20)
  })

  it("internal helpers can't be called by players", async () => {
    expect((await a.rpc('topics_for', { p_user: uid })).error).not.toBeNull()
    expect((await a.rpc('focus_boost', { p_user: uid, p_subject: topic.subject, p_topic: topic.topic })).error).not.toBeNull()
    expect((await a.rpc('learning_boost', { p_user: uid, p_subject: topic.subject, p_topic: topic.topic })).error).not.toBeNull()
    expect((await a.from('learning_focus').select('*')).error).not.toBeNull()
  })
})
