import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Trophy } from 'lucide-react'
import { Button, Paged } from '../../components/ui'
import { supabase } from '../../services/supabase'
import { useShortScreen } from '../../app/useShortScreen'
import { dayLabel } from '../events/eventsApi'
import { objectiveText } from '../events/objectiveText'
import type { CatalogTopic } from './TeacherPage'

/** What class_challenge returns: the class's live challenge, else its last one (decision #97). */
export type ClassChallengeReport = {
  id: string
  kind: 'each' | 'together'
  subject: string
  topic: string | null
  target: number
  starts_at: string
  ends_at: string
  status: 'live' | 'ended' | 'upcoming' | 'draft'
  total: number
  students: { student_id: string; name: string | null; progress: number; done: boolean }[]
}
export type NewChallenge = { kind: 'each' | 'together'; subject: string; topic: string | null; target: number; days: 3 | 7 | 14 }

const DAYS = [3, 7, 14] as const
const LIMITS = { each: [5, 50], together: [10, 2000] } as const
// Each question counts once: a target can't be above the questions there (a class goal: those times the students).
const defaultTarget = (kind: NewChallenge['kind'], students: number, available: number) =>
  Math.min(kind === 'each' ? 15 : Math.max(10, 10 * students), available)
const ERRORS: [RegExp, string][] = [
  [/Only \d+ questions there/, 'teacher.challenge.errors.few'],
  [/already has a challenge on/, 'teacher.challenge.errors.oneLive'],
  [/3, 7 or 14 days/, 'teacher.challenge.errors.days'],
  [/Target out of range/, 'teacher.challenge.errors.target'],
  [/Unknown subject or topic/, 'teacher.challenge.errors.topic'],
]
const errorKey = (m: string) => ERRORS.find(([re]) => re.test(m))?.[1] ?? 'teacher.challenge.errors.failed'

type ViewProps = {
  challenge: ClassChallengeReport | null
  studentCount: number
  catalog: CatalogTopic[]
  busy: boolean
  error: string | null
  onStart: (c: NewChallenge) => void
  onEnd: (id: string) => void
}

/**
 * A class challenge from plain values: the form when none is on (no typing: the game writes the goal), else the live
 * challenge with the class total (a class goal) or each student's progress, and End now. Only this class's members.
 */
