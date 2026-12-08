/** The /admin event form's data: Malaysia-time inputs, the caps checked before saving, and admin_save_event's payload. */

export const GOAL_KINDS = ['answer_correct', 'answer_subject', 'answer_topic', 'defeat_monsters', 'defeat_island', 'harvest', 'lesson', 'story_quest'] as const
export type GoalKind = (typeof GOAL_KINDS)[number]
export const AGE_BANDS = ['under13', 'teen', 'adult'] as const
export type AgeBand = (typeof AGE_BANDS)[number]
export const CAPS = { goals: 3, xp: 300, gold: 150, target: 200 }

export type GoalDraft = { kind: GoalKind; subject_id: string; topic: string; island_id: string; target: number }
export type EventDraft = {
  /** null for a new event: its id is made from the name when it is first saved. */
  id: string | null
  kind: 'challenge' | 'festival' | 'expedition'
  status: string
  name_en: string
  name_ms: string
  description_en: string
  description_ms: string
  /** Malaysia time, as a datetime-local input gives it ('yyyy-mm-ddThh:mm'). The end is not included. */
  starts: string
  ends: string
  min_level: number
  max_level: number | null
  age_bands: AgeBand[]
  objectives: GoalDraft[]
  reward_xp: number
  reward_gold: number
  reward_item: string
}
/** An event as admin_events lists it. */
export type AdminEvent = {
  id: string
  kind: 'challenge' | 'festival' | 'expedition'
  festival_kind: string | null
  /** The expedition an expedition event plays (its clues and names come from it). */
  expedition: string | null
  name_en: string | null
  name_ms: string | null
  description_en: string | null
  description_ms: string | null
  starts_at: string
  ends_at: string
  published_at: string | null
  ended_early_at: string | null
  status: 'draft' | 'upcoming' | 'live' | 'ended'
  min_level: number
  max_level: number | null
  age_bands: AgeBand[]
  reward_xp: number
  reward_gold: number
  reward_item: string | null
  test_only: boolean
  objectives: { idx: number; kind: GoalKind; subject_id: string | null; topic: string | null; island_id: string | null; target: number }[]
  preview: boolean
}

const HOUR = 3_600_000
/** Malaysia is UTC+8 all year (no daylight saving). */
export const toUtc = (kl: string) => new Date(`${kl}:00+08:00`).toISOString()
export const toKl = (iso: string) => new Date(Date.parse(iso) + 8 * HOUR).toISOString().slice(0, 16)
/** A Malaysia day, n days on ('yyyy-mm-dd'). */
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 24 * HOUR).toISOString().slice(0, 10)

export const needsSubject = (k: GoalKind) => k === 'answer_subject' || k === 'answer_topic'

/** A blank challenge: tomorrow 00:00 to a week later, Malaysia time, for everyone. */
export function newDraft(now = Date.now()): EventDraft {
  const tomorrow = addDays(toKl(new Date(now).toISOString()).slice(0, 10), 1)
  return {
    id: null, kind: 'challenge', status: 'draft', name_en: '', name_ms: '', description_en: '', description_ms: '',
    starts: `${tomorrow}T00:00`, ends: `${addDays(tomorrow, 7)}T00:00`, min_level: 1, max_level: null, age_bands: [...AGE_BANDS],
    objectives: [{ kind: 'answer_correct', subject_id: '', topic: '', island_id: '', target: 10 }], reward_xp: 0, reward_gold: 0, reward_item: '',
  }
}

export function draftOf(e: AdminEvent): EventDraft {
  return {
    id: e.id, kind: e.kind, status: e.status, name_en: e.name_en ?? '', name_ms: e.name_ms ?? '', description_en: e.description_en ?? '',
    description_ms: e.description_ms ?? '', starts: toKl(e.starts_at), ends: toKl(e.ends_at), min_level: e.min_level, max_level: e.max_level,
    age_bands: e.age_bands,
    objectives: e.objectives.map((o) => ({ kind: o.kind, subject_id: o.subject_id ?? '', topic: o.topic ?? '', island_id: o.island_id ?? '', target: o.target })),
    reward_xp: e.reward_xp, reward_gold: e.reward_gold, reward_item: e.reward_item ?? '',
  }
}

/** A new event's id, from its English name: lowercase letters, digits and _, unique by the time it is made. */
export function newId(name: string, now = Date.now()): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28).replace(/_+$/, '')
  return `${slug || 'event'}_${now.toString(36)}`
}

/** The same rules the server checks, shown before saving. */
export function checkDraft(d: EventDraft): string[] {
  const problems: string[] = []
  if (!d.starts || !d.ends || toUtc(d.ends) <= toUtc(d.starts)) problems.push('The end must be after the start')
  if (d.kind === 'festival') return problems
  if (d.kind !== 'expedition') {
  if ([d.name_en, d.name_ms, d.description_en, d.description_ms].some((s) => !s.trim())) problems.push('Give the event a name and a description in English and Malay')
  if (d.objectives.length === 0) problems.push('Add at least one goal')
  if (d.objectives.length > CAPS.goals) problems.push('At most 3 goals')
  if (d.objectives.some((g) => !Number.isInteger(g.target) || g.target < 1 || g.target > CAPS.target)) problems.push("A goal's target is 1 to 200")
  if (d.objectives.some((g) => (needsSubject(g.kind) && !g.subject_id) || (g.kind === 'answer_topic' && !g.topic) || (g.kind === 'defeat_island' && !g.island_id))) {
    problems.push('Pick a subject, topic or island for each goal')
  }
  if (d.reward_xp < 0 || d.reward_xp > CAPS.xp || d.reward_gold < 0 || d.reward_gold > CAPS.gold) problems.push('Rewards are capped at 300 XP and 150 gold')
  }
  if (d.age_bands.length === 0) problems.push('Choose at least one age group')
  if (d.min_level < 1 || (d.max_level !== null && d.max_level < d.min_level)) problems.push('Check the levels')
  return problems
}

/** What admin_save_event takes. A festival sends only its dates; an expedition its dates and who can take part. */
export function toPayload(d: EventDraft, id = d.id ?? newId(d.name_en)) {
  const times = { starts_at: toUtc(d.starts), ends_at: toUtc(d.ends) }
  if (d.kind === 'festival') return { id, ...times }
  if (d.kind === 'expedition') return { id, ...times, min_level: d.min_level, max_level: d.max_level, age_bands: d.age_bands }
  return {
    id, name_en: d.name_en.trim(), name_ms: d.name_ms.trim(), description_en: d.description_en.trim(), description_ms: d.description_ms.trim(),
    ...times, min_level: d.min_level, max_level: d.max_level, age_bands: d.age_bands,
    objectives: d.objectives.map((g) => ({
      kind: g.kind,
      subject_id: needsSubject(g.kind) ? g.subject_id : null,
      topic: g.kind === 'answer_topic' ? g.topic : null,
      island_id: g.kind === 'defeat_island' ? g.island_id : null,
      target: g.target,
    })),
    reward_xp: d.reward_xp, reward_gold: d.reward_gold, reward_item: d.reward_item || null,
  }
}
