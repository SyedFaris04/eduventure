import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert, Target } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import type { StudentQuest } from '../teacher/MyClassesCard'
import { setFocus } from './focusApi'
import { masteryLevel, type TopicRow } from './mastery'
import type { AvailableTopic } from './next'

type Props = { subject: string; topic: string; row?: TopicRow; available?: AvailableTopic; quests: StudentQuest[]; isNext: boolean; onClose: () => void }

/** One topic of the Knowledge Tree: how it's going, what it teaches, class quests on it, and Focus on this. */
export function TopicSheet({ subject, topic, row, available, quests, isNext, onClose }: Props) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [focused, setFocused] = useState(false)
  const level = masteryLevel(row)
  const tried = row && row.attempts > 0 ? row : null
  const due = tried && Date.parse(tried.due_at) <= Date.now()
  const mine = quests.filter((q) => q.subject === subject && q.topic === topic)
  const island = available && t(`regions.${available.island}.name`)
  const date = (iso: string) => new Date(iso).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })

  async function focus() {
    setBusy(true)
    setFailed(false)
    try {
      await setFocus(subject, topic, 'chosen')
      setFocused(true)
      await queryClient.invalidateQueries({ queryKey: ['my-focus'] })
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={topic}>
      <div className="flex flex-col gap-2 text-sm short:gap-1.5 short:text-xs">
        <p className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border-2 border-wood bg-white px-2 py-0.5 font-display font-bold">{t(`learning.level.${level}`)}</span>
          {tried && <span className="font-semibold">{t('learning.sheet.right', { right: tried.correct, tried: tried.attempts })}</span>}
          {isNext && <span className="rounded-full bg-gold px-2 py-0.5 font-display font-bold text-wood-dark">{t('learning.nextMarker')}</span>}
        </p>
        {tried && <p>{due && island ? t('learning.sheet.returning', { island }) : t('learning.sheet.due', { date: date(tried.due_at) })}</p>}
        {available && available.objectives.length > 0 && (
          <section>
            <h3 className="font-display font-bold text-wood-dark">{t('learning.sheet.objectives')}</h3>
            <ul className="list-disc ps-5">
              {available.objectives.slice(0, 3).map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </section>
        )}
        {mine.length > 0 && (
          <section>
            <h3 className="font-display font-bold text-wood-dark">{t('learning.sheet.quests')}</h3>
            <ul aria-label={t('learning.sheet.quests')}>
              {mine.map((q) => (
                <li key={q.id}>
                  {q.progress}/{q.target} · {t('classes.due', { date: date(q.due_on) })}
                </li>
              ))}
            </ul>
          </section>
        )}
        {available ? (
          focused ? (
            <p className="flex items-center gap-1.5 font-semibold">
              <Target size={16} className="shrink-0 text-grass-dark" aria-hidden /> {t('learning.next.focusing', { topic, island })}
            </p>
          ) : (
            <Button className="self-start" onClick={() => void focus()} disabled={busy}>
              <Target size={18} aria-hidden /> {t('learning.next.focus')}
            </Button>
          )
        ) : (
          <p className="font-semibold text-ink/70">{t('learning.sheet.notAtLevel')}</p>
        )}
        {failed && (
          <p role="alert" className="flex items-center gap-1.5 font-semibold">
            <CircleAlert size={14} className="shrink-0 text-danger" aria-hidden /> {t('learning.next.failed')}
          </p>
        )}
      </div>
    </Modal>
  )
}
