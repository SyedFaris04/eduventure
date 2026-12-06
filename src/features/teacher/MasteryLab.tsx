import type { TopicRow } from '../learning/mastery'
import { SubjectLevels } from '../learning/SubjectLevels'
import { MasteryGrid } from './MasteryGrid'
import type { GridStudent } from './masteryCsv'

const TOPICS = ['Place value', 'Addition', 'Subtraction', 'Fractions', 'Decimals', 'Percentages', 'Shapes', 'Angles']
const row = (topic: string, attempts: number, correct: number, strength_days = 1, subject_id = 'mathematics'): TopicRow =>
  ({ subject_id, topic, attempts, correct, mastery: (correct + 1) / (attempts + 2), strength_days, due_at: '2099-01-01T00:00:00Z', last_seen: '2026-12-01T00:00:00Z' })
// Stand-in rows: every level shows somewhere, one student has no name, one has a long one.
const STUDENTS: GridStudent[] = ['Aina', 'Badrul', null, 'Chen Wei Ling', 'Devi', 'Muhammad Amirul Hakim'].map((name, i) => ({
  name,
  questions: 10 + i,
  correct: 6 + i,
  mastery: TOPICS.slice(0, 8 - i).map((topic, j) => row(topic, (i + j) % 7, Math.max(0, ((i + j) % 7) - (j % 3)), (i * j) % 9)),
}))

/** Development-only (/dev/mastery): the teacher grid and a parent's subject levels with stand-in rows (phone-fit, a11y). */
export default function MasteryLab() {
  return (
    <main className="min-h-dvh bg-cream p-4 text-ink short:h-dvh short:p-2">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 short:gap-1.5">
        <h1 className="font-display text-xl font-bold text-wood-dark short:text-base">Mastery lab</h1>
        <SubjectLevels rows={[...STUDENTS[0].mastery, row('Plants', 4, 3, 4, 'science'), row('Forces', 3, 1, 1, 'science')]} />
        <MasteryGrid students={STUDENTS} subject="mathematics" />
      </div>
    </main>
  )
}
