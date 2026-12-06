/** A row of public.topic_mastery (the player can read their own). */
export type TopicRow = {
  subject_id: string
  topic: string
  attempts: number
  correct: number
  /** (correct + 1) / (attempts + 2): an estimate that one lucky answer can't push high. */
  mastery: number
  /** How long the topic has been remembered between spaced reviews (src/features/review). */
  strength_days: number
  due_at: string
  last_seen: string
}

export const LEVELS = ['not_started', 'exploring', 'learning', 'improving', 'confident', 'mastered'] as const
export type Level = (typeof LEVELS)[number]

/**
 * The six levels of the brief (part 5.1). They need several tries and remembering over time, never one right
 * answer: Confident needs a spaced review survived (3 days), Mastered six tries and a week remembered.
 */
export function masteryLevel(r: TopicRow | undefined): Level {
  if (!r || r.attempts === 0) return 'not_started'
  if (r.attempts < 3) return 'exploring'
  const m = Number(r.mastery)
  const kept = Number(r.strength_days)
  if (m < 0.6) return 'learning'
  if (m >= 0.85 && r.attempts >= 6 && kept >= 7) return 'mastered'
  if (m >= 0.75 && kept >= 3) return 'confident'
  return 'improving'
}

const SOLID: Level[] = ['improving', 'confident', 'mastered']

/** The dashboard's numbers (brief, part 5.2). Subjects come strongest first. */
export function summarize(rows: TopicRow[], now = new Date()) {
  const levels = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<Level, number>
  const bySubject = new Map<string, TopicRow[]>()
  for (const r of rows) {
    levels[masteryLevel(r)]++
    bySubject.set(r.subject_id, [...(bySubject.get(r.subject_id) ?? []), r])
  }
  const subjects = [...bySubject].map(([subject, list]) => ({
    subject,
    topics: list.length,
    average: list.reduce((n, r) => n + Number(r.mastery), 0) / list.length,
    mastered: list.filter((r) => masteryLevel(r) === 'mastered').length,
  }))
  subjects.sort((a, b) => b.average - a.average)
  const due = rows.filter((r) => r.attempts > 0 && Date.parse(r.due_at) <= now.getTime()).sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))
  return { levels, subjects, due, mastered: rows.filter((r) => masteryLevel(r) === 'mastered') }
}

const DAY = 86_400_000
/** Answers this week against the week before, from the player's own answers. */
export function weekly(answers: { correct: boolean; created_at: string }[], now = new Date()) {
  const week = (from: number, to: number) => {
    const list = answers.filter((a) => {
      const age = now.getTime() - Date.parse(a.created_at)
      return age >= from * DAY && age < to * DAY
    })
    return { answers: list.length, right: list.filter((a) => a.correct).length }
  }
  return { thisWeek: week(0, 7), lastWeek: week(7, 14) }
}

/** `after`: ids of paths in the same subject that usually come first (a suggestion, never a lock). */
export type Path = { id: string; topics: string[]; after?: string[] }

/**
 * A subject's skill tree from its rows: each topic opens once the one before it reaches Improving (brief, part 5.3).
 * It guides, it doesn't gate: battles still ask whatever the curriculum and the player's level call for.
 */
export function treeState(paths: Path[], rows: TopicRow[]) {
  const byTopic = new Map(rows.map((r) => [r.topic, r]))
  const out = paths.map((p) => ({
    id: p.id,
    nodes: p.topics.map((topic, i) => {
      const level = masteryLevel(byTopic.get(topic))
      const before = i === 0 ? null : masteryLevel(byTopic.get(p.topics[i - 1]))
      return { topic, level, open: before === null || SOLID.includes(before) }
    }),
  }))
  // Next: finish something already started before beginning something new.
  const all = out.flatMap((p) => p.nodes.map((n) => ({ path: p.id, ...n })))
  const pick = all.find((n) => n.open && (n.level === 'exploring' || n.level === 'learning' || n.level === 'improving')) ?? all.find((n) => n.open && n.level === 'not_started')
  return { paths: out, next: pick ? { path: pick.path, topic: pick.topic } : null }
}
