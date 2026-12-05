import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { FitToScreen, Paged } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { LEVELS, summarize, treeState, weekly, type Level, type TopicRow } from './mastery'
import { SKILL_TREE } from './skillTree'
import type { AvailableTopic, Suggestion } from './next'
import type { StudentQuest } from '../teacher/MyClassesCard'
import { TopicSheet } from './TopicSheet'

export const DOT: Record<Level, string> = {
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
export function LearningView({ rows, answers, now = new Date(), topics = [], quests = [], suggestion = null, parentCanSee = false }: { rows: TopicRow[]; answers: Answer[]; now?: Date; topics?: AvailableTopic[]; quests?: StudentQuest[]; suggestion?: Suggestion | null; parentCanSee?: boolean }) {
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
  const [sheet, setSheet] = useState<string | null>(null) // a topic of the shown subject, opened as a sheet

  if (rows.length === 0) return <p className={card}>{t('learning.empty')}</p>

  const s = summarize(rows, now)
  const w = weekly(answers, now)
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
  const isNext = (topic: string) => suggestion?.subject === shown && suggestion.topic === topic
  const pathName = (id: string) => t(`learning.path.${id}`)
  // The tree suggests an order, it never locks (decision #89): every topic opens its sheet.
  const treeView = (
    <div className="flex flex-col gap-2">
      <Paged items={tree.paths} perPage={short ? 2 : Infinity} resetKey={shown} label={t('learning.tree')} className="flex flex-col gap-2">
        {(p) => {
          const after = SKILL_TREE[shown].find((x) => x.id === p.id)?.after ?? []
          return (
            <section key={p.id} className={card}>
              <h2 className={`${heading} flex flex-wrap items-baseline gap-x-2`}>
                {pathName(p.id)}
                {after.length > 0 && <span className="font-body text-xs font-semibold text-ink/60">{t('learning.after', { paths: after.map(pathName).join(', ') })}</span>}
              </h2>
              <ul aria-label={pathName(p.id)} className="flex flex-wrap items-center gap-1.5">
                {p.nodes.map((n, i) => {
                  const hint = n.open ? t(`learning.level.${n.level}`) : t('learning.locked', { topic: p.nodes[i - 1].topic })
                  return (
                    <li key={n.topic}>
                      <button
                        type="button"
                        title={hint}
                        onClick={() => setSheet(n.topic)}
                        className={`flex min-h-8 items-center gap-1.5 rounded-full border-2 px-2 py-0.5 text-sm short:text-xs ${n.open ? 'border-wood bg-white' : 'border-dashed border-wood/40 bg-wood/10 text-ink/60'} ${isNext(n.topic) ? 'ring-2 ring-gold ring-offset-1' : ''}`}
                      >
                        <span className={`size-2.5 shrink-0 rounded-full ${n.open ? DOT[n.level] : 'bg-wood/25'}`} aria-hidden />
                        <span>{n.topic}</span>
                        {isNext(n.topic) && <span className="rounded-full bg-gold px-1.5 font-display text-xs font-bold text-wood-dark">{t('learning.nextMarker')}</span>}
                        <span className="sr-only">: {hint}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        }}
      </Paged>
      {sheet && (
        <TopicSheet
          subject={shown}
          topic={sheet}
          row={rows.find((r) => r.subject_id === shown && r.topic === sheet)}
          available={topics.find((x) => x.subject === shown && x.topic === sheet)}
          quests={quests}
          isNext={isNext(sheet)}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  )

  const body = tab === 'overview' ? overview : treeView
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {tabs}
      {/* The child is told what a linked parent can see (ICO children's code, standard 11). */}
      {parentCanSee && (
        <p className="flex items-center gap-1.5 self-start rounded-full bg-cream/90 px-3 py-0.5 text-xs font-semibold">
          <Eye size={14} className="shrink-0 text-wood-dark" aria-hidden /> {t('learning.parentCanSee')}
        </p>
      )}
      {short ? <FitToScreen className="flex-1">{body}</FitToScreen> : body}
    </div>
  )
}