export function ClassChallengeView(p: ViewProps) {
  const { t, i18n } = useTranslation()
  const short = useShortScreen()
  const subjects = [...new Set(p.catalog.map((c) => c.subject))]
  const [kind, setKind] = useState<NewChallenge['kind']>('each')
  const [subject, setSubject] = useState(subjects[0] ?? '')
  const [topic, setTopic] = useState('')
  const [days, setDays] = useState<NewChallenge['days']>(7)
  const live = p.challenge?.status === 'live' ? p.challenge : null
  const chosen = subject || subjects[0] || ''
  const per = (k: NewChallenge['kind']) => (k === 'each' ? 1 : Math.max(1, p.studentCount))
  const questionsIn = (s: string, tp: string) => p.catalog.filter((c) => c.subject === s && (!tp || c.topic === tp)).reduce((n, c) => n + c.questions, 0)
  const availableFor = (k: NewChallenge['kind'], s: string, tp: string) => questionsIn(s, tp) * per(k)
  // Topics a challenge of this kind could be won on, A to Z.
  const topics = (k: NewChallenge['kind'], s: string) =>
    p.catalog.filter((c) => c.subject === s && c.questions * per(k) >= LIMITS[k][0]).sort((a, b) => a.topic.localeCompare(b.topic))
  const [target, setTarget] = useState(() => String(defaultTarget('each', p.studentCount, availableFor('each', chosen, ''))))
  const available = availableFor(kind, chosen, topic)
  /** A new kind, subject or topic: keep the topic only if it still fits, and reset the target to what suits it. */
  function choose(k: NewChallenge['kind'], s: string, tp: string) {
    const keep = tp && topics(k, s).some((c) => c.topic === tp) ? tp : ''
    setKind(k)
    setSubject(s)
    setTopic(keep)
    setTarget(String(defaultTarget(k, p.studentCount, availableFor(k, s, keep))))
  }

  const goal = (c: Pick<ClassChallengeReport, 'subject' | 'topic' | 'target'>) =>
    objectiveText(t, { idx: 1, kind: c.topic ? 'answer_topic' : 'answer_subject', subject: c.subject, topic: c.topic, island: null, target: c.target, progress: 0 })

  /** A challenge's progress: the class total (a class goal) and each student's own count, live or the last one. */
  const report = (c: ClassChallengeReport) => (
    <>
      <p className="text-sm font-semibold">
        {c.status === 'live' ? '' : `${t('teacher.challenge.last')}: `}
        {t(c.kind === 'together' ? 'teacher.challenge.together' : 'teacher.challenge.each')}: {goal(c)} ·{' '}
        {c.status === 'live'
          ? t('teacher.challenge.until', { date: dayLabel(c.ends_at, i18n.language, true) })
          : t('teacher.challenge.endedOn', { date: dayLabel(c.ends_at, i18n.language, true) })}
      </p>
      {c.kind === 'together' && <p className="font-display font-bold text-wood-dark">{t('teacher.challenge.classTotal', { n: c.total, target: c.target })}</p>}
      {c.students.length === 0 ? (
        <p className="text-sm">{t('teacher.noStudents')}</p>
      ) : (
        <Paged list items={c.students} perPage={short ? 4 : 12} label={t('teacher.students')} className="grid gap-1 text-sm sm:grid-cols-2">
          {(s) => (
            <li key={s.student_id} className="flex items-center gap-2 rounded-lg border border-wood/20 bg-white/70 px-2 py-0.5">
              <span className="min-w-0 flex-1 truncate font-semibold">{s.name ?? t('teacher.student')}</span>
              <span>{c.kind === 'each' ? `${s.progress} / ${c.target}` : t('teacher.challenge.right', { n: s.progress })}</span>
              {s.done && <Check size={14} className="text-grass-dark" aria-label={t('teacher.challenge.done')} />}
            </li>
          )}
        </Paged>
      )}
    </>
  )

  return (
    <section aria-label={t('teacher.challenge.title')} className="flex flex-col gap-2 rounded-2xl border-[3px] border-wood bg-cream/95 p-3 short:gap-1 short:p-2">
      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-wood-dark short:text-base">
        <Trophy size={18} aria-hidden /> {t('teacher.challenge.title')}
      </h3>
      {p.error && <p role="alert" className="text-sm font-semibold text-danger">{t(p.error)}</p>}
      {live ? (
        <>
          {report(live)}
          <Button variant="secondary" disabled={p.busy} onClick={() => p.onEnd(live.id)} className="min-h-9! self-start">
            {t('teacher.challenge.end')}
          </Button>
        </>
      ) : (
        <form
          className="flex flex-col gap-2 text-sm short:gap-1"
          onSubmit={(e) => {
            e.preventDefault()
            p.onStart({ kind, subject: chosen, topic: topic || null, target: Number(target), days })
          }}
        >
          {p.challenge && <div className="flex flex-col gap-1 border-b-2 border-wood/20 pb-2">{report(p.challenge)}</div>}
          <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
            <legend className="sr-only">{t('teacher.challenge.kind')}</legend>
            {(['each', 'together'] as const).map((k) => (
              <label key={k} className="flex items-center gap-1.5 font-semibold">
                <input
                  type="radio"
                  name="challenge-kind"
                  checked={kind === k}
                  onChange={() => choose(k, chosen, topic)}
                />
                {t(`teacher.challenge.${k}`)}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col font-semibold">
              {t('teacher.challenge.subject')}
              <select value={chosen} onChange={(e) => choose(kind, e.target.value, '')} className="rounded-lg border-2 border-wood/40 bg-white px-2 py-1">
                {subjects.map((s) => (
                  <option key={s} value={s}>{t(`battle.subject.${s}`, { defaultValue: s })}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col font-semibold">
              {t('teacher.challenge.topic')}
              <select value={topic} onChange={(e) => choose(kind, chosen, e.target.value)} className="max-w-56 rounded-lg border-2 border-wood/40 bg-white px-2 py-1">
                <option value="">{t('teacher.challenge.anyTopic')}</option>
                {topics(kind, chosen).map((c) => (
                  <option key={c.topic} value={c.topic}>{t('teacher.challenge.questions', { topic: c.topic, n: c.questions })}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col font-semibold">
              {t('teacher.challenge.target')}
              <input
                type="number"
                min={LIMITS[kind][0]}
                max={Math.min(LIMITS[kind][1], available)}
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-24 rounded-lg border-2 border-wood/40 bg-white px-2 py-1"
              />
            </label>
          </div>
          <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <legend className="me-2 float-start font-semibold">{t('teacher.challenge.length')}</legend>
            {DAYS.map((d) => (
              <label key={d} className="flex items-center gap-1.5">
                <input type="radio" name="challenge-days" checked={days === d} onChange={() => setDays(d)} />
                {t(`teacher.challenge.days${d}`)}
              </label>
            ))}
          </fieldset>
          <p className="text-xs text-wood-dark/80">{t('teacher.challenge.reward')}</p>
          <Button type="submit" disabled={p.busy || !chosen} className="min-h-9! self-start">
            {t('teacher.challenge.start')}
          </Button>
        </form>
      )}
    </section>
  )
}

/** The card wired to the server: class_challenge, start_class_challenge and end_class_challenge. */
export function ClassChallenge({ classId, studentCount, catalog }: { classId: string; studentCount: number; catalog: CatalogTopic[] }) {
  const queryClient = useQueryClient()
  const key = ['class-challenge', classId]
  const challenge = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('class_challenge', { p_class: classId })
      if (error) throw error
      return (data ?? null) as ClassChallengeReport | null
    },
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(fn: string, args: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    const { error: e } = await supabase!.rpc(fn, args)
    setBusy(false)
    if (e) setError(errorKey(e.message))
    await queryClient.invalidateQueries({ queryKey: key })
  }

  if (challenge.isPending) return null
  return (
    <ClassChallengeView
      challenge={challenge.data ?? null}
      studentCount={studentCount}
      catalog={catalog}
      busy={busy}
      error={error}
      onStart={(c) => void run('start_class_challenge', { p_class: classId, p_kind: c.kind, p_subject: c.subject, p_topic: c.topic, p_target: c.target, p_days: c.days })}
      onEnd={(id) => void run('end_class_challenge', { p_event: id })}
    />
  )
}
