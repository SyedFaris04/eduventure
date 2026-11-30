import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Heart, Swords } from 'lucide-react'
import { Button, buttonClasses, ProgressBar } from '../../components/ui'
import { playSfx } from '../../audio/engine'
import { QuestionCard } from '../battle/QuestionCard'
import type { AnswerPayload } from '../battle/battleApi'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { answerDuel, cancelDuel, duelKey, DuelError, joinArena, useDuel, type DuelState } from './duelsApi'
import { RankBadge } from './RankBadge'

const box = 'rounded-2xl border-[3px] border-wood bg-cream/95 p-3 shadow-[0_3px_0_var(--color-wood-dark)] short:p-2'

function Player({ name, title, lives, mine }: { name: string; title: DuelState['me']['title']; lives: number; mine?: boolean }) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-label={name} className={`flex min-w-0 flex-1 flex-col gap-0.5 ${mine ? 'items-start' : 'items-end'}`}>
      <span className="max-w-full truncate font-display font-bold">{name}</span>
      <RankBadge title={title} />
      <span aria-label={t('duels.livesLeft', { n: lives })} className="flex gap-0.5">
        {[0, 1, 2].map((i) => (
          <Heart key={i} size={18} aria-hidden className={i < lives ? 'fill-danger text-danger' : 'text-wood/30'} />
        ))}
      </span>
    </div>
  )
}

