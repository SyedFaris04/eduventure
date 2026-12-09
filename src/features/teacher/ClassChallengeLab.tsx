import { ClassChallengeView, type ClassChallengeReport } from './ClassChallenge'
import type { CatalogTopic } from './TeacherPage'

const CATALOG: CatalogTopic[] = [
  { subject: 'science', topic: 'Plants', questions: 12, curriculum: null },
  { subject: 'mathematics', topic: 'Fractions', questions: 9, curriculum: null },
]
// 30 stand-in students, one with no name and one with a long one.
const NAMES = ['Aina', null, 'Muhammad Amirul Hakim bin Abdullah', 'Chen Wei Ling', 'Devi']
const LIVE: ClassChallengeReport = {
  id: 'class_lab', kind: 'together', subject: 'science', topic: null, target: 300, starts_at: '2026-12-09T04:00:00Z', ends_at: '2026-12-16T04:00:00Z',
  status: 'live', total: 127,
  students: Array.from({ length: 30 }, (_, i) => ({ student_id: `s${i}`, name: NAMES[i % 5] && `${NAMES[i % 5]}${i > 4 ? ` ${i}` : ''}`, progress: (i * 7) % 13, done: (i * 7) % 13 >= 3 })),
}

/** Development-only (/dev/class-challenge): the teacher's class challenge card, live and as a form (phone-fit, a11y). */
export default function ClassChallengeLab() {
  const form = new URLSearchParams(location.search).has('form')
  return (
    <main className="min-h-dvh bg-cream p-4 text-ink short:h-dvh short:p-2">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 short:gap-1.5">
        <h1 className="font-display text-xl font-bold text-wood-dark short:text-base">Class challenge lab</h1>
        <ClassChallengeView challenge={form ? null : LIVE} studentCount={30} catalog={CATALOG} busy={false} error={null} onStart={() => undefined} onEnd={() => undefined} />
      </div>
    </main>
  )
}
