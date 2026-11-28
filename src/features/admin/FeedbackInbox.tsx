import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui'
import { supabase } from '../../services/supabase'

type Item = {
  id: number
  category: string
  rating: number | null
  preset: string | null
  body: string | null
  screen: string | null
  device: string | null
  app_version: string | null
  age_band: string
  created_at: string
}
const key = ['admin', 'feedback']

/** Admins and moderators (English, like the rest of /admin): new player feedback, with the age band but never who sent it. */
export function FeedbackInbox() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const inbox = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('feedback_inbox')
      if (error) throw error
      return data as Item[]
    },
  })

  async function close(id: number) {
    await supabase!.rpc('close_feedback', { p_id: id })
    await queryClient.invalidateQueries({ queryKey: key })
  }

  return (
    <section aria-label="Player feedback" className="flex flex-col gap-2 rounded-2xl border-2 border-wood/40 bg-white p-3 text-sm">
      <h2 className="font-display text-lg font-bold text-wood-dark">Player feedback</h2>
      {inbox.error && <p role="alert">{inbox.error.message}</p>}
      {inbox.data?.length === 0 && <p>No new feedback.</p>}
      <ul className="flex flex-col gap-2">
        {inbox.data?.map((f) => (
          <li key={f.id} className="flex flex-wrap items-start gap-2 rounded-xl border border-wood/30 p-2">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-bold">
                {f.category}
                {f.rating && ` · ${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}`}
              </span>
              {f.preset && <span>“{t(`feedback.presets.${f.preset}`, { lng: 'en' })}”</span>}
              {f.body && <span className="whitespace-pre-wrap break-words">{f.body}</span>}
              <span className="text-ink/60">
                {f.age_band} · {f.screen ?? '—'} · {f.device ?? '—'} · {f.app_version ?? '—'} · {new Date(f.created_at).toLocaleString()}
              </span>
            </div>
            <Button variant="secondary" aria-label={`Mark feedback ${f.id} done`} onClick={() => void close(f.id)}>
              Done
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
