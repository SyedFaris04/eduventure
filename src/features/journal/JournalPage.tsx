import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, BookMarked, CalendarDays } from 'lucide-react'
import { buttonClasses, FitToScreen } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { useSession } from '../authentication/useSession'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { MissionsPanel } from '../missions/MissionsPanel'
import { useStory, useStoryStore } from '../story/storyApi'
import { QuestList } from '../story/QuestTracker'
import { useAchievements } from './achievements'
import { AchievementsView } from './AchievementsView'
import { AchievementToast, celebrate } from './AchievementToast'
import { LoreTab } from '../lore/LoreTab'
import { LoreToast, LoreWatcher } from '../lore/LoreToast'

const TABS = ['quests', 'missions', 'achievements', 'lore'] as const
type Tab = (typeof TABS)[number]

/** The Adventure Journal: the story's quests, the day's missions and the achievement collection in one place. */
export function JournalPage() {
  const { t } = useTranslation()
  const short = useShortScreen()
  const uid = useSession().session?.user.id
  // ?tab=missions opens a tab directly (the Event Hub's festival link).
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(() => TABS.find((x) => x === params.get('tab')) ?? 'quests')
  useStory(uid)
  const story = useStoryStore((s) => s.state)
  const achievements = useAchievements(uid, celebrate)
  // Kept here: the phone layout below remounts the tab's content when the screen size changes.
  const [notebook, setNotebook] = useState<string | null>(null)

  const body =
    tab === 'quests' ? (
      <div className="rounded-2xl border-[3px] border-wood bg-cream/95 p-3 short:p-2">{story ? <QuestList state={story} /> : <p>{t('common.loading')}</p>}</div>
    ) : tab === 'missions' ? (
      uid && <MissionsPanel uid={uid} columns />
    ) : tab === 'lore' ? (
      uid && <LoreTab uid={uid} open={notebook} onOpen={setNotebook} />
    ) : achievements.data ? (
      <AchievementsView list={achievements.data} />
    ) : (
      <p className="font-display">{t('common.loading')}</p>
    )

  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop />
      <div className="relative mx-auto flex max-w-4xl flex-col gap-3 px-4 py-6 short:h-dvh short:gap-2 short:py-2">
        <header className="flex flex-wrap items-center gap-3 short:gap-2">
          <Link to="/home" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 text-2xl font-bold text-wood-dark short:py-0.5 short:text-lg">
            <BookMarked aria-hidden /> <span className="short:sr-only">{t('journal.title')}</span>
          </h1>
          <Link to="/events" aria-label={t('events.open')} title={t('events.open')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <CalendarDays size={18} aria-hidden />
          </Link>
          <div role="tablist" className="flex gap-2 short:ms-auto">
            {TABS.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`rounded-xl border-[3px] px-3 py-1 font-display font-semibold short:px-2 short:py-0.5 short:text-sm ${tab === id ? 'border-wood-dark bg-gold' : 'border-wood/40 bg-cream/90'}`}
              >
                {t(`journal.${id}`)}
              </button>
            ))}
          </div>
        </header>
        {/* flex-1 gives the fit box a height of its own; without one, a shrink feeds back into the next measure. */}
        {short ? <FitToScreen className="flex-1">{body}</FitToScreen> : body}
      </div>
      <AchievementToast />
      <LoreToast />
      {uid && <LoreWatcher uid={uid} />}
    </main>
  )
}
