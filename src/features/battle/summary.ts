import { LEVELS, masteryLevel, type Level, type TopicRow } from '../learning/mastery'

/** One answered question in this battle (answer_question says its subject and topic after answering). */
export type Answered = { subject: string; topic: string; correct: boolean }

/**
 * What a battle was for the player's learning: right out of total, up to three topics with their level now (and
 * whether it went up, from the rows read when the battle opened against the rows read after), and one topic to revise.
 * Without rows (offline, an error) it still counts, with no levels.
 */
export function battleSummary(answers: Answered[], before: TopicRow[] | null, after: TopicRow[] | null) {
  const find = (rows: TopicRow[] | null, a: { subject: string; topic: string }) => rows?.find((r) => r.subject_id === a.subject && r.topic === a.topic)
  const topics: { subject: string; topic: string; right: number; tried: number; level: Level | null; rose: boolean }[] = []
  for (const a of answers) {
    let t = topics.find((x) => x.subject === a.subject && x.topic === a.topic)
    if (!t) {
      if (topics.length === 3) continue
      const level = after ? masteryLevel(find(after, a)) : null
      const was = masteryLevel(find(before, a))
      t = { subject: a.subject, topic: a.topic, right: 0, tried: 0, level, rose: level !== null && before !== null && LEVELS.indexOf(level) > LEVELS.indexOf(was) }
      topics.push(t)
    }
    t.tried++
    if (a.correct) t.right++
  }
  return { right: answers.filter((a) => a.correct).length, total: answers.length, topics, revise: answers.find((a) => !a.correct)?.topic ?? null }
}
