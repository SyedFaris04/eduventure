import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Swords } from 'lucide-react'
import { Button } from '../../components/ui'
import { playSfx } from '../../audio/engine'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { useSession } from '../authentication/useSession'
import { leaderOf, useMyParty } from '../party/partyApi'
import { bossText } from '../battle/BossPanel'
import { BOSS_PLACE, coopKey, CoopError, joinCoop, wasClosed } from './coopApi'

/**
 * A party member on the boss's island is asked to join the leader's team fight while it forms (30 seconds). Not
 * during a battle: it shows when the battle ends, if the fight is still forming.
 */
export function CoopJoinPrompt() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const party = useMyParty(useSession().session?.user.id).data?.party ?? null
  const busy = useGame((s) => Boolean(s.battle || s.boss || s.coop))
  const here = usePlace((s) => s.place)
  const visiting = usePlace((s) => s.visiting)
  const [notNow, setNotNow] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fight = party?.fight
  if (!fight || fight.status !== 'forming' || fight.joined || fight.leader || busy || visiting || here !== BOSS_PLACE[fight.boss_id]) return null
  // Joining checks the island the server last heard from this player: wait for that poll after arriving.
  if (party?.members.find((m) => m.you)?.place !== BOSS_PLACE[fight.boss_id]) return null
  if (notNow === fight.id || wasClosed(fight.id)) return null
  const label = t('coop.joinPrompt', { name: leaderOf(party)?.name ?? t('friends.someone'), boss: t(bossText(fight.boss_id, 'name')) })

  async function join(id: string) {
    setError(null)
    try {
      const s = await joinCoop(id)
      queryClient.setQueryData(coopKey(id), s)
      playSfx('tap')
      useGame.setState({ coop: id })
    } catch (e) {
      setError(t(e instanceof CoopError ? e.message : 'coop.errors.generic'))
    }
  }

  return (
    <div role="alertdialog" aria-label={label} className="pointer-events-auto fixed inset-x-2 top-32 z-50 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-2xl border-[3px] border-wood-dark bg-cream p-2 shadow-[0_4px_0_var(--color-wood-dark)] short:top-28">
      <Swords aria-hidden />
      <p className="min-w-0 flex-1 font-display font-bold">{label}</p>
      <Button onClick={() => void join(fight.id)} className="min-h-9!">{t('coop.join')}</Button>
      <Button variant="secondary" onClick={() => setNotNow(fight.id)} className="min-h-9!">{t('coop.notNow')}</Button>
      {error && <p role="alert" className="basis-full text-sm font-semibold">{error}</p>}
    </div>
  )
}
