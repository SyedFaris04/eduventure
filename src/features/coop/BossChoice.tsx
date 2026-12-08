import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Swords, Users } from 'lucide-react'
import { Button } from '../../components/ui'
import { useGame } from '../../game/store'
import type { BossId } from '../../game/map'
import { Snapshot } from '../../world3d/SnapshotImage'
import { bossText } from '../battle/BossPanel'
import { coopKey, CoopError, startCoop } from './coopApi'

/** At a boss, the party leader with a party member on the island picks: fight together or alone. */
export function BossChoice({ boss, onAlone }: { boss: BossId; onAlone: () => void }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = t(bossText(boss, 'name'))

  async function together() {
    setBusy(true)
    setError(null)
    try {
      const s = await startCoop(boss)
      queryClient.setQueryData(coopKey(s.fight_id), s)
      useGame.setState({ coop: s.fight_id, boss: null })
    } catch (e) {
      setError(e instanceof CoopError ? e.message : 'coop.errors.generic')
      setBusy(false)
    }
  }

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-ink/55 p-3 short:p-1">
      <section role="dialog" aria-modal="true" aria-label={name} className="flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl border-4 border-wood bg-cream p-5 text-center shadow-[0_0_0_3px_var(--color-wood-dark)] short:gap-2 short:p-3">
        <Snapshot subject={{ kind: 'boss', boss }} px={160} alt="" className="size-24 short:size-16" />
        <p className="font-display text-xl font-bold text-wood-dark">{name}</p>
        <p className="font-semibold">{t('coop.choice')}</p>
        {error && <p role="alert" className="text-sm font-semibold text-danger">{t(error)}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => void together()} disabled={busy}>
            <Users size={18} aria-hidden /> {t('coop.together')}
          </Button>
          <Button variant="secondary" onClick={onAlone} disabled={busy}>
            <Swords size={18} aria-hidden /> {t('coop.alone')}
          </Button>
        </div>
        <Button variant="secondary" onClick={() => useGame.setState({ boss: null })} disabled={busy} className="min-h-9!">
          {t('battle.backToVillage')}
        </Button>
      </section>
    </div>
  )
}
