import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Lock, Sparkles } from 'lucide-react'
import { FitToScreen, Paged } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { LEVELS, summarize, treeState, weekly, type Level, type TopicRow } from './mastery'
import { SKILL_TREE } from './skillTree'

const DOT: Record<Level, string> = {
  not_started: 'bg-wood/25',
  exploring: 'bg-water',
  learning: 'bg-[#f2b134]',
  improving: 'bg-[#9ccc3d]',
  confident: 'bg-grass-dark',
  mastered: 'bg-gold ring-2 ring-wood-dark',
}
const card = 'flex min-w-0 flex-col gap-1.5 rounded-2xl border-[3px] border-wood bg-cream/95 p-3 short:gap-1 short:p-2'
const heading = 'font-display font-bold text-wood-dark short:text-sm'

type Answer = { correct: boolean; created_at: string }

/** The Knowledge Mastery dashboard and skill tree (brief, part 5), from the player's own rows. */
export function LearningView({ rows, answers, now = new Date() }: { rows: TopicRow[]; answers: Answer[]; now?: Date }) {
  const { t } = useTranslation()
  const short = useShortScreen()
  const [tab, setTab] = useState<'overview' | 'tree'>('overview')
  const subjectsWithPaths = Object.keys(SKILL_TREE)
  // The skill tree opens on the subject the player has practised most.
  const mostPractised = useMemo(() => {
    const count = (s: string) => rows.filter((r) => r.subject_id === s).length
    return [...subjectsWithPaths].sort((a, b) => count(b) - count(a))[0]
  }, [rows, subjectsWithPaths])
  const [subject, setSubject] = useState<string | null>(null)
  const shown = subject ?? mostPractised

  if (rows.length === 0) return <p className={card}>{t('learning.empty')}</p>

  const s = summarize(rows, now)
  const w = weekly(answers, now)
  const next = treeState(SKILL_TREE[mostPractised], rows.filter((r) => r.subject_id === mostPractised)).next
  const subjectName = (id: string) => t(`battle.subject.${id}`, { defaultValue: id })
  const week = (x: { answers: number; right: number }) => (x.answers ? t('learning.answers', x) : t('learning.noAnswers'))

  const tabs = (
    <div className="flex flex-wrap items-center gap-2">
    <div role="tablist" className="flex gap-2">
      {(['overview', 'tree'] as const).map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={() => setTab(id)}
          className={`rounded-xl border-[3px] px-4 py-1 font-display font-semibold short:px-3 short:py-0.5 short:text-sm ${tab === id ? 'border-wood-dark bg-gold' : 'border-wood/40 bg-cream/90'}`}
        >
          {t(`learning.${id}`)}
        </button>
      ))}
    </div>
      {/* The subject picker shares the tab row, so the tree keeps its full size on a phone. */}
      {tab === 'tree' && (
        <label className="ms-auto flex items-center gap-2 font-display text-sm font-semibold text-wood-dark">
          {t('learning.subject')}
          <select value={shown} onChange={(e) => setSubject(e.target.value)} className="min-h-10 rounded-xl border-[3px] border-wood/60 bg-white px-2 font-body text-base text-ink short:min-h-9 short:text-sm">
            {subjectsWithPaths.map((id) => (
              <option key={id} value={id}>
                {subjectName(id)}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )

  const overview = (
    <div className="grid gap-3 md:grid-cols-3 short:grid-cols-3 short:gap-2">
      <section className={card}>
        <h2 className={heading}>{t('learning.topics')}</h2>
        <ul aria-label={t('learning.topics')} className="flex flex-col gap-1 text-sm short:gap-0.5 short:text-xs">
          {LEVELS.filter((l) => l !== 'not_started').map((l) => (
            <li key={l} className="flex items-center gap-2">
              <span className={`size-3 shrink-0 rounded-full ${DOT[l]}`} aria-hidden />
              <span className="flex-1">{t(`learning.level.${l}`)}</span>
              <span className="font-bold">{s.levels[l]}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink/70 short:hidden">{t('learning.levelHelp')}</p>
      </section>

      <section className={card}>
        <h2 className={heading}>{t('learning.week')}</h2>
        <p className="font-semibold short:text-sm">{week(w.thisWeek)}</p>
        <p className="text-sm text-ink/70 short:text-xs">
          {t('learning.lastWeek')}: <span>{week(w.lastWeek)}</span>
        </p>
        <p className="font-semibold short:text-sm">{t('learning.mastered', { n: s.mastered.length })}</p>
        {next && (
          <p className="mt-auto flex items-start gap-1.5 rounded-xl bg-gold/40 p-2 text-sm short:p-1 short:text-xs">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-wood-dark" aria-hidden />
            <span>
              <span className="block font-bold">{t('learning.next', { topic: next.topic })}</span>
              <span className="short:hidden">{t('learning.nextHow')}</span>
            </span>
          </p>
        )}
      </section>

      <section className={card}>
        <h2 className={heading}>{t('learning.due')}</h2>
        {s.due.length === 0 ? (
          <p className="text-sm short:text-xs">{t('learning.dueNone')}</p>
        ) : (
          <Paged list items={s.due} perPage={short ? 2 : 5} label={t('learning.due')} boxProps={{ 'aria-label': t('learning.due') }} className="flex flex-col gap-0.5 text-sm short:text-xs">
            {(r) => (
              <li key={`${r.subject_id}|${r.topic}`}>
                {r.topic} <span className="text-ink/60">· {subjectName(r.subject_id)}</span>
              </li>
            )}
          </Paged>
        )}
        <h2 className={`${heading} mt-1`}>{t('learning.subjects')}</h2>
        <Paged list items={s.subjects} perPage={short ? 2 : 6} label={t('learning.subjects')} boxProps={{ 'aria-label': t('learning.subjects') }} className="flex flex-col gap-0.5 text-sm short:text-xs">
          {(x) => (
            <li key={x.subject} className="flex justify-between gap-2">
              <span>{subjectName(x.subject)}</span>
              <span className="font-bold">{Math.round(x.average * 100)}%</span>
            </li>
          )}
        </Paged>
      </section>
    </div>
  )

  const tree = treeState(SKILL_TREE[shown], rows.filter((r) => r.subject_id === shown))
  const treeView = (
    <div className="flex flex-col gap-2">
      <Paged items={tree.paths} perPage={short ? 2 : Infinity} resetKey={shown} label={t('learning.tree')} className="flex flex-col gap-2">
        {(p) => (
          <section key={p.id} className={card}>
            <h2 className={heading}>{t(`learning.path.${p.id}`)}</h2>
            <ul aria-label={t(`learning.path.${p.id}`)} className="flex flex-wrap items-center gap-1.5">
              {p.nodes.map((n, i) => (
                <li
                  key={n.topic}
                  title={n.open ? t(`learning.level.${n.level}`) : t('learning.locked', { topic: p.nodes[i - 1].topic })}
                  className={`flex items-center gap-1.5 rounded-full border-2 px-2 py-0.5 text-sm short:text-xs ${n.open ? 'border-wood bg-white' : 'border-wood/30 bg-wood/10 text-ink/60'}`}
                >
                  {n.open ? <span className={`size-2.5 shrink-0 rounded-full ${DOT[n.level]}`} aria-hidden /> : <Lock size={12} aria-hidden />}
                  <span>{n.topic}</span>
                  <span className="sr-only">: {n.open ? t(`learning.level.${n.level}`) : t('learning.locked', { topic: p.nodes[i - 1].topic })}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Paged>
    </div>
  )

  const body = tab === 'overview' ? overview : treeView
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {tabs}
      {short ? <FitToScreen className="flex-1">{body}</FitToScreen> : body}
    </div>
  )
}
