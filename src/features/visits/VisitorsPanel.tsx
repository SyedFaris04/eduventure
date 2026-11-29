import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { codeKey, setIslandVisits, useCompliments, useIslandCode } from './visitsApi'

/** The owner's side (decision #67): open or close visits, the code to share, and the visitor board. */
export function VisitorsPanel() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const code = useIslandCode()
  const board = useCompliments()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function toggle(open: boolean) {
    setBusy(true)
    setError(null)
    try {
      queryClient.setQueryData(codeKey, await setIslandVisits(open))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 short:grid short:grid-cols-2 short:gap-x-4 short:gap-y-2">
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" className="size-5 accent-grass-dark" checked={code.data?.open ?? false} disabled={busy || !code.data} onChange={(e) => void toggle(e.target.checked)} />
          {t('visits.openLabel')}
        </label>
        {error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {t(error)}
          </p>
        )}
        <p className="text-sm">{t('visits.code')}</p>
        <p className="font-display text-3xl font-bold tracking-[0.3em] text-wood-dark short:text-2xl">{code.data?.code ?? '······'}</p>
        <p className="text-xs text-ink/70">{t(code.data?.open ? 'visits.shareOpen' : 'visits.shareClosed')}</p>
      </div>
      <section className="flex flex-col gap-1">
        <h3 className="font-display font-bold text-wood-dark">{t('visits.board')}</h3>
        {board.data?.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {board.data.map((c) => (
              <li key={c.phrase} className="flex justify-between gap-2 rounded-xl border-2 border-wood/30 bg-white/70 px-2 py-0.5">
                <span>{t(`visits.phrase.${c.phrase}`)}</span>
                <span className="font-bold">× {c.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">{t('visits.noCompliments')}</p>
        )}
      </section>
    </div>
  )
}
