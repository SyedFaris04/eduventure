import { useEffect } from 'react'
import { useGame } from '../../game/store'
import { useSession } from '../authentication/useSession'
import { useMyParty } from '../party/partyApi'
import { wasClosed } from './coopApi'

/** A team fight the player is in reopens by itself (after a reload, or a phone that slept), unless they closed it. */
export function CoopResume() {
  const fight = useMyParty(useSession().session?.user.id).data?.party?.fight
  const open = useGame((s) => s.coop)
  const busy = useGame((s) => Boolean(s.battle || s.boss))
  const id = fight?.joined ? fight.id : null
  useEffect(() => {
    if (id && !open && !busy && !wasClosed(id)) useGame.setState({ coop: id })
  }, [id, open, busy])
  return null
}
