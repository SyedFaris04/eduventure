import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Swords } from 'lucide-react'
import { Button } from '../../components/ui'
import { playSfx } from '../../audio/engine'
import { useSession } from '../authentication/useSession'
import { answerInvite, DuelError, myDuelsKey, useMyDuels } from './duelsApi'

/** A friend's challenge to a duel (accept or not), or the way back to my own running duel. Checked every 5 s. */
export function DuelInvites() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const data = useMyDuels(uid).data
  const [error, setError] = useState<string | null>(null)
  const invite = data?.invites[0]
  const current = data?.current

  const answer = async (accept: boolean) => {
    if (!invite) return
    setError(null)
    try {
      await answerInvite(invite.duel_id, accept)
      if (accept) {
        playSfx('tap')
        navigate(`/duel/${invite.duel_id}`)
      }
    } catch (e) {
      setError(t(e instanceof DuelError ? e.message : 'duels.errors.generic'))
    } finally {
      void queryClient.invalidateQueries({ queryKey: myDuelsKey(uid) })
    }
  }

  if (invite)
    return (
      <div role="alertdialog" aria-label={t('duels.invite', { name: invite.name ?? t('friends.someone') })} className="pointer-events-auto fixed inset-x-2 top-2 z-50 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-2xl border-[3px] border-wood-dark bg-gold p-2 shadow-[0_4px_0_var(--color-wood-dark)]">
        <Swords aria-hidden />
        <p className="min-w-0 flex-1 font-display font-bold">{t('duels.invite', { name: invite.name ?? t('friends.someone') })}</p>
        <Button onClick={() => void answer(true)} className="min-h-9!">{t('duels.accept')}</Button>
        <Button variant="secondary" onClick={() => void answer(false)} className="min-h-9!">{t('duels.decline')}</Button>
        {error && <p role="alert" className="basis-full text-sm font-semibold">{error}</p>}
      </div>
    )
  if (current && current.status === 'active' && pathname !== `/duel/${current.duel_id}`)
    return (
      <Button onClick={() => navigate(`/duel/${current.duel_id}`)} className="pointer-events-auto fixed start-1/2 top-2 z-50 min-h-9! -translate-x-1/2 rtl:translate-x-1/2">
        <Swords size={16} aria-hidden /> {t('duels.backToDuel')}
      </Button>
    )
  return null
}
