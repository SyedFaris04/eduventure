import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { Button } from '../../components/ui'
import { playSfx } from '../../audio/engine'
import { useSession } from '../authentication/useSession'
import { answerPartyInvite, PartyError, partyKey, useMyParty } from './partyApi'

/** A friend's invitation to their party (accept or not), checked with the party poll. Sits under a duel invitation. */
export function PartyInvites() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const invite = useMyParty(uid).data?.invites[0]
  const [error, setError] = useState<string | null>(null)
  if (!invite) return null
  const label = t('party.invite', { name: invite.from.name ?? t('friends.someone') })

  const answer = async (accept: boolean) => {
    setError(null)
    try {
      await answerPartyInvite(invite.invite_id, accept)
      if (accept) playSfx('tap')
    } catch (e) {
      setError(t(e instanceof PartyError ? e.message : 'party.errors.generic'))
    } finally {
      void queryClient.invalidateQueries({ queryKey: partyKey(uid) })
    }
  }

  return (
    <div role="alertdialog" aria-label={label} className="pointer-events-auto fixed inset-x-2 top-16 z-50 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-2xl border-[3px] border-wood-dark bg-cream p-2 shadow-[0_4px_0_var(--color-wood-dark)] short:top-14">
      <Users aria-hidden />
      <p className="min-w-0 flex-1 font-display font-bold">{label}</p>
      <Button onClick={() => void answer(true)} className="min-h-9!">{t('party.accept')}</Button>
      <Button variant="secondary" onClick={() => void answer(false)} className="min-h-9!">{t('party.decline')}</Button>
      {error && <p role="alert" className="basis-full text-sm font-semibold">{error}</p>}
    </div>
  )
}
