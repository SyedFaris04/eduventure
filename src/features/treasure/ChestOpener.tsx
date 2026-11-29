import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Gift } from 'lucide-react'
import { supabase } from '../../services/supabase'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { playSfx } from '../../audio/engine'
import { useSession } from '../authentication/useSession'
import { chestsKey, type ChestReward } from './treasureApi'

/** Opens the chest the player asked for (decision #71): the server pays once and remembers it, the toast says what. */
export function ChestOpener() {
  const { t } = useTranslation()
  const req = useGame((s) => s.chestReq)
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (!req) return
    const place = usePlace.getState().place
    let cancelled = false
    void (async () => {
      const { data, error } = await supabase!.rpc('open_chest', { p_place: place, p_x: req.x, p_y: req.y })
      if (cancelled) return
      if (error) {
        setToast({ ok: false, text: t(/already opened/i.test(error.message) ? 'treasure.already' : 'treasure.generic') })
      } else {
        const r = data as ChestReward
        playSfx('sparkle')
        queryClient.setQueryData(['progression', uid], { xp: Number(r.totals.xp), level: r.totals.level, gold: Number(r.totals.gold) })
        setToast({ ok: true, text: t('treasure.found', { gold: r.gold, xp: r.xp }) })
      }
      for (const key of [chestsKey(uid, place), ['achievements', uid]]) void queryClient.invalidateQueries({ queryKey: key })
    })()
    return () => {
      cancelled = true
    }
  }, [req, queryClient, uid, t])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(id)
  }, [toast])

  if (!toast) return null
  return (
    <p role="status" className={`pointer-events-none absolute start-1/2 top-24 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border-[3px] px-3 py-1.5 font-display font-bold shadow-[0_3px_0_var(--color-wood-dark)] rtl:translate-x-1/2 short:top-16 ${toast.ok ? 'border-wood-dark bg-gold' : 'border-wood/50 bg-cream'}`}>
      <Gift size={18} aria-hidden /> {toast.text}
    </p>
  )
}
