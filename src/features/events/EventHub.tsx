import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Gift } from 'lucide-react'
import { Button, Paged, ProgressBar, buttonClasses } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { ownedItemsKey } from '../shop/useShop'
import { claimEventReward, dayLabel, eventsKey, myEvents, type GameEvent } from './eventsApi'
import { objectiveText } from './objectiveText'

const card = 'rounded-2xl border-[3px] border-wood bg-cream/95 p-3 short:p-2'

/**
 * The Event Hub (decision #93): events on now with their goals and progress, what's coming up, and the player's own
 * past events. End dates only, never a countdown. The server decides everything shown here.
 */
export function EventHub({ uid }: { uid?: string }) {
  const { t, i18n } = useTranslation()
  const short = useShortScreen()
  const queryClient = useQueryClient()
  const events = useQuery({ queryKey: [...eventsKey(uid), i18n.language], enabled: Boolean(uid), queryFn: () => myEvents(i18n.language) })
  const [busy, setBusy] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  if (events.isError) return <p role="alert" className={`${card} font-display`}>{t('events.loadFailed')}</p>
  if (!events.data) return <p className="font-display">{t('common.loading')}</p>
  const { live, upcoming, past } = events.data
  if (!live.length && !upcoming.length && !past.length) return <p className={`${card} font-display`}>{t('events.none')}</p>

  async function claim(id: string) {
    setBusy(id)
    setFailed(null)
    try {
      await claimEventReward(id)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventsKey(uid) }),
        queryClient.invalidateQueries({ queryKey: ['progression', uid] }),
        queryClient.invalidateQueries({ queryKey: ownedItemsKey(uid) }),
      ])
    } catch {
      setFailed(id)
    } finally {
      setBusy(null)
    }
  }

  const name = (e: GameEvent) =>
    e.kind === 'festival' ? t(`festival.name.${e.festival_kind}`) : e.kind === 'class' ? t('events.class.title', { class: e.class_name }) : e.name
  const when = (e: GameEvent) =>
    e.status === 'upcoming' ? t('events.starts', { date: dayLabel(e.starts_at, i18n.language) }) : t('events.ends', { date: dayLabel(e.ends_at, i18n.language, true) })

  const reward = (e: GameEvent) =>
    e.reward && (
      <p className="text-sm">
        <Gift size={14} className="me-1 inline text-path-dark" aria-hidden />
        <span className="font-semibold">{t('events.reward')}:</span>{' '}
        {[e.reward.xp ? t('battle.xp', { n: e.reward.xp }) : '', e.reward.gold ? t('battle.gold', { n: e.reward.gold }) : '', e.reward.item ? t(`character.opt.${e.reward.item}`) : '']
          .filter(Boolean)
          .join(' · ')}
      </p>
    )

  const claimArea = (e: GameEvent) => (
    <>
      {e.can_claim && (
        <Button onClick={() => claim(e.id)} disabled={busy === e.id} className="short:py-1!">
          {t('events.claim')}
        </Button>
      )}
      {e.claim_after && !e.claimed && <p className="text-sm font-semibold text-wood-dark">{t('events.class.claimAfter', { date: dayLabel(e.claim_after, i18n.language) })}</p>}
      {e.capped_out && !e.claimed && <p className="text-sm font-semibold text-wood-dark">{t('events.class.cappedOut')}</p>}
      {e.left_class && <p className="text-sm font-semibold text-wood-dark">{t('events.class.leftClass')}</p>}
      {e.claimed && <p className="font-display font-semibold text-grass-dark">{t('events.claimed')}</p>}
      {failed === e.id && <p role="alert" className="text-sm font-semibold text-danger">{t('events.claimFailed')}</p>}
    </>
  )

  const heading = (e: GameEvent) => (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <h3 className="font-display text-lg font-bold text-wood-dark short:text-base">{name(e)}</h3>
      <span className="text-sm font-semibold text-wood-dark/80">{when(e)}</span>
    </div>
  )

  const liveCard = (e: GameEvent) => (
    <article key={e.id} className={`${card} flex flex-col gap-2 short:gap-1`}>
      {heading(e)}
      {e.preview && <p className="w-fit rounded-full bg-gold px-2 text-xs font-bold text-wood-dark">{t('events.preview')}</p>}
      {e.kind === 'expedition' ? (
        <>
          {e.description && <p className="text-sm">{e.description}</p>}
          <div>
            <p className="text-sm font-semibold">{t('expedition.fragments', { found: e.found ?? 0, total: e.total ?? 5 })}</p>
            <ProgressBar thin value={(e.found ?? 0) / (e.total ?? 5)} label={t('expedition.fragments', { found: e.found ?? 0, total: e.total ?? 5 })} className="h-3!" />
          </div>
          {e.vault_opened ? (
            <p className="font-display font-semibold text-grass-dark">{t('events.claimed')}</p>
          ) : (
            <Link to="/world" className={buttonClasses('primary', 'md', 'w-fit short:py-1!')}>{t('expedition.continue')}</Link>
          )}
        </>
      ) : e.kind === 'festival' ? (
        <div className="flex flex-wrap gap-2">
          <Link to="/journal?tab=missions" className={buttonClasses('secondary', 'md')}>{t('events.festivalLink')}</Link>
          <Link to="/shop?section=festival" className={buttonClasses('secondary', 'md')}>{t('festival.stall')}</Link>
        </div>
      ) : (
        <>
          {e.description && e.kind !== 'class' && <p className="text-sm">{e.description}</p>}
          {Boolean(e.objectives?.length) && (
            <ul className="flex flex-col gap-1.5 short:gap-1">
              {e.objectives!.map((g) => (
                <li key={g.idx}>
                  <div className="flex justify-between gap-2 text-sm font-semibold">
                    <span>{objectiveText(t, g)}</span>
                    <span className="shrink-0">{g.shared ? t('events.class.classTotal', { n: g.progress, target: g.target }) : `${g.progress} / ${g.target}`}</span>
                  </div>
                  <ProgressBar thin value={g.progress / g.target} label={objectiveText(t, g)} className="h-3!" />
                  {/* A class goal: how many have helped (never who) and the player's own share. */}
                  {g.shared && (
                    <p className="flex flex-wrap justify-between gap-x-2 text-xs font-semibold text-wood-dark">
                      <span>{t('events.class.helpers', { n: g.helpers ?? 0 })}</span>
                      <span>{t('events.class.mine', { n: g.mine ?? 0 })}</span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {reward(e)}
          {claimArea(e)}
        </>
      )}
    </article>
  )

  const smallCard = (e: GameEvent) => (
    <article key={e.id} className={`${card} flex flex-col gap-1`}>
      {heading(e)}
      {e.status === 'ended' && e.kind === 'expedition' && (
        <p className="text-sm font-semibold">{t('expedition.pastFragments', { found: e.found ?? 0, total: e.total ?? 5 })}</p>
      )}
      {e.status === 'ended' && e.kind !== 'expedition' && (
        <>
          <p className="text-sm font-semibold">{e.complete ? t('events.finished') : t('events.notFinished')}</p>
          {claimArea(e)}
        </>
      )}
    </article>
  )

  const title = 'rounded-full bg-cream/90 px-3 py-0.5 w-fit font-display text-lg font-bold text-wood-dark short:text-base'
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] short:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] short:gap-2">
      <div className="flex min-w-0 flex-col gap-2">
        <h2 className={title}>{t('events.live')}</h2>
        {live.length ? (
          <Paged items={live} perPage={short ? 1 : Infinity} label={t('events.live')} className="flex flex-col gap-3">
            {liveCard}
          </Paged>
        ) : (
          <p className={`${card} font-display`}>{t('events.none')}</p>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        {upcoming.length > 0 && (
          <>
            <h2 className={title}>{t('events.upcoming')}</h2>
            <Paged items={upcoming} perPage={short ? 2 : Infinity} label={t('events.upcoming')} className="flex flex-col gap-2">
              {smallCard}
            </Paged>
          </>
        )}
        {past.length > 0 && (
          <>
            <h2 className={title}>{t('events.past')}</h2>
            <Paged items={past} perPage={short ? 2 : Infinity} label={t('events.past')} className="flex flex-col gap-2">
              {smallCard}
            </Paged>
          </>
        )}
      </div>
    </div>
  )
}
