import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, MessageCircle, RefreshCw, Swords, UserPlus, Users, UsersRound, X } from 'lucide-react'
import { Button, buttonClasses, Paged } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { useSession } from '../authentication/useSession'
import { SceneBackdrop } from '../landing/SceneBackdrop'
import { FriendChat } from './FriendChat'
import { challengeFriend, DuelError } from '../duels/duelsApi'
import { inviteToParty, PartyError, partyKey } from '../party/partyApi'
import { PartyInvites } from '../party/PartyInvites'
import { DuelInvites } from '../duels/DuelInvites'
import { addFriend, answerRequest, friendsKey, FriendsError, newFriendCode, removeFriend, useFriends, usePresence, type Friend, type FriendCard } from './friendsApi'

const box = 'rounded-2xl border-[3px] border-wood bg-cream/95 p-3 shadow-[0_3px_0_var(--color-wood-dark)] short:p-2'

/** Friends (decision #77): my code to share in person, adding by code, requests, the list and chat. */
export function FriendsPage() {
  const { t } = useTranslation()
  const short = useShortScreen()
  const uid = useSession().session?.user.id
  usePresence(uid)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const data = useFriends(uid).data
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [chatWith, setChatWith] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Friend | null>(null)
  const nameOf = (f: FriendCard) => f.name ?? t('friends.someone')

  async function run<T>(work: () => Promise<T>, ok: (r: T) => string | null) {
    setBusy(true)
    setNote(null)
    try {
      const r = await work()
      const text = ok(r)
      if (text) setNote({ ok: true, text })
    } catch (e) {
      setNote({ ok: false, text: t(e instanceof FriendsError || e instanceof DuelError || e instanceof PartyError ? e.message : 'friends.errors.generic') })
    } finally {
      setBusy(false)
      void queryClient.invalidateQueries({ queryKey: friendsKey(uid) })
    }
  }

  const friend = data?.friends.find((f) => f.public_id === chatWith)
  let body
  if (!data) body = <p className={box}>{t('common.loading')}</p>
  else if (!data.rights.can_friend) body = <p className={`${box} font-semibold`}>{t(`friends.reason.${data.rights.reason ?? 'other'}`, { defaultValue: t('friends.reason.other') })}</p>
  else
    body = (
      <div className="grid gap-3 md:grid-cols-2 short:min-h-0 short:flex-1 short:grid-cols-2 short:gap-2">
        <div className="flex min-h-0 flex-col gap-3 short:gap-2">
          <section aria-label={t('friends.yourCode')} className={box}>
            <p className="font-display font-bold text-wood-dark">{t('friends.yourCode')}</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-3xl font-bold tracking-[0.3em] text-ink short:text-2xl">{data.code}</span>
              <Button variant="secondary" disabled={busy} onClick={() => void run(newFriendCode, () => t('friends.newCodeDone'))} className="ms-auto short:min-h-8 short:px-2 short:text-xs">
                <RefreshCw size={14} aria-hidden /> {t('friends.newCode')}
              </Button>
            </div>
            <p className="text-xs text-wood-dark/80">{t('friends.codeHelp')}</p>
          </section>
          <form
            className={`${box} flex flex-wrap items-end gap-2`}
            onSubmit={(e) => {
              e.preventDefault()
              const c = code.replace(/\s+/g, '').toUpperCase()
              if (c) void run(() => addFriend(c), (r) => (setCode(''), t(r.status === 'friends' ? 'friends.nowFriends' : 'friends.requested')))
            }}
          >
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold">
              {t('friends.codeLabel')}
              <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={8} autoCapitalize="characters" autoComplete="off" className="min-h-11 rounded-xl border-2 border-wood/40 bg-white px-3 font-mono uppercase tracking-widest short:min-h-9" />
            </label>
            <Button type="submit" disabled={busy || !code.trim()} className="short:min-h-9">
              <UserPlus size={16} aria-hidden /> {t('friends.addButton')}
            </Button>
          </form>
          {note && (
            <p role={note.ok ? 'status' : 'alert'} className={`rounded-xl border-2 p-2 text-sm font-semibold ${note.ok ? 'border-grass-dark bg-grass/20' : 'border-danger bg-danger/10'}`}>
              {note.text}
            </p>
          )}
          {data.incoming.length > 0 && (
            <ul aria-label={t('friends.incoming')} className={`${box} space-y-1`}>
              <li className="font-display font-bold text-wood-dark">{t('friends.incoming')}</li>
              {data.incoming.map((r) => (
                <li key={r.public_id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-semibold">{nameOf(r)}</span>
                  <Button aria-label={t('friends.acceptName', { name: nameOf(r) })} disabled={busy} onClick={() => void run(() => answerRequest(r.public_id, true), () => t('friends.nowFriends'))} className="short:min-h-8 short:text-xs">
                    {t('friends.accept')}
                  </Button>
                  <Button variant="secondary" aria-label={t('friends.declineName', { name: nameOf(r) })} disabled={busy} onClick={() => void run(() => answerRequest(r.public_id, false), () => null)} className="short:min-h-8 short:text-xs">
                    {t('friends.decline')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {data.outgoing.length > 0 && (
            <ul aria-label={t('friends.outgoing')} className={`${box} space-y-1 text-sm`}>
              <li className="font-display font-bold text-wood-dark">{t('friends.outgoing')}</li>
              {data.outgoing.map((r) => (
                <li key={r.public_id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">{nameOf(r)}</span>
                  <button type="button" aria-label={t('friends.cancelName', { name: nameOf(r) })} disabled={busy} onClick={() => void run(() => removeFriend(r.public_id), () => null)} className="rounded p-1 hover:bg-wood/10">
                    <X size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <section aria-label={t('friends.list')} className={`${box} flex min-h-0 flex-col gap-2`}>
          <p className="font-display font-bold text-wood-dark">{t('friends.list')}</p>
          {removing && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger/50 bg-danger/5 p-2 text-sm">
              <span className="flex-1 font-semibold">{t('friends.removeConfirm', { name: nameOf(removing) })}</span>
              <Button variant="secondary" onClick={() => setRemoving(null)}>{t('friends.cancel')}</Button>
              <Button onClick={() => { const f = removing; setRemoving(null); void run(() => removeFriend(f.public_id), () => null) }}>{t('friends.removeYes')}</Button>
            </div>
          )}
          {data.friends.length === 0 ? (
            <p className="text-sm font-semibold text-wood-dark/80">{t('friends.empty')}</p>
          ) : (
            <Paged list items={data.friends} perPage={short ? 3 : Infinity} label={t('friends.list')} boxProps={{ 'aria-label': t('friends.list') }} className="flex flex-col gap-1.5">
              {(f) => (
                <li key={f.public_id} className="flex items-center gap-2 rounded-xl border-2 border-wood/30 bg-white/60 p-1.5">
                  <span aria-hidden className={`size-3 shrink-0 rounded-full ${f.online ? 'bg-grass-dark' : 'bg-wood/30'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-bold">{nameOf(f)}</span>
                    <span className="text-xs text-wood-dark/80">
                      {f.online ? t('friends.online') : t('friends.offline')}
                      {f.level ? ` · ${t('friends.level', { level: f.level })}` : ''}
                      {f.unread > 0 && <span className="ms-1 rounded-full bg-danger px-1.5 font-bold text-white">{t('friends.unread', { n: f.unread })}</span>}
                    </span>
                  </span>
                  <Button variant="secondary" aria-label={t('duels.challenge', { name: nameOf(f) })} disabled={busy} onClick={() => void run(async () => navigate(`/duel/${(await challengeFriend(f.public_id)).duel_id}`), () => null)} className="px-2.5! short:min-h-8">
                    <Swords size={16} aria-hidden />
                  </Button>
                  <Button
                    variant="secondary"
                    aria-label={t('party.inviteFriend', { name: nameOf(f) })}
                    disabled={busy}
                    onClick={() => void run(() => inviteToParty(f.public_id), () => (void queryClient.invalidateQueries({ queryKey: partyKey(uid) }), t('party.invited', { name: nameOf(f) })))}
                    className="px-2.5! short:min-h-8"
                  >
                    <UsersRound size={16} aria-hidden />
                  </Button>
                  <Button variant="secondary" aria-label={t('friends.chatWith', { name: nameOf(f) })} onClick={() => setChatWith(f.public_id)} className="px-2.5! short:min-h-8">
                    <MessageCircle size={16} aria-hidden />
                  </Button>
                  <button type="button" aria-label={t('friends.removeName', { name: nameOf(f) })} onClick={() => setRemoving(f)} className="rounded p-1 text-wood-dark hover:bg-wood/10">
                    <X size={16} aria-hidden />
                  </button>
                </li>
              )}
            </Paged>
          )}
        </section>
      </div>
    )

  return (
    <main className="relative min-h-dvh short:h-dvh short:overflow-hidden">
      <SceneBackdrop />
      <div className="relative mx-auto flex max-w-4xl flex-col gap-3 px-4 py-6 short:h-dvh short:gap-2 short:py-2">
        <header className="flex items-center gap-3 short:gap-2">
          <Link to="/home" aria-label={t('common.back')} className={buttonClasses('secondary', 'md', 'px-3!')}>
            <ArrowLeft size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
          <h1 className="flex items-center gap-2 rounded-full bg-cream/90 px-4 py-1 text-2xl font-bold text-wood-dark short:py-0.5 short:text-lg">
            <Users aria-hidden /> {t('friends.title')}
          </h1>
        </header>
        {body}
      </div>
      {friend && <FriendChat friend={friend} onClose={() => setChatWith(null)} />}
      <DuelInvites />
      <PartyInvites />
    </main>
  )
}
