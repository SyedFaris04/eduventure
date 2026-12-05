import { masteryLevel, type Path, type TopicRow } from './mastery'
import { SKILL_TREE } from './skillTree'

/** A topic with at least one question open to the player (from my_topics, the same filter battles use). */
export type AvailableTopic = { subject: string; topic: string; island: string; questions: number; objectives: string[] }
export type Reason = 'due' | 'weakest' | 'next' | 'new'
export type Suggestion = {
  subject: string
  topic: string
  island: string
  reason: Reason
  detail: { days?: number; right?: number; tried?: number; path?: string; after?: string }
}

const DAY = 86_400_000
const SOLID = ['improving', 'confident', 'mastered']

/**
 * One next step and why (docs/LEARNING_SYSTEM.md): a due revision, then the weakest topic, then the next topic in a
 * path, then something new. Only topics open at the player's level are offered; nothing open means null.
 */
export function nextActivity({ rows, topics, tree = SKILL_TREE, now = new Date() }: { rows: TopicRow[]; topics: AvailableTopic[]; tree?: Record<string, Path[]>; now?: Date }): Suggestion | null {
  const key = (subject: string, topic: string) => `${subject}|${topic}`
  const open = new Map(topics.map((t) => [key(t.subject, t.topic), t]))
  const rowOf = new Map(rows.map((r) => [key(r.subject_id, r.topic), r]))
  const say = (subject: string, topic: string, reason: Reason, detail: Suggestion['detail'] = {}): Suggestion =>
    ({ subject, topic, island: open.get(key(subject, topic))!.island, reason, detail })

  const mine = rows.filter((r) => open.has(key(r.subject_id, r.topic)))
  const due = mine.filter((r) => r.attempts > 0 && Date.parse(r.due_at) <= now.getTime()).sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))[0]
  if (due) return say(due.subject_id, due.topic, 'due', { days: Math.floor((now.getTime() - Date.parse(due.last_seen)) / DAY) })

  const weak = mine.filter((r) => masteryLevel(r) === 'learning').sort((a, b) => Number(a.mastery) - Number(b.mastery))[0]
  if (weak) return say(weak.subject_id, weak.topic, 'weakest', { right: weak.correct, tried: weak.attempts })

  // Most practised subjects first (the order My learning's tree opens on), then by name.
  const practised = (s: string) => rows.filter((r) => r.subject_id === s).reduce((n, r) => n + r.attempts, 0)
  const subjects = [...new Set(topics.map((t) => t.subject))].sort((a, b) => practised(b) - practised(a) || a.localeCompare(b))
  const level = (s: string, t: string) => masteryLevel(rowOf.get(key(s, t)))

  for (const s of subjects)
    for (const p of tree[s] ?? [])
      for (let i = 1; i < p.topics.length; i++) {
        const t = p.topics[i]
        if (open.has(key(s, t)) && ['not_started', 'exploring'].includes(level(s, t)) && SOLID.includes(level(s, p.topics[i - 1])))
          return say(s, t, 'next', { path: p.id, after: p.topics[i - 1] })
      }

  const tried = (s: string, t: string) => (rowOf.get(key(s, t))?.attempts ?? 0) > 0
  for (const s of subjects) {
    const paths = tree[s] ?? []
    for (const p of paths) {
      const first = p.topics[0]
      const ready = (p.after ?? []).every((id) => paths.find((q) => q.id === id)?.topics.some((t) => tried(s, t)))
      if (first && open.has(key(s, first)) && !tried(s, first) && ready) return say(s, first, 'new')
    }
  }
  for (const s of subjects) {
    const fresh = topics.find((t) => t.subject === s && !tried(s, t.topic))
    if (fresh) return say(s, fresh.topic, 'new')
  }
  return null
}
