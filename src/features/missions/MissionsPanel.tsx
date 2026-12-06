import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Coins, Gift, Shuffle, Sparkles, Star } from 'lucide-react'
import { Button, Paged, Panel, ProgressBar } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { supabase } from '../../services/supabase'
import { festivalsKey } from '../festival/festivalApi'
import { untilLabel, type FestivalKind } from '../festival/festivalRules'
import { StreakBox, type Streak } from './StreakBox'

export type Mission = {
  id: string
  template_id: string
  period: 'daily' | 'weekly' | 'festival'
  subject: string | null
  progress: number
  target: number
  completed: boolean
  claimed: boolean
  xp: number
  gold: number
  festival: FestivalKind | null
  tokens: number
  ends_on: string | null
  /** The mission's place in the period (decision #92): null for festival, revision and pre-rotation missions. */
  slot: 'learning' | 'recent' | 'new' | null
  island: string | null
  can_swap: boolean
  swapped: boolean
}

/** Keeps the server's idea of "today" in the player's own time zone. */
function useSyncTimezone(uid: string | undefined) {
  useEffect(() => {
    if (!uid || !supabase) return
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz) void supabase.from('user_settings').update({ timezone: tz }).eq('user_id', uid).neq('timezone', tz)
  }, [uid])
}

/**
 * `columns`: on a phone held sideways, the streak and each mission list side by side, three at a time with pages for
 * the rest (a festival adds a list), because the Journal has no room to scroll.
 */
