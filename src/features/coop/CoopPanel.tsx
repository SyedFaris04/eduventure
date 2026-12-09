import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Flag, Heart, Smile } from 'lucide-react'
import { Button } from '../../components/ui'
import { useGame, reactToAnswer } from '../../game/store'
import { Snapshot } from '../../world3d/SnapshotImage'
import { playSfx } from '../../audio/engine'
import type { AnswerPayload } from '../battle/battleApi'
import type { PublicQuestion } from '../battle/questionSchema'
import { QuestionCard } from '../battle/QuestionCard'
import { HelperBar } from '../battle/HelperBar'
import { LevelUp, MIN_READ_MS, MissionNotes, Rewards, usePlayerLevel, useProgressRefresh } from '../battle/BattlePanel'
import { bossText, GUARDIAN_ROUNDS, ISLAND_ROUNDS, openBossAlone } from '../battle/BossPanel'
import { MyPetCheer } from '../pet/PetCheer'
import { EMOTE_ICON, EMOTES, useRoom } from '../multiplayer/useRoom'
import {
  answerCoop, beginCoop, cancelCoop, closeFight, coopEmote, coopFifty, coopKey, CoopError, isGone, isOpen, leaveCoop, useCoopState,
  type CoopEvent, type CoopResult, type CoopState,
} from './coopApi'

/** The open team boss fight (useGame.coop): forming, the fight itself, and how it ended. */
export function CoopPanel() {
  const id = useGame((s) => s.coop)
  return id ? <Fight key={id} id={id} /> : null
}

