import { useTranslation } from 'react-i18next'
import { LEVELS, masteryLevel, type TopicRow } from './mastery'
import { DOT } from './LearningView'

/** Per subject, how many topics sit at each of the six levels (levels with none are left out). Words, not only colour. */
export function SubjectLevels({ rows }: { rows: TopicRow[] }) {
  const { t } = useTranslation()
  const subjects = [...new Set(rows.map((r) => r.subject_id))]
  const name = (id: string) => t(`battle.subject.${id}`, { defaultValue: id })
  return (
    <ul className="flex flex-col gap-1">
      {subjects.map((s) => {
        const mine = rows.filter((r) => r.subject_id === s)
        return (
          <li key={s} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold">{name(s)}</span>
            <ul aria-label={name(s)} className="flex flex-wrap gap-1">
              {LEVELS.map((l) => [l, mine.filter((r) => masteryLevel(r) === l).length] as const)
                .filter(([, n]) => n > 0)
                .map(([l, n]) => (
                  <li key={l} className="flex items-center gap-1 rounded-full border border-wood/30 bg-white px-1.5 text-xs">
                    <span className={`size-2.5 shrink-0 rounded-full ${DOT[l]}`} aria-hidden />
                    {t(`learning.level.${l}`)} <b>{n}</b>
                  </li>
                ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}
