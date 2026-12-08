import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui'
import { supabase } from '../../services/supabase'
import { useSession } from '../authentication/useSession'
import { festivalsKey, setFestivalPreview } from '../festival/festivalApi'
import { ownedItemsKey } from '../shop/useShop'
import { CATALOGUE } from '../shop/catalogue'
import { BUILT_PLACES, isPrivatePlace } from '../../game/places'
import { eventsKey } from '../events/eventsApi'
import {
  AGE_BANDS, CAPS, GOAL_KINDS, addDays, checkDraft, draftOf, needsSubject, newDraft, toKl, toPayload,
  type AdminEvent, type AgeBand, type EventDraft, type GoalKind,
} from './eventForm'

// /admin is English (like the rest of the admin pages).
const GOAL_NAMES: Record<GoalKind, string> = {
  answer_correct: 'Right answers', answer_subject: 'Right answers in a subject', answer_topic: 'Right answers in a topic',
  defeat_monsters: 'Battles won', defeat_island: 'Battles won on an island', harvest: 'Harvests', lesson: 'Lessons finished',
  story_quest: 'Story quests finished',
}
const AGE_NAMES: Record<AgeBand, string> = { under13: 'Under 13', teen: '13 to 17', adult: '18 and over' }
const STATUS_NAMES = { draft: 'Draft', upcoming: 'Upcoming', live: 'Live', ended: 'Ended' }
const ISLANDS = BUILT_PLACES.filter((p) => !isPrivatePlace(p))
const REWARD_ITEMS = CATALOGUE.filter((i) => !('craft' in i) && !('festival' in i) && !('reward' in i))

type Catalog = { subject: string; topic: string; questions: number }[]
type Report = {
  players: number
  completed: number
  claimed: number
  objectives: { idx: number; kind: GoalKind; target: number; reached: number }[]
  history: { action: string; at: string; by: string | null; data: unknown }[]
}
/** An expedition's report: each age group's real players who started, finished (opened the vault) and came back. */
type ExpeditionReport = { bands: { band: AgeBand; started: number; finished: number; returned: number }[] }

async function call<T>(name: string, args?: object): Promise<T> {
  const { data, error } = await supabase!.rpc(name, args)
  if (error) throw error
  return data as T
}

const label = (e: AdminEvent) => (e.kind === 'festival' ? `Festival: ${e.id}` : e.kind === 'expedition' ? `Expedition: ${e.name_en ?? e.id}` : (e.name_en ?? e.id))
const when = (iso: string) => toKl(iso).replace('T', ' ')
const input = 'rounded-lg border-2 border-wood/40 bg-white px-2 py-1 disabled:bg-ink/5 disabled:text-ink/60'

/**
 * Admins only: the events list (festivals and challenges) with Edit, Schedule, Preview, End now, Delete and Report,
 * and the form to make or change one. The server checks every rule again (decision #93).
 */