/** A duel (decision #78): the same question for both, the first right answer takes a life, 3 lives each. */
export function DuelPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const q = useDuel(id)
  const s = q.data
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [])
  // A sound when a round is decided, and at the end.
  const decided = s?.round?.ended ? `${s.round.round}:${s.round.won_by}` : null
  useEffect(() => {
    if (!decided) return
    playSfx(decided.endsWith(':me') ? 'correct' : 'wrong')
  }, [decided])
  useEffect(() => {
    if (s?.status === 'done') playSfx(s.winner === 'me' ? 'victory' : 'defeat')
  }, [s?.status, s?.winner])

  const since = (now - q.dataUpdatedAt) / 1000
  const secs = (ms: number | null) => Math.max(0, Math.ceil((ms ?? 0) / 1000 - since))
  const them = s?.opponent?.name ?? t('duels.someone')

  async function run(work: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (e) {
      setError(t(e instanceof DuelError ? e.message : 'duels.errors.generic'))
    } finally {
      setBusy(false)
      void queryClient.invalidateQueries({ queryKey: duelKey(id) })
    }
  }
  const submit = (a: AnswerPayload) => s?.round && void run(() => answerDuel(s.id, s.round!.round, a))
  const again = () => void run(async () => navigate(`/duel/${(await joinArena()).duel_id}`, { replace: true }))
  const leave = () => void run(async () => {
    await cancelDuel(id!)
    if (s?.status !== 'active') navigate(s?.kind === 'arena' ? '/arena' : '/friends')
  })
  const back = s?.kind === 'friend' ? '/friends' : '/arena'

  let body: React.ReactNode
  if (!s) body = <p className={box}>{t('common.loading')}</p>
  else if (s.status === 'waiting' || s.status === 'invited') {
    body = (
      <div className={`${box} flex flex-col items-center gap-2 text-center`}>
        <Swords size={36} className="animate-pulse text-wood-dark" aria-hidden />
        <p className="font-display text-xl font-bold">{s.status === 'waiting' ? t('duels.searching') : t('duels.waitingFriend', { name: them })}</p>
        <p className="text-sm text-wood-dark/80">{s.status === 'waiting' ? t('duels.searchingHelp') : t('duels.inviteHelp')}</p>
        <Button variant="secondary" disabled={busy} onClick={leave}>{t('duels.cancel')}</Button>
      </div>
    )
  } else if (s.status === 'expired' || s.status === 'declined' || s.status === 'cancelled') {
    const text = s.kind === 'arena' && s.status === 'expired' && !s.round ? t('duels.noOne') : s.status === 'declined' ? t('duels.declined', { name: them }) : s.status === 'expired' ? t('duels.expired') : t('duels.cancelled')
    body = (
      <div className={`${box} flex flex-col items-center gap-2 text-center`}>
        <p className="font-display text-lg font-bold">{text}</p>
        <div className="flex gap-2">
          {s.kind === 'arena' && <Button disabled={busy} onClick={again}>{t('duels.tryAgain')}</Button>}
          <Link to={back} className={buttonClasses('secondary', 'md')}>{t('common.back')}</Link>
        </div>
      </div>
    )
  } else if (s.status === 'done') {
    body = (
      <div className={`${box} flex flex-col items-center gap-2 text-center`}>
        <p className="title-outline font-display text-4xl font-bold text-gold short:text-3xl">
          {s.winner === 'me' ? t('duels.win') : s.winner === 'them' ? t('duels.lose', { name: them }) : t('duels.draw')}
        </p>
        {s.rating && (
          <>
            <p className="font-display font-bold">{t('duels.rating', { before: s.rating.before, after: s.rating.after })}</p>
            <p className="flex items-center gap-2 font-semibold">{t('duels.yourTitle')} <RankBadge title={s.rating.title} /></p>
          </>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {s.kind === 'arena' && <Button disabled={busy} onClick={again}>{t('duels.again')}</Button>}
          <Link to={back} className={buttonClasses('secondary', 'md')}>{s.kind === 'arena' ? t('duels.arena') : t('friends.title')}</Link>
        </div>
      </div>
    )
  } else {
    const r = s.round
    const result = r?.ended && r.reveal && r.question
      ? { correct: r.my_answer?.correct ?? false, correct_answer: r.reveal.answer, explanation: r.reveal.explanation, wrong_reason: null }
      : null
    body = (
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        {!r || !r.question ? (
          <p className={`${box} text-center font-display text-2xl font-bold`}>{t('duels.getReady')} {secs(s.starts_in_ms) || ''}</p>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <span className="shrink-0 rounded-full bg-wood px-2 text-xs font-bold text-cream">{t('duels.round', { n: r.round })}</span>
              <ProgressBar thin value={r.ended ? 0 : secs(r.ends_in_ms) / 20} label={t('duels.timeLeft')} className="h-3! flex-1" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <QuestionCard key={`${r.round}:${r.question.id}`} question={r.question} busy={busy} answered={Boolean(r.my_answer) || r.ended} result={result} onSubmit={submit} />
            </div>
            {!r.ended && r.my_answer && <p role="status" className="font-display font-semibold">{r.my_answer.correct ? t('duels.youRight') : t('duels.youWrong')}</p>}
            {!r.ended && !r.my_answer && r.their_answered && <p className="text-sm font-semibold text-wood-dark/80">{t('duels.theyAnswered', { name: them })}</p>}
            {r.ended && (
              <p role="status" className={`${box} text-center font-display font-bold`}>
                {r.won_by === 'me' ? t('duels.wonRound', { name: them }) : r.won_by === 'them' ? t('duels.lostRound', { name: them }) : t('duels.noneRound')}
                {s.next_in_ms !== null && <span className="block text-sm font-semibold text-wood-dark/80">{t('duels.nextIn', { s: secs(s.next_in_ms) })}</span>}
              </p>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop />
      <div className="relative mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6 short:h-dvh short:gap-1.5 short:py-2">
        <header className={`${box} flex items-center gap-3 short:py-1`}>
          <Player name={t('duels.you')} title={s?.me.title ?? 'common'} lives={s?.me.lives ?? 3} mine />
          <Swords className="shrink-0 text-wood-dark" aria-hidden />
          {s?.opponent ? <Player name={them} title={s.opponent.title} lives={s.opponent.lives} /> : <span className="flex-1" />}
          {s?.status === 'active' && (
            <Button variant="secondary" onClick={() => setLeaving(true)} className="shrink-0 short:min-h-8 short:text-xs">{t('duels.leave')}</Button>
          )}
        </header>
        {leaving && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger/50 bg-cream p-2 text-sm">
            <span className="flex-1 font-semibold">{t('duels.leaveConfirm')}</span>
            <Button variant="secondary" onClick={() => setLeaving(false)}>{t('duels.stay')}</Button>
            <Button onClick={() => { setLeaving(false); leave() }}>{t('duels.leaveYes')}</Button>
          </div>
        )}
        {error && <p role="alert" className="rounded-xl border-2 border-danger bg-danger/10 p-2 text-sm font-semibold">{error}</p>}
        {body}
      </div>
    </main>
  )
}
