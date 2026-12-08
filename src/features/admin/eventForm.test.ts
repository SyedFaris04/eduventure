import { describe, expect, it } from 'vitest'
import { checkDraft, draftOf, newDraft, newId, toKl, toPayload, toUtc, type AdminEvent, type EventDraft } from './eventForm'

const draft = (over: Partial<EventDraft> = {}): EventDraft => ({
  ...newDraft(),
  name_en: 'Fractions Week', name_ms: 'Minggu Pecahan', description_en: 'A week of fractions.', description_ms: 'Seminggu pecahan.',
  starts: '2026-12-14T00:00', ends: '2026-12-21T00:00',
  objectives: [{ kind: 'answer_topic', subject_id: 'mathematics', topic: 'Fractions', island_id: '', target: 20 }],
  reward_xp: 100, reward_gold: 50, reward_item: 'leaf_crown',
  ...over,
})

describe('eventForm', () => {
  it('Malaysia times become UTC, and back', () => {
    expect(toUtc('2026-12-14T00:00')).toBe('2026-12-13T16:00:00.000Z')
    expect(toKl('2026-12-13T16:00:00+00:00')).toBe('2026-12-14T00:00')
  })

  it('the caps are checked before saving', () => {
    expect(checkDraft(draft())).toEqual([])
    const goal = draft().objectives[0]
    expect(checkDraft(draft({ objectives: [goal, goal, goal, goal] }))).toContain('At most 3 goals')
    expect(checkDraft(draft({ objectives: [] }))).toContain('Add at least one goal')
    expect(checkDraft(draft({ reward_xp: 301 }))).toContain('Rewards are capped at 300 XP and 150 gold')
    expect(checkDraft(draft({ reward_gold: 151 }))).toContain('Rewards are capped at 300 XP and 150 gold')
    expect(checkDraft(draft({ ends: '2026-12-13T00:00' }))).toContain('The end must be after the start')
    expect(checkDraft(draft({ name_ms: ' ' }))).toContain('Give the event a name and a description in English and Malay')
    expect(checkDraft(draft({ age_bands: [] }))).toContain('Choose at least one age group')
    expect(checkDraft(draft({ objectives: [{ ...goal, topic: '' }] }))).toContain('Pick a subject, topic or island for each goal')
    expect(checkDraft(draft({ objectives: [{ ...goal, target: 0 }] }))).toContain("A goal's target is 1 to 200")
  })

  it('a challenge becomes the payload admin_save_event takes, with only the fields each goal uses', () => {
    const p = toPayload(draft({ objectives: [{ kind: 'lesson', subject_id: 'mathematics', topic: 'Fractions', island_id: 'greenhaven', target: 2 }] }), 'fractions_week_x')
    expect(p).toEqual({
      id: 'fractions_week_x', name_en: 'Fractions Week', name_ms: 'Minggu Pecahan', description_en: 'A week of fractions.', description_ms: 'Seminggu pecahan.',
      starts_at: '2026-12-13T16:00:00.000Z', ends_at: '2026-12-20T16:00:00.000Z', min_level: 1, max_level: null, age_bands: ['under13', 'teen', 'adult'],
      objectives: [{ kind: 'lesson', subject_id: null, topic: null, island_id: null, target: 2 }], reward_xp: 100, reward_gold: 50, reward_item: 'leaf_crown',
    })
  })

  it('a festival sends only its dates', () => {
    const festival: AdminEvent = {
      id: 'cny_2027', kind: 'festival', festival_kind: 'cny', name_en: null, name_ms: null, description_en: null, description_ms: null,
      starts_at: '2027-01-29T16:00:00+00:00', ends_at: '2027-02-20T16:00:00+00:00', published_at: '2026-12-07T00:00:00+00:00', ended_early_at: null,
      status: 'upcoming', min_level: 1, max_level: null, age_bands: ['under13', 'teen', 'adult'], reward_xp: 0, reward_gold: 0, reward_item: null,
      test_only: false, objectives: [], preview: false, expedition: null,
    }
    const d = draftOf(festival)
    expect(d).toMatchObject({ id: 'cny_2027', kind: 'festival', starts: '2027-01-30T00:00', ends: '2027-02-21T00:00' })
    expect(checkDraft(d)).toEqual([])
    expect(toPayload(d)).toEqual({ id: 'cny_2027', starts_at: '2027-01-29T16:00:00.000Z', ends_at: '2027-02-20T16:00:00.000Z' })
  })

  it('an expedition sends only its dates and who can take part', () => {
    const expedition: AdminEvent = {
      id: 'lost_treasure_2026', kind: 'expedition', festival_kind: null, name_en: 'Lost Treasure Expedition', name_ms: 'Ekspedisi Harta Karun', description_en: 'x', description_ms: 'x',
      starts_at: '2026-12-20T16:00:00+00:00', ends_at: '2027-01-03T16:00:00+00:00', published_at: null, ended_early_at: null,
      status: 'draft', min_level: 3, max_level: null, age_bands: ['teen', 'adult'], reward_xp: 0, reward_gold: 0, reward_item: null,
      test_only: false, objectives: [], preview: false, expedition: 'lost_treasure',
    }
    const d = draftOf(expedition)
    expect(checkDraft(d)).toEqual([])
    expect(checkDraft({ ...d, age_bands: [] })).toEqual(['Choose at least one age group'])
    const p = toPayload(d)
    expect(Object.keys(p).sort()).toEqual(['age_bands', 'ends_at', 'id', 'max_level', 'min_level', 'starts_at'])
    expect(p).toMatchObject({ id: 'lost_treasure_2026', starts_at: '2026-12-20T16:00:00.000Z', min_level: 3, age_bands: ['teen', 'adult'] })
  })

  it('a new id comes from the English name', () => {
    expect(newId('Fractions Week!', 0)).toBe('fractions_week_0')
    expect(newId('', 0)).toBe('event_0')
    expect(newId('A very long event name that goes on and on and on', 1_000_000)).toMatch(/^[a-z0-9_]{1,40}$/)
  })
})