function Fight({ id }: { id: string }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { setTotals, refreshAll } = useProgressRefresh()
  const { level, startLevel } = usePlayerLevel()
  const poll = useCoopState(id)
  // A fight the server no longer has shows as called off, not as the last screen it sent.
  const s = isGone(poll.error) ? undefined : poll.data
  const canEmote = useRoom((r) => r.canEmote)
  const [result, setResult] = useState<CoopResult | null>(null)
  const [asked, setAsked] = useState<PublicQuestion | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [emotes, setEmotes] = useState(false)
  const shownAt = useRef(Date.now())
  const question = result ? asked : (s?.you?.question ?? null)
  const questionId = question?.id
  useEffect(() => {
    shownAt.current = Date.now()
  }, [questionId])

  // The end of a fight seen running: its sound, and fresh XP, gold, missions and achievements.
  const status = s?.status
  const wasRunning = useRef(false)
  useEffect(() => {
    if (status === 'active') wasRunning.current = true
    else if (status && status !== 'forming' && wasRunning.current) {
      wasRunning.current = false
      playSfx(status === 'won' ? 'victory' : 'defeat')
      void refreshAll()
    }
  }, [status, refreshAll])

  const name = s ? t(bossText(s.boss_id, 'name')) : ''
  const me = s?.fighters.find((f) => f.you)
  const someone = t('friends.someone')
  const leaderName = s?.fighters.find((f) => f.leader)?.name ?? someone

  async function run(work: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (e) {
      setError(e instanceof CoopError ? e.message : 'coop.errors.generic')
    } finally {
      setBusy(false)
      void poll.refetch()
    }
  }

  function close() {
    closeFight(id)
    useGame.setState({ coop: null })
    void refreshAll()
  }

  async function submit(answer: AnswerPayload) {
    const q = s?.you?.question
    if (!q || busy || result) return
    setBusy(true)
    setError(null)
    const wait = MIN_READ_MS - (Date.now() - shownAt.current)
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    try {
      const r = await answerCoop(id, answer)
      setAsked(q)
      setResult(r)
      queryClient.setQueryData(coopKey(id), r.state)
      setTotals(r.totals)
      playSfx(r.correct ? 'correct' : 'wrong')
      reactToAnswer(r.correct, r.state.status === 'won')
    } catch (e) {
      // An answer that lands just after a teammate's final hit: the fight is over, and the poll shows the result.
      const key = e instanceof CoopError ? e.message : 'coop.errors.generic'
      if (key !== 'coop.errors.ended') setError(key)
      void poll.refetch()
    } finally {
      setBusy(false)
    }
  }

  function next() {
    setResult(null)
    setAsked(null)
  }

  async function fifty() {
    if (!s?.you) return
    await run(async () => {
      const r = await coopFifty(id)
      queryClient.setQueryData<CoopState>(coopKey(id), (old) => (old?.you ? { ...old, you: { ...old.you, helpers: { ...old.you.helpers, fifty_used: true, hidden: r.hidden } } } : old))
    })
  }

  const feedLine = (e: CoopEvent) =>
    e.kind === 'hit' ? t('coop.hit', { name: e.name ?? someone })
    : e.kind === 'out' ? t('coop.wentOut', { name: e.name ?? someone })
    : t('coop.emoted', { name: e.name ?? someone, emote: e.emote ? EMOTE_ICON[e.emote] : '' })

  const roundKeys = s?.boss_id === 'guardian' ? GUARDIAN_ROUNDS : ISLAND_ROUNDS
  const left = s ? s.need - s.progress : 0
  const running = s?.status === 'active'
  const ended = s && !isOpen(s)

  // Leave fight (asks first), the emotes, Continue and Close: in the boss column, so they stay on screen on sideways phones.
  const actions = (className: string) => (
    <div className={className}>
      {leaving ? (
        <div role="group" aria-label={t('coop.leaveSure')} className="flex flex-col gap-1.5 rounded-xl bg-cream/90 p-2 text-sm font-semibold text-ink">
          <p>{t('coop.leaveSure')}</p>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={busy} onClick={() => void run(async () => (await leaveCoop(id), close()))} className="min-h-9!">
              {t('coop.leaveYes')}
            </Button>
            <Button onClick={() => setLeaving(false)} className="min-h-9!">{t('coop.stay')}</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {me && isOpen(s) && !(s?.status === 'forming' && me.leader) && (
            <Button variant="secondary" disabled={busy} onClick={() => setLeaving(true)} className="min-h-9!">
              <Flag size={16} aria-hidden /> {t('coop.leave')}
            </Button>
          )}
          {me && isOpen(s) && canEmote && (
            <Button variant="secondary" aria-label={t('multiplayer.emotes')} aria-expanded={emotes} onClick={() => setEmotes((o) => !o)} className="min-h-9!">
              <Smile size={18} aria-hidden />
            </Button>
          )}
          {result && running && <Button onClick={next} className="min-h-9!">{t('battle.continue')}</Button>}
          {(ended || poll.isError) && <Button onClick={close} className="min-h-9!">{t('common.close')}</Button>}
        </div>
      )}
    </div>
  )

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-ink/55 p-3 short:p-1">
      <section role="dialog" aria-modal="true" aria-label={s ? t('coop.title', { boss: name }) : t('coop.titlePlain')} className="w-full max-w-xl rounded-3xl border-4 border-wood bg-cream shadow-[0_0_0_3px_var(--color-wood-dark),0_16px_40px_rgb(0_0_0/0.4)] short:flex short:max-h-full short:max-w-4xl short:overflow-hidden">
        <header className="flex flex-col gap-2 rounded-t-[20px] bg-gradient-to-b from-[#8fa3c7] to-[#5e7aa6] p-3 text-cream short:w-60 short:shrink-0 short:rounded-se-none short:rounded-s-[20px] short:p-2">
          {/* A full team and feed may not fit a small phone: this part scrolls, the buttons below stay on screen. */}
          <div className="flex flex-col gap-2 short:my-auto short:min-h-0 short:overflow-y-auto">
            {s && (
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Snapshot subject={{ kind: 'boss', boss: s.boss_id }} px={160} alt="" className={`size-16 shrink-0 short:size-12 ${result?.correct ? 'battle-hit' : 'hero-bob'}`} />
                  <p className="min-w-0 font-display text-lg font-bold short:text-base">{name}</p>
                </div>
                {s.status !== 'forming' && s.status !== 'cancelled' && (
                  <ol aria-label={t('boss.roundOf', { n: s.round, total: s.rounds })} className="flex gap-1">
                    {roundKeys.map((k, i) => (
                      <li key={k} className={`flex-1 rounded-full border-2 border-wood-dark px-1 text-center text-[11px] font-bold ${i + 1 < s.round || s.status === 'won' ? 'bg-grass text-ink' : i + 1 === s.round ? 'bg-gold text-ink' : 'bg-cream/40 text-cream'}`}>
                        {t(`boss.rounds.${k}`)}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
            {running && s && (
              <div role="img" aria-label={t('coop.health', { n: left, total: s.need })} className="h-3 w-full overflow-hidden rounded-full border-2 border-wood-dark bg-cream/40">
                <div className="h-full bg-danger transition-[width]" style={{ width: `${(left / s.need) * 100}%` }} />
              </div>
            )}
            {s && s.fighters.length > 0 && (
              <ul aria-label={t('coop.team')} className="flex w-full flex-col gap-0.5 text-sm font-bold short:text-xs">
                {s.fighters.map((f) => (
                  <FighterRow key={f.public_id} f={f} someone={someone} />
                ))}
              </ul>
            )}
            {s && isOpen(s) && s.feed.length > 0 && (
              <ul aria-label={t('coop.feed')} className="w-full space-y-0.5 rounded-xl bg-ink/25 px-2 py-1 text-xs font-semibold">
                {s.feed.slice(0, 3).map((e) => (
                  <li key={`${e.at}-${e.public_id}-${e.kind}`} className="truncate">{feedLine(e)}</li>
                ))}
              </ul>
            )}
          </div>
          {actions('w-full shrink-0')}
        </header>

        <div className="space-y-3 p-4 short:min-h-0 short:flex-1 short:space-y-2 short:overflow-y-auto short:p-3">
          {error && (
            <p role="alert" className="rounded-xl border-2 border-danger bg-danger/10 p-2 text-sm font-semibold">
              {t(error)}
            </p>
          )}
          {!s && !poll.isError && <p className="font-display text-wood-dark">{t('common.loading')}</p>}
          {poll.isError && !s && <p className="font-display text-lg font-bold text-wood-dark">{t('coop.calledOff')}</p>}

          {emotes && me && isOpen(s) && (
            <div role="group" aria-label={t('multiplayer.emotes')} className="flex flex-wrap gap-1">
              {EMOTES.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={t(`multiplayer.emote.${e}`)}
                  title={t(`multiplayer.emote.${e}`)}
                  onClick={() => {
                    setEmotes(false)
                    void run(() => coopEmote(id, e))
                  }}
                  className="grid size-10 place-items-center rounded-full border-2 border-wood bg-white text-xl"
                >
                  <span aria-hidden>{EMOTE_ICON[e]}</span>
                </button>
              ))}
            </div>
          )}

          {s?.status === 'forming' &&
            (me?.leader ? (
              <div className="space-y-2">
                <p className="text-sm font-semibold">{t('coop.formingLeader')}</p>
                <div className="flex gap-2">
                  <Button disabled={busy || s.fighters.length < 2} onClick={() => void run(() => beginCoop(id))}>
                    {t('coop.start')}
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={() => void run(async () => (await cancelCoop(id), close()))}>
                    {t('coop.cancel')}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold">{t('coop.formingMember', { name: leaderName })}</p>
            ))}

          {s?.status === 'cancelled' && (
            <div className="space-y-2 text-center">
              <p className="font-display text-2xl font-bold text-wood-dark">{s.nobody_joined ? t('coop.nobodyJoined') : t('coop.calledOff')}</p>
              {s.nobody_joined && <p>{t('coop.nobodyJoinedText')}</p>}
              <div className="flex justify-center gap-2">
                {s.nobody_joined && (
                  <Button
                    onClick={() => {
                      closeFight(id)
                      openBossAlone(s.boss_id)
                    }}
                  >
                    {t('coop.alone')}
                  </Button>
                )}
              </div>
            </div>
          )}

          {running && s?.you && s.you.status !== 'active' && !result && <p className="text-sm font-bold text-wood-dark">{t(s.you.hearts === 0 ? 'coop.youAreOut' : 'coop.youAreOutAway')}</p>}
          {running && s?.you?.status === 'active' && !result && question && (
            <HelperBar level={level} helpers={s.you.helpers} question={question} onFifty={() => void fifty()} busy={busy} />
          )}
          {question && (running || result) && (
            <QuestionCard key={question.id} question={question} hidden={result ? undefined : s?.you?.helpers.hidden} busy={busy} result={result} onSubmit={submit}>
              {result?.second_chance && <p className="text-sm font-bold text-grass-dark">{t('battle.secondChance')}</p>}
              {result && !result.correct && <MyPetCheer />}
              <MissionNotes ids={result?.missions_completed} />
            </QuestionCard>
          )}

          {s && ended && s.status !== 'cancelled' && (
            <div className="space-y-2 text-center">
              {s.status === 'won' ? (
                <>
                  <p className="font-display text-3xl font-bold text-wood-dark">{t(bossText(s.boss_id, 'victory'))}</p>
                  {s.you?.won ? (
                    <div className="flex flex-col items-center gap-2">
                      <p className="text-sm font-semibold text-grass-dark">{t('boss.trophyHint')}</p>
                      {s.you.reward?.already_today ? (
                        <p className="text-sm font-semibold">{t(bossText(s.boss_id, 'alreadyToday'))}</p>
                      ) : (
                        s.you.reward && <Rewards xp={s.you.reward.xp} gold={s.you.reward.gold} />
                      )}
                      {s.you.reward?.leveled_up && <LevelUp level={Math.max(level, result?.totals.level ?? 0)} from={startLevel} />}
                    </div>
                  ) : (
                    <p className="font-semibold">{t('coop.needed3')}</p>
                  )}
                </>
              ) : (
                <>
                  <p className="font-display text-3xl font-bold text-wood-dark">{t('battle.lost')}</p>
                  <p className="font-semibold">{s.status === 'abandoned' ? t('coop.abandoned') : t('coop.lost')}</p>
                </>
              )}
            </div>
          )}

        </div>
      </section>
    </div>
  )
}

function FighterRow({ f, someone }: { f: CoopState['fighters'][number]; someone: string }) {
  const { t } = useTranslation()
  return (
    <li className={`flex items-center gap-1.5 ${f.status === 'out' ? 'opacity-70' : ''}`}>
      <span className="min-w-0 flex-1 truncate">{f.name ?? someone}</span>
      <span role="img" aria-label={t('boss.hearts', { n: f.hearts })} className="flex">
        {Array.from({ length: 3 }, (_, i) => (
          <Heart key={i} size={12} className={i < f.hearts ? 'fill-danger text-danger' : 'opacity-50'} aria-hidden />
        ))}
      </span>
      <span>{t('coop.right', { n: f.right })}</span>
      {f.status === 'out' && <span>{t('coop.out')}</span>}
    </li>
  )
}
