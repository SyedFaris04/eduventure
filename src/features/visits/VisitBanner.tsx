import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Heart, LogOut } from 'lucide-react'
import { usePlace } from '../../game/placeStore'
import { complimentIsland, COMPLIMENTS } from './visitsApi'

/** While visiting someone's island: whose it is, a ready-made compliment, and Leave (back to your own island). */
export function VisitBanner() {
  const { t } = useTranslation()
  const visiting = usePlace((s) => s.visiting)
  const [picking, setPicking] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  if (!visiting) return null

  async function send(phrase: string) {
    setPicking(false)
    try {
      await complimentIsland(visiting!.code, phrase)
      setNote({ ok: true, text: 'visits.sent' })
    } catch (e) {
      setNote({ ok: false, text: (e as Error).message })
    }
  }

  return (
    <div className="pointer-events-auto absolute start-1/2 top-3 z-10 flex max-w-[min(30rem,60vw)] -translate-x-1/2 flex-col items-center gap-1.5 rtl:translate-x-1/2 short:top-2">
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border-[3px] border-wood bg-cream/95 px-3 py-1.5 shadow-[0_3px_0_var(--color-wood-dark)] short:py-1">
        <p className="font-display font-bold text-wood-dark short:text-sm">{visiting.name ? t('visits.visiting', { name: visiting.name }) : t('visits.visitingAnon')}</p>
        <button type="button" onClick={() => setPicking((p) => !p)} className="flex items-center gap-1 rounded-xl border-2 border-wood-dark bg-gold px-2 py-0.5 text-sm font-bold">
          <Heart size={14} aria-hidden /> {t('visits.compliment')}
        </button>
        <button type="button" onClick={() => usePlace.setState({ visiting: null })} className="flex items-center gap-1 rounded-xl border-2 border-wood/50 bg-white px-2 py-0.5 text-sm font-bold">
          <LogOut size={14} className="rtl:rotate-180" aria-hidden /> {t('visits.leave')}
        </button>
      </div>
      {picking && (
        <div className="flex flex-wrap justify-center gap-1 rounded-2xl border-2 border-wood bg-cream/95 p-1.5">
          {COMPLIMENTS.map((c) => (
            <button key={c} type="button" onClick={() => void send(c)} className="rounded-xl border-2 border-wood/40 bg-white px-2 py-0.5 text-xs font-semibold">
              {t(`visits.phrase.${c}`)}
            </button>
          ))}
        </div>
      )}
      {note && (
        <p role={note.ok ? 'status' : 'alert'} className={`rounded-xl bg-cream/95 px-2 py-0.5 text-sm font-semibold ${note.ok ? 'text-grass-dark' : 'text-danger'}`}>
          {t(note.text)}
        </p>
      )}
    </div>
  )
}