export function EventsAdmin() {
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const events = useQuery({ queryKey: ['admin', 'events'], queryFn: () => call<AdminEvent[]>('admin_events') })
  const catalog = useQuery({ queryKey: ['admin', 'quest-catalog'], queryFn: () => call<Catalog>('quest_catalog') })
  const [showTest, setShowTest] = useState(false)
  const [editing, setEditing] = useState<EventDraft | null>(null)
  const [reportId, setReportId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function refresh() {
    await Promise.all(
      [['admin', 'events'], ['admin', 'event-report'], eventsKey(uid), festivalsKey(uid), ['missions', uid], ownedItemsKey(uid)].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
  }
  async function act(run: () => Promise<unknown>, done: string, ask?: string) {
    if (ask && !window.confirm(ask)) return
    setMessage(null)
    try {
      await run()
      await refresh()
      setMessage(done)
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  // A previewed event always shows, so its Stop preview can be reached.
  const list = (events.data ?? []).filter((e) => showTest || !e.test_only || e.preview)
  return (
    <section aria-label="Events" className="flex flex-col gap-3 rounded-2xl border-2 border-gold bg-cream p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold">Events</h2>
        <Button onClick={() => { setEditing(newDraft()); setMessage(null) }}>New event</Button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={showTest} onChange={(e) => setShowTest(e.target.checked)} />
          Show test events
        </label>
      </div>
      <p className="text-ink/70">
        Times are Malaysia time. A draft is seen by no one until you schedule it; Preview shows any event on your own account only, as if it were on.
        Caps: 3 goals, {CAPS.xp} XP, {CAPS.gold} gold and one item. Players can claim until 7 days after the end. See docs/EVENT_SYSTEM.md.
      </p>
      {message && <p role="status" className="font-semibold">{message}</p>}
      {events.isError && <p role="alert">{(events.error as Error).message}</p>}

      {editing && (
        <EventForm
          key={editing.id ?? 'new'}
          initial={editing}
          catalog={catalog.data ?? []}
          onCancel={() => setEditing(null)}
          onSave={async (d) => {
            await call('admin_save_event', { p: toPayload(d) })
            await refresh()
            setEditing(null)
            setMessage(d.id ? 'Saved.' : 'Saved as a draft.')
          }}
        />
      )}

      <ul aria-label="Events list" className="flex flex-col gap-2">
        {list.map((e) => (
          <li key={e.id} aria-label={label(e)} className="flex flex-col gap-1 rounded-xl border-2 border-wood/30 bg-white/70 p-2">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-bold">{label(e)}</span>
              <span className="rounded-full bg-wood/15 px-2 font-semibold">{STATUS_NAMES[e.status]}</span>
              {e.preview && <span className="rounded-full bg-gold px-2 font-semibold">Previewing</span>}
              {e.test_only && <span className="rounded-full bg-ink/10 px-2">Test</span>}
              <span className="text-ink/70">{when(e.starts_at)} to {when(e.ends_at)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {e.status !== 'ended' && <Button variant="secondary" onClick={() => { setEditing(draftOf(e)); setMessage(null) }}>Edit</Button>}
              {e.status === 'draft' && (
                <Button onClick={() => act(() => call('admin_schedule_event', { p_id: e.id }), 'Scheduled.', `Schedule "${label(e)}"? Players will see it from its start.`)}>
                  Schedule
                </Button>
              )}
              {(e.status !== 'ended' || e.preview) && (
                <Button variant="secondary" onClick={() => act(() => call('admin_preview_event', { p_id: e.preview ? null : e.id }), e.preview ? 'Preview off.' : `Previewing ${label(e)}.`)}>
                  {e.preview ? 'Stop preview' : 'Preview'}
                </Button>
              )}
              {e.kind === 'festival' && e.preview && (
                <Button variant="secondary" onClick={() => act(() => setFestivalPreview(e.id, true), 'Your festival progress was reset (50 tokens).')}>
                  Reset my festival progress
                </Button>
              )}
              {e.kind !== 'festival' && (e.status === 'live' || e.status === 'upcoming') && (
                <Button variant="secondary" onClick={() => act(() => call('admin_end_event', { p_id: e.id }), 'Ended.', `End "${label(e)}" now?`)}>
                  End now
                </Button>
              )}
              {e.status === 'draft' && (
                <Button variant="secondary" onClick={() => act(() => call('admin_delete_event', { p_id: e.id }), 'Deleted.', `Delete the draft "${label(e)}"?`)}>
                  Delete
                </Button>
              )}
              {e.kind !== 'festival' && (
                <Button variant="secondary" aria-expanded={reportId === e.id} onClick={() => setReportId(reportId === e.id ? null : e.id)}>
                  Report
                </Button>
              )}
            </div>
            {reportId === e.id && (e.kind === 'expedition' ? <ExpeditionReportTable id={e.id} /> : <EventReport id={e.id} />)}
          </li>
        ))}
      </ul>
    </section>
  )
}

function EventReport({ id }: { id: string }) {
  const report = useQuery({ queryKey: ['admin', 'event-report', id], queryFn: () => call<Report>('admin_event_report', { p_id: id }) })
  if (report.isError) return <p role="alert">{(report.error as Error).message}</p>
  if (!report.data) return <p>Loading…</p>
  const r = report.data
  return (
    <section aria-label="Report" className="rounded-lg bg-cream p-2">
      <p>
        Players taking part: <b>{r.players}</b> · Finished: <b>{r.completed}</b> · Rewards claimed: <b>{r.claimed}</b>
      </p>
      <ul className="list-disc ps-5">
        {r.objectives.map((o) => (
          <li key={o.idx}>{GOAL_NAMES[o.kind]} ({o.target}): {o.reached} reached</li>
        ))}
      </ul>
      <h3 className="mt-1 font-semibold">History</h3>
      <ul className="list-disc ps-5">
        {r.history.map((h, i) => (
          <li key={i}>{when(h.at)} · {h.action.replace('event.', '')}</li>
        ))}
      </ul>
    </section>
  )
}

function ExpeditionReportTable({ id }: { id: string }) {
  const report = useQuery({ queryKey: ['admin', 'event-report', id], queryFn: () => call<ExpeditionReport>('admin_event_report', { p_id: id }) })
  if (report.isError) return <p role="alert">{(report.error as Error).message}</p>
  if (!report.data) return <p>Loading…</p>
  return (
    <section aria-label="Report" className="rounded-lg bg-cream p-2">
      <table aria-label="Expedition report" className="text-start">
        <thead>
          <tr>
            {['Age group', 'Started', 'Finished', 'Came back'].map((h) => <th key={h} className="pe-4 text-start">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {report.data.bands.map((b) => (
            <tr key={b.band}>
              <td className="pe-4">{AGE_NAMES[b.band]}</td>
              <td className="pe-4">{b.started}</td>
              <td className="pe-4">{b.finished}</td>
              <td className="pe-4">{b.returned}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-ink/70">Real players only. Finished: opened the vault. Came back: dug on two or more days.</p>
    </section>
  )
}

function EventForm({ initial, catalog, onSave, onCancel }: { initial: EventDraft; catalog: Catalog; onSave: (d: EventDraft) => Promise<void>; onCancel: () => void }) {
  const [d, setD] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<EventDraft>) => setD((x) => ({ ...x, ...patch }))
  const setGoal = (i: number, patch: Partial<EventDraft['objectives'][number]>) =>
    setD((x) => ({ ...x, objectives: x.objectives.map((g, j) => (j === i ? { ...g, ...patch } : g)) }))
  const problems = checkDraft(d)
  // Once live, only the end and the wording can change (the server refuses the rest).
  const locked = d.status === 'live'
  const subjects = [...new Set(catalog.map((c) => c.subject))]
  const num = (v: string) => (v === '' ? 0 : Number(v))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (problems.length) return
    setBusy(true)
    setError(null)
    try {
      await onSave(d)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const field = (text: string, el: React.ReactNode) => (
    <label className="flex flex-col gap-0.5 font-semibold">
      {text}
      {el}
    </label>
  )
  return (
    <form aria-label="Event form" onSubmit={submit} className="flex flex-col gap-3 rounded-xl border-2 border-wood bg-white/80 p-3">
      <h3 className="font-bold">{d.id ? `Edit ${d.kind === 'festival' ? `festival ${d.id}` : d.name_en}` : 'New event'}</h3>
      {locked && d.kind === 'challenge' && <p className="text-ink/70">This event is live: only its end and its wording can change.</p>}
      {locked && d.kind === 'expedition' && <p className="text-ink/70">This expedition is live: only its end can change.</p>}
      {d.kind === 'expedition' && <p className="text-ink/70">Its name, clues and rewards come from its content file; set its dates and who can take part.</p>}

      {d.kind === 'festival' ? (
        <div className="flex flex-wrap gap-3">
          {field('First day', <input type="date" className={input} value={d.starts.slice(0, 10)} onChange={(e) => set({ starts: `${e.target.value}T00:00` })} />)}
          {field('Last day', <input type="date" className={input} value={addDays(d.ends.slice(0, 10), -1)} onChange={(e) => set({ ends: `${addDays(e.target.value, 1)}T00:00` })} />)}
          <p className="basis-full text-ink/70">A festival runs from 00:00 on its first day to the end of its last day (Malaysia time). Its missions move with its first day.</p>
        </div>
      ) : (
        <>
          {d.kind === 'challenge' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {field('Name (English)', <input className={input} maxLength={80} value={d.name_en} onChange={(e) => set({ name_en: e.target.value })} />)}
            {field('Name (Malay)', <input className={input} maxLength={80} value={d.name_ms} onChange={(e) => set({ name_ms: e.target.value })} />)}
            {field('Description (English)', <textarea className={input} maxLength={240} rows={2} value={d.description_en} onChange={(e) => set({ description_en: e.target.value })} />)}
            {field('Description (Malay)', <textarea className={input} maxLength={240} rows={2} value={d.description_ms} onChange={(e) => set({ description_ms: e.target.value })} />)}
          </div>
          )}
          <div className="flex flex-wrap gap-3">
            {field('Starts (Malaysia time)', <input type="datetime-local" className={input} disabled={locked} value={d.starts} onChange={(e) => set({ starts: e.target.value })} />)}
            {field('Ends (Malaysia time)', <input type="datetime-local" className={input} value={d.ends} onChange={(e) => set({ ends: e.target.value })} />)}
            {field('Lowest level', <input type="number" min={1} className={`${input} w-24`} disabled={locked} value={d.min_level} onChange={(e) => set({ min_level: num(e.target.value) })} />)}
            {field('Highest level (blank for none)', <input type="number" min={1} className={`${input} w-24`} disabled={locked} value={d.max_level ?? ''} onChange={(e) => set({ max_level: e.target.value === '' ? null : Number(e.target.value) })} />)}
          </div>
          <fieldset className="flex flex-wrap gap-3" disabled={locked}>
            <legend className="font-semibold">Age groups</legend>
            {AGE_BANDS.map((b) => (
              <label key={b} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={d.age_bands.includes(b)}
                  onChange={(e) => set({ age_bands: e.target.checked ? AGE_BANDS.filter((x) => x === b || d.age_bands.includes(x)) : d.age_bands.filter((x) => x !== b) })}
                />
                {AGE_NAMES[b]}
              </label>
            ))}
          </fieldset>

          {d.kind === 'challenge' && (
          <>
          {d.objectives.map((g, i) => (
            <fieldset key={i} disabled={locked} className="flex flex-wrap items-end gap-2 rounded-lg border-2 border-wood/30 p-2">
              <legend className="font-semibold">Goal {i + 1}</legend>
              {field('Activity', (
                <select className={input} value={g.kind} onChange={(e) => setGoal(i, { kind: e.target.value as GoalKind })}>
                  {GOAL_KINDS.map((k) => <option key={k} value={k}>{GOAL_NAMES[k]}</option>)}
                </select>
              ))}
              {needsSubject(g.kind) && field('Subject', (
                <select className={input} value={g.subject_id} onChange={(e) => setGoal(i, { subject_id: e.target.value, topic: '' })}>
                  <option value="">Choose…</option>
                  {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              ))}
              {g.kind === 'answer_topic' && field('Topic', (
                <select className={input} value={g.topic} onChange={(e) => setGoal(i, { topic: e.target.value })}>
                  <option value="">Choose…</option>
                  {catalog.filter((c) => c.subject === g.subject_id).map((c) => <option key={c.topic} value={c.topic}>{c.topic} ({c.questions} questions)</option>)}
                </select>
              ))}
              {g.kind === 'defeat_island' && field('Island', (
                <select className={input} value={g.island_id} onChange={(e) => setGoal(i, { island_id: e.target.value })}>
                  <option value="">Choose…</option>
                  {ISLANDS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              ))}
              {field('Target', <input type="number" min={1} max={CAPS.target} className={`${input} w-24`} value={g.target} onChange={(e) => setGoal(i, { target: num(e.target.value) })} />)}
              <Button type="button" variant="secondary" disabled={d.objectives.length === 1} onClick={() => set({ objectives: d.objectives.filter((_, j) => j !== i) })}>
                Remove goal
              </Button>
            </fieldset>
          ))}
          <div>
            <Button type="button" variant="secondary" disabled={locked || d.objectives.length >= CAPS.goals}
              onClick={() => set({ objectives: [...d.objectives, { kind: 'answer_correct', subject_id: '', topic: '', island_id: '', target: 10 }] })}>
              Add goal
            </Button>
          </div>

          <div className="flex flex-wrap gap-3">
            {field('XP', <input type="number" min={0} max={CAPS.xp} className={`${input} w-24`} disabled={locked} value={d.reward_xp} onChange={(e) => set({ reward_xp: num(e.target.value) })} />)}
            {field('Gold', <input type="number" min={0} max={CAPS.gold} className={`${input} w-24`} disabled={locked} value={d.reward_gold} onChange={(e) => set({ reward_gold: num(e.target.value) })} />)}
            {field('Item', (
              <select className={input} disabled={locked} value={d.reward_item} onChange={(e) => set({ reward_item: e.target.value })}>
                <option value="">None</option>
                {REWARD_ITEMS.map((it) => <option key={it.id} value={it.id}>{it.id.replace(/_/g, ' ')} ({it.rarity})</option>)}
              </select>
            ))}
          </div>
          </>
          )}
        </>
      )}

      {problems.length > 0 && (
        <ul role="alert" className="list-disc ps-5 font-semibold text-danger">
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || problems.length > 0}>{d.id ? 'Save' : 'Save draft'}</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}
