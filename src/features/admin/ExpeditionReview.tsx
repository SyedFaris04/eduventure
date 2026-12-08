import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui'
import { supabase } from '../../services/supabase'

type Version = { en: string; ms: string; hint_en: string; hint_ms: string }
type Clue = {
  idx: number
  place: string
  x: number
  y: number
  landmark_kind: 'prop' | 'npc'
  landmark: string
  subject_id: string
  objective: string
  source: string
  licence: string
  solution: string
  versions: Record<'under13' | 'teen' | 'adult', Version>
  status: 'review' | 'published'
}

// shortcut: one expedition so far; list them from the events table when a second one is written.
const EXPEDITION = 'lost_treasure'
const BANDS = [['under13', 'Under 13'], ['teen', '13 to 17'], ['adult', '18 and over']] as const
const STATUS = { review: ['In review', 'bg-path/40'], published: ['Published', 'bg-grass/40'] } as const
const title = (id: string) => id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

async function call<T>(name: string, args: object): Promise<T> {
  const { data, error } = await supabase!.rpc(name, args)
  if (error) throw error
  return data as T
}

/**
 * Staff tool (English only, like lesson review): each expedition clue with every age group's wording, its spot,
 * landmark and written solution, source, licence and objective. Admins publish each clue; a clue changed in its
 * content file comes back here in review.
 */
export function ExpeditionReview({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient()
  const key = ['admin', 'expedition-clues', EXPEDITION]
  const clues = useQuery({ queryKey: key, queryFn: () => call<Clue[]>('admin_expedition_clues', { p_expedition: EXPEDITION }) })
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function publish(idx: number) {
    setBusy(true)
    setMessage(null)
    try {
      await call('admin_publish_clue', { p_expedition: EXPEDITION, p_idx: idx })
      setMessage(`Clue ${idx} published.`)
    } catch (e) {
      setMessage((e as Error).message)
    }
    await queryClient.invalidateQueries({ queryKey: key })
    setBusy(false)
  }

  return (
    <section aria-label="Expedition clues" className="flex flex-col gap-3 rounded-2xl border-[3px] border-wood/40 bg-cream p-3 text-sm">
      <h2 className="text-lg font-bold text-wood-dark">Expedition clues: {title(EXPEDITION)}</h2>
      {clues.isError ? (
        <p role="alert">Couldn't load the clues.</p>
      ) : !clues.data ? (
        <p>Loading…</p>
      ) : (
        <>
          <p className="font-semibold">
            {clues.data.filter((c) => c.status === 'published').length} of {clues.data.length} clues published. An expedition is scheduled only once every clue is.
          </p>
          {message && <p role="status" className="rounded-xl border-2 border-wood/40 bg-white p-2 font-semibold">{message}</p>}
          <ul className="flex flex-col gap-2">
            {clues.data.map((c) => (
              <li key={c.idx} className="flex flex-col gap-1 rounded-xl border-2 border-wood/30 bg-white p-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex-1 font-bold">
                    Clue {c.idx} · {title(c.place)} · {c.landmark_kind === 'npc' ? 'beside' : 'at'} the {c.landmark.replace(/_/g, ' ')} · Spot {c.x}, {c.y}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS[c.status][1]}`}>{STATUS[c.status][0]}</span>
                  {isAdmin && c.status === 'review' && (
                    <Button disabled={busy} onClick={() => void publish(c.idx)}>
                      Publish
                    </Button>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  {BANDS.map(([band, name]) => (
                    <p key={band} className="rounded-lg border border-wood/20 p-1.5">
                      <b>{name}:</b> {c.versions[band].en} <span className="text-ink/70">/ {c.versions[band].ms}</span>
                      <br />
                      <span className="text-ink/80">Hint: {c.versions[band].hint_en} / {c.versions[band].hint_ms}</span>
                    </p>
                  ))}
                </div>
                <p className="text-grass-dark">Solution: {c.solution}</p>
                <p className="text-ink/70">
                  Subject: {c.subject_id} · Objective: {c.objective} · Source: {c.source} · Licence: {c.licence}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
