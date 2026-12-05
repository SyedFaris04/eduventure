import { useTranslation } from 'react-i18next'
import { Paged } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { DOT } from '../learning/LearningView'
import { gridTopics, levelOf, type GridStudent } from './masteryCsv'

const chunk = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

/**
 * Students down, the subject's topics across, each cell a level word with its colour (never colour alone). On a
 * sideways phone the grid pages: 4 topics and 5 students at a time.
 */
export function MasteryGrid({ students, subject }: { students: GridStudent[]; subject: string }) {
  const { t } = useTranslation()
  const short = useShortScreen()
  const topics = gridTopics(students, subject)
  if (topics.length === 0) return <p className="text-sm text-wood-dark/80">{t('teacher.noMastery')}</p>
  const blocks = short ? chunk(students, 5).flatMap((rows) => chunk(topics, 4).map((cols) => ({ rows, cols }))) : [{ rows: students, cols: topics }]
  const word = (l: ReturnType<typeof levelOf>) => t(`learning.level.${l}`)
  return (
    <Paged items={blocks} perPage={1} label={t('teacher.mastery')}>
      {(b, i) => (
        <div key={i} className="overflow-x-auto">
          <table className="w-full text-sm short:text-xs">
            <thead>
              <tr className="text-xs text-wood-dark/80">
                <th className="pe-2 text-start font-semibold">{t('teacher.student')}</th>
                {b.cols.map((topic) => (
                  <th key={topic} className="pe-2 text-start font-semibold">
                    {topic}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((s, r) => (
                <tr key={r} className="border-t border-wood/15">
                  <td className="py-1 pe-2 font-semibold">{s.name ?? '—'}</td>
                  {b.cols.map((topic) => {
                    const level = levelOf(s, subject, topic)
                    return (
                      <td key={topic} aria-label={`${s.name ?? '—'}, ${topic}: ${word(level)}`} className="py-1 pe-2">
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <span className={`size-2.5 shrink-0 rounded-full ${DOT[level]}`} aria-hidden />
                          {word(level)}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Paged>
  )
}
