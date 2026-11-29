import { describe, expect, it } from 'vitest'
// Every story migration, in order (chapter one, then each later chapter).
const sql = Object.values(import.meta.glob<string>('../../../supabase/migrations/*_story*.sql', { eager: true, query: '?raw', import: 'default' })).join('\n')
import en from '../../i18n/locales/en.json'
import { ALL_QUESTS, CHAPTER_ONE, CHAPTERS, STORY_TITLES } from './chapters'
import { goal, markerFor, storyDialogue, storyNpc, type StoryState } from './storyRules'

const at = (id: string, step: number, progress = 0): StoryState => ({
  quest: { id, chapter: 'greenhaven', giver: CHAPTER_ONE.find((q) => q.id === id)!.giver, step, steps: CHAPTER_ONE.find((q) => q.id === id)!.steps, progress },
  done: [],
})

describe('story rules', () => {
  it('a talk step is a conversation with that person; a hand-over is with the quest giver', () => {
    expect(storyNpc(at('gh_arrival', 1))).toBe('elder')
    expect(storyNpc(at('gh_supplies', 2))).toBe('shopkeeper') // bring Nori the wood
    expect(storyNpc(at('gh_arrival', 2))).toBeNull() // a battle to win, nobody to talk to
    expect(storyNpc({ quest: null, done: ['gh_voyage'] })).toBeNull()
  })

  it("talking to the story's person opens that part of the story; anyone else talks as usual", () => {
    expect(storyDialogue(at('gh_arrival', 1), 'elder')).toEqual({ quest: 'gh_arrival', step: 1, kind: 'talk' })
    expect(storyDialogue(at('gh_supplies', 3), 'shopkeeper')).toEqual({ quest: 'gh_supplies', step: 3, kind: 'deliver' })
    expect(storyDialogue(at('gh_arrival', 1), 'shopkeeper')).toBeUndefined()
    expect(storyDialogue(null, 'elder')).toBeUndefined()
  })

  it('the goal line names the step and counts what the server has seen', () => {
    expect(goal(at('gh_arrival', 1))).toEqual({ key: 'story.goal.talk', params: { npc: 'elder' } })
    expect(goal(at('gh_corruption', 2, 1))).toEqual({ key: 'story.goal.win', params: { n: 3, done: 1, place: 'greenhaven' } }) // only Greenhaven's monsters count
    expect(goal(at('gh_supplies', 3, 1))).toEqual({ key: 'story.goal.deliver', params: { n: 2, done: 1, material: 'herbs', npc: 'shopkeeper' } })
    expect(goal(at('gh_crystal', 2))).toEqual({ key: 'story.goal.boss', params: { boss: 'guardian' } })
    expect(goal(at('gh_voyage', 2))).toEqual({ key: 'story.goal.sail', params: { place: 'science_island' } })
  })

  it('the marker floats over whoever or whatever is next', () => {
    expect(markerFor(at('gh_arrival', 1))).toEqual({ kind: 'npc', id: 'elder' })
    expect(markerFor(at('gh_crystal', 2))).toEqual({ kind: 'boss', id: 'guardian' })
    expect(markerFor(at('gh_voyage', 2))).toEqual({ kind: 'npc', id: 'boatman' }) // the boat leaves from Pak Hamid
    expect(markerFor(at('gh_arrival', 2))).toBeNull() // any monster will do
  })
})

describe('the chapters', () => {
  it('match the quests (in order, chapter by chapter) and steps in the database', () => {
    const quests = [...sql.matchAll(/\('(\w+)', '(\w+)', (\d+), '(\w+)', \d+, \d+,/g)].map((m) => ({ id: m[1], chapter: m[2], sort: Number(m[3]), giver: m[4] }))
    expect(quests.map((q) => q.sort)).toEqual(quests.map((_, i) => i + 1))
    expect(CHAPTERS.flatMap((c) => c.quests.map(({ id, giver }) => ({ id, chapter: c.id, giver })))).toEqual(quests.map(({ id, chapter, giver }) => ({ id, chapter, giver })))
    const steps = [...sql.matchAll(/\('(\w+)', (\d+), '(\w+)', '(\w+)', (\d+)\)/g)].map((m) => `${m[1]} ${m[2]} ${m[3]} ${m[4]} ${m[5]}`)
    expect(ALL_QUESTS.flatMap((q) => q.steps.map((s, i) => `${q.id} ${i + 1} ${s.kind} ${s.target} ${s.amount}`))).toEqual(steps)
  })

  it('each chapter ends by sailing on to the next island', () => {
    for (const c of CHAPTERS) expect(c.quests.at(-1)!.steps.at(-1)!.kind, c.id).toBe('sail')
  })

  it('story titles match the quests that award them in the database', () => {
    const titles = [...sql.matchAll(/\('(\w+)', '\w+', \d+, '\w+', \d+, \d+, (?:'\w+'|null), '(\w+)'\)/g)].map((m) => ({ key: m[2], quest: m[1] }))
    expect(STORY_TITLES).toEqual(titles)
  })

  it('every quest starts with a conversation (a quest is never only things the server cannot check)', () => {
    for (const q of ALL_QUESTS) {
      expect(q.steps[0].kind, q.id).toBe('talk')
      expect(q.steps.some((s) => s.kind === 'win' || s.kind === 'boss' || s.kind === 'deliver') || q.id.endsWith('_voyage'), q.id).toBe(true)
    }
  })

  it('has a title, words for every conversation and a reward line for every quest', () => {
    const story = (en as unknown as { story: { quests: Record<string, { title: string; done: string; talk: Record<string, string[]> }> } }).story
    for (const q of ALL_QUESTS) {
      const text = story.quests[q.id]
      expect(text?.title, q.id).toBeTruthy()
      expect(text.done, q.id).toBeTruthy()
      q.steps.forEach((s, i) => {
        if (s.kind === 'talk' || s.kind === 'deliver') expect(text.talk[String(i + 1)]?.length, `${q.id} step ${i + 1}`).toBeGreaterThan(0)
      })
    }
  })
})
