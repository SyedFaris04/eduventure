import { masteryLevel, type Level, type TopicRow } from '../learning/mastery'
import { SKILL_TREE } from '../learning/skillTree'

/** A student's line in the class mastery grid (class_report). */
export type GridStudent = { name: string | null; questions: number; correct: number; mastery: TopicRow[] }

/** The subject's topics at least one student tried: skill-tree order first, then by name. */
export function gridTopics(students: GridStudent[], subject: string): string[] {
  const tried = new Set(students.flatMap((s) => s.mastery.filter((r) => r.subject_id === subject && r.attempts > 0).map((r) => r.topic)))
  const order = (SKILL_TREE[subject] ?? []).flatMap((p) => p.topics)
  const rank = (topic: string) => (order.includes(topic) ? order.indexOf(topic) : order.length)
  return [...tried].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}

export const levelOf = (s: GridStudent, subject: string, topic: string) => masteryLevel(s.mastery.find((r) => r.subject_id === subject && r.topic === topic))

// A leading = + - @ (or tab / return) makes a spreadsheet run the cell as a formula: prefix it so it stays text.
const cell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** The grid as CSV for a spreadsheet: level names (never raw percentages), then the week's questions and right answers. */
export function masteryCsv(students: GridStudent[], subject: string, levelName: (l: Level) => string): string {
  const topics = gridTopics(students, subject)
  const lines = [
    ['Student', ...topics, 'Questions this week', 'Right this week'],
    ...students.map((s) => [s.name ?? '(no name)', ...topics.map((t) => levelName(levelOf(s, subject, t))), String(s.questions), String(s.correct)]),
  ]
  return lines.map((l) => l.map(cell).join(',') + '\r\n').join('')
}
