import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert, Compass, MapPin, Target } from 'lucide-react'
import { Button } from '../../components/ui'
import { setPlace } from '../../game/placeStore'
import { PLACES, type PlaceId } from '../../game/places'
import { myFocusKey, setFocus } from './focusApi'
import { useNextActivity } from './useNextActivity'

/**
 * "Next for you": one suggested topic and why (src/features/learning/next.ts). Go there sets it as the focus and
 * sails to its island; in the world (travel = false) it only sets the focus.
 */
export function NextActivityCard({ uid, travel = true, compact = false }: { uid: string | undefined; travel?: boolean; compact?: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { suggestion, focus, isPending, isError, practised } = useNextActivity(uid)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!uid || isPending || isError) return null
  const empty = t(practised ? 'learning.next.nothing' : 'learning.next.empty')

  async function take() {
    if (!suggestion) return
    setBusy(true)
    setFailed(false)
    try {
      await setFocus(suggestion.subject, suggestion.topic, suggestion.reason)
      await queryClient.invalidateQueries({ queryKey: myFocusKey(uid) })
      if (travel) {
        const island = suggestion.island as PlaceId
        setPlace(PLACES[island]?.built ? island : 'greenhaven')
        navigate('/world')
      }
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  // A due topic is often due the same day (a wrong answer brings it back in minutes): today and yesterday in words.
  const days = suggestion?.detail.days
  const reasonKey = suggestion?.reason === 'due' && days !== undefined && days < 2 ? (days === 0 ? 'dueToday' : 'dueYesterday') : suggestion?.reason
  const reason = suggestion && t(`learning.next.reason.${reasonKey}`, suggestion.detail)
  const button = suggestion && (
    <Button size="md" variant={travel ? 'primary' : 'secondary'} className="shrink-0" onClick={take} disabled={busy}>
      {travel ? <MapPin size={18} aria-hidden /> : <Target size={18} aria-hidden />} {t(travel ? 'learning.next.go' : 'learning.next.focus')}
    </Button>
  )
  const focusing = focus && t('learning.next.focusing', { topic: focus.topic, island: t(`regions.${focus.island}.name`) })
  const title = (
    <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-wood-dark short:text-xs">
      <Compass size={16} className="shrink-0" aria-hidden /> {t('learning.next.title')}
    </h2>
  )
  const alert = failed && (
    <p role="alert" className="flex w-full items-center gap-1.5 text-xs font-semibold">
      <CircleAlert size={14} className="shrink-0 text-danger" aria-hidden /> {t('learning.next.failed')}
    </p>
  )
  const box = 'rounded-2xl border-[3px] border-wood bg-cream/95 text-start shadow-[0_3px_0_var(--color-wood)]'

  // Compact: one row (title and topic beside the button), for the phone lobby, My learning's header and battles.
  if (compact)
    return (
      <section aria-label={t('learning.next.title')} className={`flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-1 ${box}`}>
        <div className="min-w-32 flex-1">
          {title}
          <p className="line-clamp-2 text-xs font-semibold">
            {focusing ?? (suggestion ? <><span className="font-bold">{suggestion.topic}</span> · {reason}</> : empty)}
          </p>
        </div>
        {!focus && button}
        {alert}
      </section>
    )

  return (
    <section aria-label={t('learning.next.title')} className={`flex flex-col gap-1 p-3 ${box}`}>
      {title}
      {focus ? (
        <p className="text-sm font-semibold">{focusing}</p>
      ) : suggestion ? (
        <>
          <p>
            <span className="block font-display text-lg font-bold">{suggestion.topic}</span>
            <span className="block text-xs font-semibold">{reason}</span>
          </p>
          {button}
        </>
      ) : (
        <p className="text-xs font-semibold">{empty}</p>
      )}
      {alert}
    </section>
  )
}
