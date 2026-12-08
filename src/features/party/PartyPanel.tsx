import { useState } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Sailboat, Star, UserPlus } from 'lucide-react'
import { Button, buttonClasses, Modal } from '../../components/ui'
import { Snapshot } from '../../world3d/SnapshotImage'
import { useSession } from '../authentication/useSession'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import type { PlaceId } from '../../game/places'
import { leaderOf, leaveParty, PARTY_LINES, PartyError, partyKey, sayParty, type MyParty, type PartyLineKey } from './partyApi'

type Party = NonNullable<MyParty['party']>

/** The party: who is in it and where, the last lines, the ready-made lines (when the player may chat), invite and leave. */
export function PartyPanel({ party, onClose }: { party: Party; onClose: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const someone = t('friends.someone')
  const here = usePlace((s) => s.place)
  const fighting = useGame((s) => Boolean(s.battle || s.boss || s.coop))
  const leader = leaderOf(party)
  // Sailing to the leader's island (as the jetty sails); a place the party can't see (My island, a building) can't be followed.
  const goToLeader = () => {
    if (!leader?.place) return
    usePlace.setState({ visiting: null })
    useGame.setState({ jetty: false, travel: { to: leader.place as PlaceId } })
    onClose()
  }

  async function run(work: () => Promise<void>, then?: () => void) {
    setBusy(true)
    setError(null)
    try {
      await work()
      then?.()
    } catch (e) {
      setError(t(e instanceof PartyError ? e.message : 'party.errors.generic'))
    } finally {
      setBusy(false)
      void queryClient.invalidateQueries({ queryKey: partyKey(uid) })
    }
  }

  return (
    <Modal open onClose={onClose} title={t('party.title')}>
      <div className="flex flex-col gap-3 short:grid short:grid-cols-2 short:gap-2">
        <ul aria-label={t('party.members')} className="flex flex-col gap-1.5 short:gap-1">
          {party.members.map((m) => (
            <li key={m.public_id} className="flex items-center gap-2 rounded-xl border-2 border-wood/30 bg-white/60 p-1.5 short:p-1">
              <Snapshot subject={{ kind: 'hero', appearance: m.appearance }} px={64} alt="" className="w-8 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-display font-bold">
                  <span className="truncate">{m.name ?? someone}</span>
                  {m.leader && <Star size={14} role="img" aria-label={t('party.leader')} className="shrink-0 fill-gold text-wood-dark" />}
                </span>
                <span className="block text-xs text-wood-dark/80">
                  <span>{m.place ? t(`regions.${m.place}.name`) : t('party.away')}</span>
                  {!m.online && (
                    <>
                      {' · '}
                      <span>{t('party.offline')}</span>
                    </>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex min-w-0 flex-col gap-2 short:gap-1.5">
          {party.lines.length > 0 && (
            <div className="flex flex-col gap-0.5 rounded-xl bg-white/50 p-1.5 text-sm">
              {party.lines.map((l) => (
                <p key={`${l.at}-${l.public_id}`} className="truncate">
                  {t('party.said', { name: l.name ?? someone, line: t(`party.line.${l.line}`) })}
                </p>
              ))}
            </div>
          )}
          {party.can_say && (
            <div role="group" aria-label={t('party.lines')} className="flex flex-wrap gap-1">
              {PARTY_LINES.map((line: PartyLineKey) => (
                <Button key={line} variant="secondary" disabled={busy} onClick={() => void run(() => sayParty(line))} className="min-h-8! px-2! text-xs">
                  {t(`party.line.${line}`)}
                </Button>
              ))}
            </div>
          )}
          {leader && !leader.you && leader.place !== here && (
            <div className="flex flex-col gap-0.5">
              <Button disabled={!leader.place || fighting} onClick={goToLeader} className="min-h-9! short:min-h-8!">
                <Sailboat size={16} aria-hidden /> {t('party.goToLeader')}
              </Button>
              {!leader.place && <p className="text-xs text-wood-dark/80">{t('party.cantFollow', { name: leader.name ?? someone })}</p>}
            </div>
          )}
          {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Link to="/friends" className={buttonClasses('secondary', 'md', 'min-h-9! short:min-h-8!')}>
              <UserPlus size={16} aria-hidden /> {t('party.inviteFriends')}
            </Link>
            <Button variant="secondary" disabled={busy} onClick={() => void run(leaveParty, onClose)} className="min-h-9! short:min-h-8!">
              {t('party.leave')}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
