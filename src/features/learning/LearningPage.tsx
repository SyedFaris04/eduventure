import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, GraduationCap } from 'lucide-react'
import { buttonClasses } from '../../components/ui'
import { supabase } from '../../services/supabase'
import { useSession } from '../authentication/useSession'
import { useShortScreen } from '../../app/useShortScreen'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { LearningView } from './LearningView'
import { masteryKey, masteryRows, myTopics, myTopicsKey } from './focusApi'
import { useNextActivity } from './useNextActivity'
import { useGuardian } from '../parents/useGuardian'
import { myStudentClasses } from '../teacher/MyClassesCard'
import { NextActivityCard } from './NextActivityCard'

/** "My learning": the player's own topic rows and the last two weeks of answers (RLS: own rows only). */
export function LearningPage() {
  const { t } = useTranslation()
  const uid = useSession().session?.user.id
  const short = useShortScreen()
  const rows = useQuery({ queryKey: masteryKey(uid), enabled: Boolean(uid), queryFn: masteryRows })
  const topics = useQuery({ queryKey: myTopicsKey(uid), enabled: Boolean(uid), queryFn: myTopics })
  const classes = useQuery({ queryKey: ['my-classes', uid], enabled: Boolean(uid), queryFn: myStudentClasses })
  const { suggestion } = useNextActivity(uid)
  const guardian = useGuardian(uid)
  const answers = useQuery({
    queryKey: ['recent-answers', uid],
    enabled: Boolean(uid),
    queryFn: async () => {
      const since = new Date(Date.now() - 14 * 86_400_000).toISOString()
      const { data, error } = await supabase!.from('question_attempts').select('correct, created_at').gte('created_at', since)
      if (error) throw error
      return data as { correct: boolean; created_at: string }[]
    },
  })

  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop />
      <div className="relative mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 short:h-dvh short:gap-2 short:py-2">
        <header className="flex items-center gap-3">
          <Link to="/home" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 text-2xl font-bold text-wood-dark short:py-0.5 short:text-lg">
            <GraduationCap aria-hidden /> {t('learning.title')}
          </h1>
          {/* On a phone held sideways the suggestion shares the header row, so the dashboard keeps its height. */}
          {short && (
            <div className="ms-auto min-w-0 max-w-md flex-1">
              <NextActivityCard uid={uid} compact />
            </div>
          )}
        </header>
        {!short && <NextActivityCard uid={uid} />}
        {rows.isPending ? <p className="font-display">{t('common.loading')}</p> : <LearningView rows={rows.data ?? []} answers={answers.data ?? []} topics={topics.data ?? []} quests={(classes.data ?? []).flatMap((c) => c.quests)} suggestion={suggestion} parentCanSee={guardian.data?.status === 'approved'} />}
      </div>
    </main>
  )
}
