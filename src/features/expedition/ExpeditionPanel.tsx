import { useTranslation } from 'react-i18next'
import { Map as MapIcon } from 'lucide-react'
import { Modal, ProgressBar } from '../../components/ui'
import { useGame } from '../../game/store'
import { dayLabel } from '../events/eventsApi'
import { useExpedition } from './expeditionApi'

/** The HUD button under the festival chip while an expedition is on for the player: opens the Map panel. */
export function ExpeditionButton({ uid }: { uid?: string }) {
  const { t } = useTranslation()
  const data = useExpedition(uid).data
  if (!data) return null
  return (
    <button
      type="button"
      onClick={() => useGame.setState({ expedition: true })}
      aria-label={t('expedition.open')}
      className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-path-dark bg-cream/95 px-3 py-1 text-xs font-bold text-wood-dark"
    >
      <MapIcon size={14} className="text-path-dark" aria-hidden />
      <span>{t('expedition.open')}</span>
      <span className="rounded-full bg-path/40 px-1.5" aria-hidden>{`${data.found.length}/${data.total}`}</span>
    </button>
  )
}

/** The Map panel: fragments found, the current clue (its island and words) and the hint once the server gives it. */
export function ExpeditionPanel({ uid }: { uid?: string }) {
  const { t, i18n } = useTranslation()
  const open = useGame((s) => s.expedition)
  const data = useExpedition(uid).data
  if (!open || !data) return null
  const fragments = t('expedition.fragments', { found: data.found.length, total: data.total })
  return (
    <Modal open onClose={() => useGame.setState({ expedition: false })} title={t('expedition.title')}>
      <div className="flex flex-col gap-3 short:gap-1.5">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="font-display text-lg font-bold text-wood-dark short:text-base">{data.name}</h3>
          <span className="text-sm font-semibold text-wood-dark/80">{t('events.ends', { date: dayLabel(data.ends_at, i18n.language, true) })}</span>
        </div>
        <div>
          <p className="text-sm font-semibold">{fragments}</p>
          <ProgressBar thin value={data.found.length / data.total} label={fragments} className="h-3!" />
        </div>
        {data.clue ? (
          <section className="flex flex-col gap-1 rounded-2xl border-2 border-wood/40 bg-white/60 p-3 short:p-2">
            <h4 className="font-display font-semibold text-wood-dark">{t('expedition.clue', { n: data.clue.idx, island: t(`regions.${data.clue.place}.name`) })}</h4>
            <p>{data.clue.text}</p>
            {data.clue.hint && (
              <p className="text-sm">
                <span className="me-1 rounded-full bg-gold px-2 font-bold text-wood-dark">{t('expedition.hint')}</span>
                <span>{data.clue.hint}</span>
              </p>
            )}
          </section>
        ) : (
          data.complete && !data.vault_opened && <p className="font-display font-semibold text-grass-dark">{t('expedition.complete')}</p>
        )}
      </div>
    </Modal>
  )
}
