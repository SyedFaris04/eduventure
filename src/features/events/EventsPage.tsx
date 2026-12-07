import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, CalendarDays } from 'lucide-react'
import { FitToScreen, buttonClasses } from '../../components/ui'
import { useSession } from '../authentication/useSession'
import { useShortScreen } from '../../app/useShortScreen'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { EventHub } from './EventHub'

/** The Event Hub page: live, upcoming and past events (decision #93). */
export function EventsPage() {
  const { t } = useTranslation()
  const uid = useSession().session?.user.id
  const short = useShortScreen()
  const hub = <EventHub uid={uid} />
  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop />
      <div className="relative mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 short:h-dvh short:gap-2 short:py-2">
        <header className="flex items-center gap-3">
          <Link to="/home" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 text-2xl font-bold text-wood-dark short:py-0.5 short:text-lg">
            <CalendarDays aria-hidden /> {t('events.title')}
          </h1>
        </header>
        {/* flex-1 gives the fit box a height of its own, as in the Journal. */}
        {short ? <FitToScreen className="flex-1">{hub}</FitToScreen> : hub}
      </div>
    </main>
  )
}
