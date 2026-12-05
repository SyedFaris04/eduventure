import { useTranslation } from 'react-i18next'
import { BookOpenCheck } from 'lucide-react'
import type { TopicRow } from '../learning/mastery'
import { NextActivityCard } from '../learning/NextActivityCard'
import { battleSummary, type Answered } from './summary'

/** Inside the victory/defeat card: what this battle was for the player's learning, and one next step (no extra tap). */
export function BattleSummary({ answers, before, after, uid }: { answers: Answered[]; before: TopicRow[] | null; after: TopicRow[] | null; uid: string | undefined }) {
  const { t } = useTranslation()
  const s = battleSummary(answers, before, after)
  return (
    <div className="flex flex-col gap-1.5 short:gap-1">
      <p className="font-display font-bold text-wood-dark">{t('battle.summary.right', s)}</p>
      <ul className="flex flex-wrap justify-center gap-1.5 short:gap-1">
        {s.topics.map((x) => (
          <li key={`${x.subject}|${x.topic}`} className="flex items-center gap-1 rounded-full border-2 border-wood bg-white px-2 py-0.5 text-sm short:text-xs">
            <span className="font-semibold">{x.topic}</span>
            {x.level &&
              (x.rose ? (
                <span className="font-bold text-grass-dark">{t('battle.summary.rose', { level: t(`learning.level.${x.level}`) })}</span>
              ) : (
                <span className="text-ink/70">· {t(`learning.level.${x.level}`)}</span>
              ))}
          </li>
        ))}
      </ul>
      {s.revise && (
        <p className="flex items-center justify-center gap-1 text-sm font-semibold short:text-xs">
          <BookOpenCheck size={16} className="shrink-0 text-wood-dark" aria-hidden /> {t('battle.summary.revise', { topic: s.revise })}
        </p>
      )}
      <NextActivityCard uid={uid} travel={false} compact />
    </div>
  )
}
