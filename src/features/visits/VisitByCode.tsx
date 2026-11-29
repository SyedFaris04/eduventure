import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Users } from 'lucide-react'
import { Button } from '../../components/ui'
import { usePlace } from '../../game/placeStore'
import { useGame } from '../../game/store'
import { visitIsland } from './visitsApi'

/** On Pak Hamid's list: type a friend's island code and sail there (read-only, decision #67). */
export function VisitByCode() {
  const { t } = useTranslation()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const id = useId()

  async function go() {
    setBusy(true)
    setError(null)
    try {
      const visit = await visitIsland(code.trim().toUpperCase())
      usePlace.setState({ visiting: visit })
      useGame.setState({ jetty: false, travel: { to: 'my_island' } })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-1 rounded-2xl border-[3px] border-wood/40 bg-white/85 px-3 py-2 short:flex-row short:flex-wrap short:items-center short:gap-x-3 short:py-1">
      <label htmlFor={id} className="flex items-center gap-1.5 font-display font-semibold short:text-sm">
        <Users size={18} aria-hidden /> {t('visits.visitRow')}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          aria-label={t('visits.codeLabel')}
          value={code}
          maxLength={6}
          autoCapitalize="characters"
          onChange={(e) => setCode(e.target.value)}
          className="min-h-10 w-32 rounded-xl border-[3px] border-wood/60 bg-white px-2 font-display text-lg tracking-widest uppercase short:min-h-9 short:text-base"
        />
        <Button onClick={() => void go()} disabled={busy || code.trim().length !== 6}>
          {t('visits.visit')}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {t(error)}
        </p>
      )}
    </div>
  )
}