export function MissionsPanel({ uid, columns = false }: { uid: string; columns?: boolean }) {
  const { t, i18n } = useTranslation()
  const short = useShortScreen()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [swapped, setSwapped] = useState(false)
  useSyncTimezone(uid)

  const missions = useQuery({
    queryKey: ['missions', uid],
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('my_missions')
      if (error) throw error
      return data as Mission[]
    },
  })
  const streak = useQuery({
    queryKey: ['streak', uid],
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('my_streak')
      if (error) throw error
      return data as Streak
    },
  })

  async function toggleView(st: Streak) {
    await supabase!.from('user_settings').update({ streak_view: st.view === 'count' ? 'week' : 'count' }).eq('user_id', uid)
    await queryClient.invalidateQueries({ queryKey: ['streak', uid] })
  }

  async function claim(m: Mission) {
    setBusy(m.id)
    setError(null)
    const { data, error } = await supabase!.rpc('claim_mission', { p_id: m.id })
    setBusy(null)
    if (error) return setError(t('missions.claimFailed'))
    queryClient.setQueryData(['progression', uid], { xp: Number(data.totals.xp), level: data.totals.level, gold: Number(data.totals.gold) })
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['missions', uid] }), queryClient.invalidateQueries({ queryKey: festivalsKey(uid) })])
  }

  // One unfinished daily mission a day can be traded for another of the same kind (the server picks it).
  async function swap(m: Mission) {
    setBusy(m.id)
    setError(null)
    const { error } = await supabase!.rpc('swap_mission', { p_id: m.id })
    setBusy(null)
    if (error) return setError(t('missions.swapFailed'))
    setSwapped(true)
    await queryClient.invalidateQueries({ queryKey: ['missions', uid] })
  }

  const title = (m: Mission) =>
    m.festival
      ? t(`missions.festival.${m.template_id.split('_').at(-1)}`, { festival: t(`festival.name.${m.festival}`), target: m.target })
      : t(`missions.${m.template_id}`, {
          target: m.target,
          subject: m.subject ? t(`battle.subject.${m.subject}`, { defaultValue: m.subject }) : t('missions.anySubject'),
          island: m.island ? t(`regions.${m.island}.name`) : '',
        })
  const normal = missions.data?.filter((m) => !m.festival) ?? []
  const festivals = [...new Set(missions.data?.flatMap((m) => (m.festival ? [m.festival] : [])))]

  // Beside the progress. On a sideways phone it's an icon whose 24 px tap area overlaps the row's padding (-my-1), so the
  // rows, and the Journal's three columns, don't grow.
  const swapButton = (m: Mission) => (
    <button
      type="button"
      onClick={() => void swap(m)}
      disabled={busy === m.id}
      aria-label={t('missions.swapLabel', { mission: title(m) })}
      title={t('missions.swap')}
      className={`flex shrink-0 items-center gap-1 rounded-lg border-2 border-wood/40 bg-cream text-xs font-bold text-wood-dark disabled:opacity-50 ${short ? '-my-1 size-6 justify-center' : 'min-h-8 px-2'}`}
    >
      <Shuffle size={short ? 12 : 14} aria-hidden /> {!short && <span>{t('missions.swap')}</span>}
    </button>
  )

  const row = (m: Mission) => (
    <div key={m.id} className="rounded-xl border-2 border-wood/25 bg-white/80 p-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{title(m)}</p>
        {m.completed && !m.claimed ? (
          <Button onClick={() => void claim(m)} disabled={busy === m.id} className="min-h-9! px-3! text-sm!">
            <Gift size={16} aria-hidden /> {t('missions.claim')}
          </Button>
        ) : (
          <span className="flex shrink-0 items-center gap-2 text-xs font-bold text-wood-dark">
            {m.claimed ? (
              t('missions.claimed')
            ) : (
              <>
                {m.tokens > 0 && (
                  <>
                    <Star size={13} className="text-gold" aria-label={t('festival.tokenIcon')} /> <span>+{m.tokens}</span>
                  </>
                )}
                <Sparkles size={13} className="text-water-dark" aria-hidden /> {m.xp} <Coins size={13} className="text-path-dark" aria-hidden /> {m.gold}
              </>
            )}
          </span>
        )}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <ProgressBar thin value={m.progress / m.target} label={title(m)} className="h-3.5! flex-1" />
        <span className="text-xs font-bold">
          {Math.min(m.progress, m.target)}/{m.target}
        </span>
        {m.can_swap && swapButton(m)}
      </div>
      {m.ends_on && <p className="mt-1 text-xs font-semibold text-wood-dark/80">{t('festival.until', { date: untilLabel(m.ends_on, i18n.language) })}</p>}
    </div>
  )
  const section = (id: string, heading: string, list: Mission[]) => (
    <section key={id} aria-labelledby={`missions-${id}`} className="flex flex-col gap-2">
      <h3 id={`missions-${id}`} className="font-display text-sm font-bold tracking-wide text-wood-dark uppercase">
        {heading}
      </h3>
      {list.map(row)}
    </section>
  )

  const blocks: { id: string; node: ReactNode }[] = [
    ...(streak.data ? [{ id: 'streak', node: <StreakBox streak={streak.data} onToggleView={() => void toggleView(streak.data!)} /> }] : []),
    ...(['daily', 'weekly'] as const).map((period) => ({ id: period, node: section(period, t(`missions.${period}`), normal.filter((m) => m.period === period)) })),
    ...festivals.map((f) => ({ id: `festival-${f}`, node: section(`festival-${f}`, t(`festival.name.${f}`), missions.data!.filter((m) => m.festival === f)) })),
  ]

  return (
    <Panel title={t('missions.title')} className="flex flex-col gap-3 short:gap-2">
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      {swapped && !error && (
        <p role="status" className="text-sm font-semibold text-wood-dark">
          {t('missions.swapped')}
        </p>
      )}
      <Paged
        items={blocks}
        perPage={columns && short ? 3 : Infinity}
        label={t('missions.title')}
        className={`flex flex-col gap-3 ${columns ? 'short:grid short:grid-cols-3 short:items-start short:gap-2' : ''}`}
      >
        {(b) => <Fragment key={b.id}>{b.node}</Fragment>}
      </Paged>
    </Panel>
  )
}
