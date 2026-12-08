import { useEffect, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Gem } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { useGame } from '../../game/store'
import { saveCharacter, useMyCharacter } from '../character/useCharacter'
import { ownedItemsKey } from '../shop/useShop'
import { eventsKey } from '../events/eventsApi'
import { achievementsKey } from '../journal/achievements'
import { expeditionKey, openVault, useExpedition } from './expeditionApi'

/** The treasure chest in the vault: opens it on the server once, then shows the reward and lets the player wear the hat. */
export function VaultPanel({ uid }: { uid?: string }) {
  const { t } = useTranslation()
  const open = useGame((s) => s.vault)
  const expedition = useExpedition(uid).data
  const me = useMyCharacter(uid).data
  const qc = useQueryClient()
  const vault = useMutation({
    mutationFn: openVault,
    onSuccess: () => {
      for (const key of [expeditionKey(uid), eventsKey(uid), ownedItemsKey(uid), achievementsKey(uid)]) void qc.invalidateQueries({ queryKey: key })
    },
  })
  const wear = useMutation({
    mutationFn: async () => {
      if (!uid || !me) throw new Error('No character')
      await saveCharacter(uid, me.name, { ...me.appearance, accessory: 'explorer_hat' })
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['character', uid] }),
  })
  // Asked once per opening (a ref survives React's development double effects, which would otherwise say "already opened").
  const asked = useRef(false)
  const { mutate } = vault
  useEffect(() => {
    if (open && expedition && !asked.current) {
      asked.current = true
      mutate(expedition.id)
    }
  }, [open, expedition, mutate])
  if (!open) return null
  const close = () => {
    asked.current = false
    vault.reset()
    wear.reset()
    useGame.setState({ vault: null })
  }
  const failed = vault.error && (vault.error as { message?: string }).message !== 'Already opened'
  return (
    <Modal open onClose={close} title={t('prompt.vaultChest')}>
      <div className="flex flex-col items-center gap-3 text-center short:gap-1.5">
        {vault.data ? (
          <>
            <p className="font-display text-xl font-bold text-wood-dark short:text-lg">{t('expedition.reward')}</p>
            {vault.data.item === 'explorer_hat' && (
              <div className="flex items-center gap-3 rounded-2xl border-2 border-gold bg-white/60 px-4 py-2 short:py-1">
                <Gem className="text-path-dark" size={22} aria-hidden />
                <span className="font-display font-semibold">{t('expedition.hat')}</span>
                <Button className="px-3 py-1 text-sm" onClick={() => wear.mutate()} disabled={!me || wear.isPending || wear.isSuccess}>
                  {t('expedition.wear')}
                </Button>
              </div>
            )}
            {wear.isError && <p role="alert" className="text-sm text-red-700">{t('shop.errors.failed')}</p>}
            <p className="text-sm">{t('expedition.exhibit')}</p>
          </>
        ) : vault.error ? (
          <p role={failed ? 'alert' : undefined}>{failed ? t('shop.errors.failed') : t('expedition.opened')}</p>
        ) : (
          <p aria-busy="true">…</p>
        )}
      </div>
    </Modal>
  )
}
