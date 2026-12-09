import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Shovel } from 'lucide-react'
import { buttonClasses } from '../../components/ui'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { eventsKey } from '../events/eventsApi'
import { digHere, expeditionKey, useExpedition, type Expedition } from './expeditionApi'

/** Dig, on the current clue's island only. The server checks the tile; a wrong dig never says how near it was. */
export function DigButton({ uid }: { uid?: string }) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const place = usePlace((s) => s.place)
  const paused = useGame((s) => Boolean(s.dialogue || s.battle || s.boss || s.coop || s.lore || s.jetty || s.workbench || s.board || s.building || s.expedition))
  const data = useExpedition(uid).data
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; ok: boolean; seq: number } | null>(null)

  useEffect(() => {
    if (!note) return
    const id = setTimeout(() => setNote(null), 3500)
    return () => clearTimeout(id)
  }, [note])

  const canDig = Boolean(data?.clue && data.clue.place === place && !paused)
  if (!canDig && !note) return null

  async function dig() {
    if (!data) return
    setBusy(true)
    // The hero stands at a tile's centre (x + 0.5), so its tile is the floor.
    const p = useGame.getState().player
    const say = (text: string, ok: boolean) => setNote((n) => ({ text, ok, seq: (n?.seq ?? 0) + 1 }))
    try {
      const r = await digHere(data.id, place, Math.floor(p.x), Math.floor(p.y))
      say(r.complete ? t('expedition.complete') : r.found ? t('expedition.found', { n: r.found_count }) : t('expedition.nothing'), r.found)
      await Promise.all([queryClient.invalidateQueries({ queryKey: expeditionKey(uid) }), queryClient.invalidateQueries({ queryKey: eventsKey(uid) })])
      // The third miss unlocks the clue's hint on the server: tell the player it is waiting on the Map.
      const hint = queryClient.getQueryData<Expedition>([...expeditionKey(uid), i18n.language])?.clue?.hint
      if (!r.found && hint && !data.clue?.hint) say(t('expedition.hintReady'), false)
    } catch (e) {
      say(/Too fast/.test((e as { message?: string }).message ?? '') ? t('expedition.tooFast') : t('expedition.failed'), false)
    } finally {
      setBusy(false)
    }
  }

  // On the shortest phones the minimap reaches down the right-hand column, so Dig moves to its left.
  return (
    <div className="pointer-events-none absolute end-5 bottom-28 z-10 flex flex-col items-end gap-2 short:end-3 short:bottom-[4.5rem] tiny:end-[8.75rem]">
      {note && (
        <p key={note.seq} role="status" className={`max-w-[16rem] rounded-2xl border-2 bg-cream/95 px-3 py-1 text-sm font-bold ${note.ok ? 'border-grass-dark text-grass-dark' : 'border-wood text-wood-dark'}`}>
          {note.text}
        </p>
      )}
      {canDig && (
        <button type="button" onClick={dig} disabled={busy} className={buttonClasses('primary', 'md', 'pointer-events-auto gap-2 short:py-1.5!')}>
          <Shovel size={20} aria-hidden />
          {t('expedition.dig')}
        </button>
      )}
    </div>
  )
}
