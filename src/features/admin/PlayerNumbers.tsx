import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'

type LevelUps = { improving: number; confident: number; mastered: number }
type Day = { day: string; new: number; active: number; questions: number; correct: number; first_wins: number; first_quests: number; followed: number; returned_weak: number; missions_given: number; missions_done: number; level_ups?: LevelUps }
type GameEvent = { id: string; kind: string; festival_kind: string | null; name_en: string | null; starts_at: string; ends_at: string; status: string; played: number; took_part: number; finished: number }
type Band = 'under_20' | '20_29' | '30_44' | '45_plus'
type FrameRow = { platform: 'web' | 'android'; device: 'phone' | 'tablet' | 'desktop'; quality: 'low' | 'normal' | 'high'; readings: number; bands: Record<Band, number> }
type Back = { players: number; returned: number }
type Coop = { started: number; won: number; lost: number; abandoned: number; right_per_fighter: number | null }
type Stats = { since: string; totals: { players: number; questions: number }; return: { day1: Back; day7: Back }; days: Day[]; variety?: { players: number; average: number | null }; coop?: Coop; class_challenges?: { started: number; claimed: number }; events?: GameEvent[]; frame_rates?: FrameRow[] }

const back = (b: Back) => (b.players ? `${b.returned} of ${b.players}` : 'none yet')
const share = (part: number, all: number) => (all ? `${Math.round((part / all) * 100)}%` : '—')

// Phase 9 (decision #98): labels for the events, learning gains and frame-rate sections.
const FESTIVAL: Record<string, string> = { school_holiday: 'School holidays', cny: 'Chinese New Year', raya: 'Ramadan and Hari Raya', merdeka: 'Merdeka', deepavali: 'Deepavali' }
const PLATFORM = { web: 'Web', android: 'Android app' }
const DEVICE = { phone: 'Phone', tablet: 'Tablet', desktop: 'Computer' }
const QUALITY = { low: 'Low', normal: 'Normal', high: 'High' }
const BANDS: Band[] = ['under_20', '20_29', '30_44', '45_plus']
const ups = (d: Day) => (d.level_ups ? d.level_ups.improving + d.level_ups.confident + d.level_ups.mastered : 0)
/** A Malaysia date; an end is exclusive, so a second before it is the event's last day. */
const myDay = (iso: string, end = false) =>
  new Date(Date.parse(iso) - (end ? 1000 : 0)).toLocaleDateString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'short', year: 'numeric' })

/** One headed part of the numbers, a landmark for screen readers, with its table scrolling sideways if wide. */
function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-3">
      <h3 id={id} className="font-bold text-wood-dark">
        {title}
      </h3>
      {children}
    </section>
  )
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-2 text-start">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-wood/20">
              {r.map((c, j) => (
                <td key={j} className="px-2">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Staff tool (English only, like question review): real players' numbers from admin_stats (decision #85). Totals only. */
export function PlayerNumbers() {
  const stats = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const { data, error } = await supabase!.rpc('admin_stats')
      if (error) throw error
      return data as Stats
    },
  })
  if (stats.isError) return <p role="alert">Couldn't load the player numbers.</p>
  if (!stats.data) return <p>Loading player numbers…</p>
  const s = stats.data

  return (
    <section className="rounded-2xl border-[3px] border-wood/40 bg-cream p-3">
      <h2 className="text-lg font-bold text-wood-dark">Player numbers</h2>
      {s.totals.players === 0 ? (
        <p className="text-sm">No real players yet. Test accounts, and accounts made before {s.since}, are left out.</p>
      ) : (
        <>
          <p className="text-sm">
            {s.totals.players} real players since {s.since} · test accounts left out · {s.totals.questions} questions answered
          </p>
          <p className="text-sm">Came back the next day: {back(s.return.day1)}</p>
          <p className="text-sm">Came back 7 days later: {back(s.return.day7)}</p>
          <p className="text-sm">
            Kinds of activity per player this week:{' '}
            {s.variety?.players ? `${s.variety.average} (${s.variety.players} players)` : 'none yet'}
          </p>
          <p className="text-sm">
            Team boss fights:{' '}
            {s.coop?.started
              ? `${s.coop.started} started · ${s.coop.won} won · ${s.coop.lost} lost · ${s.coop.abandoned} abandoned · ${s.coop.right_per_fighter} right answers per fighter`
              : 'none yet'}
          </p>
          <p className="text-sm">
            Class challenges:{' '}
            {s.class_challenges?.started ? `${s.class_challenges.started} started · ${s.class_challenges.claimed} rewards claimed` : 'none yet'}
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start">
                  {['Day', 'New players', 'Played', 'Questions', 'Per player', 'Right', 'First win', 'First quest', 'Missions done', 'Followed a suggestion', 'Back to a weak topic'].map((h) => (
                    <th key={h} scope="col" className="px-2 text-start">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.days.map((d) => (
                  <tr key={d.day} className="border-t border-wood/20">
                    <td className="px-2">{d.day}</td>
                    <td className="px-2">{d.new}</td>
                    <td className="px-2">{d.active}</td>
                    <td className="px-2">{d.questions}</td>
                    <td className="px-2">{d.active ? Math.round(d.questions / d.active) : '—'}</td>
                    <td className="px-2">{share(d.correct, d.questions)}</td>
                    <td className="px-2">{d.first_wins}</td>
                    <td className="px-2">{d.first_quests}</td>
                    <td className="px-2">{d.missions_given ? `${d.missions_done} of ${d.missions_given}` : '—'}</td>
                    <td className="px-2">{d.followed}</td>
                    <td className="px-2">{d.returned_weak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Part id="numbers-events" title="Events">
            {s.events?.length ? (
              <Table
                head={['Event', 'Dates', 'Status', 'Took part', 'Finished']}
                rows={s.events.map((e) => [
                  e.name_en ?? FESTIVAL[e.festival_kind ?? ''] ?? e.id,
                  `${myDay(e.starts_at)} – ${myDay(e.ends_at, true)}`,
                  e.status,
                  `${e.took_part} of ${e.played} who played (${share(e.took_part, e.played)})`,
                  e.finished,
                ])}
              />
            ) : (
              <p className="text-sm">No events in these days.</p>
            )}
          </Part>
          <Part id="numbers-gains" title="Learning gains">
            {s.days.some((d) => ups(d) > 0) ? (
              <Table
                head={['Day', 'Up to Improving', 'Up to Confident', 'Up to Mastered', 'Per player']}
                rows={s.days.map((d) => [
                  d.day,
                  d.level_ups?.improving ?? 0,
                  d.level_ups?.confident ?? 0,
                  d.level_ups?.mastered ?? 0,
                  d.active ? (ups(d) / d.active).toFixed(1) : '—',
                ])}
              />
            ) : (
              <p className="text-sm">No level-ups yet.</p>
            )}
          </Part>
          <Part id="numbers-frames" title="Frame rates">
            {s.frame_rates?.length ? (
              <Table
                head={['Platform', 'Device', 'Setting', 'Readings', 'Under 20', '20–29', '30–44', '45+']}
                rows={s.frame_rates.map((f) => [
                  PLATFORM[f.platform],
                  DEVICE[f.device],
                  QUALITY[f.quality],
                  f.readings,
                  ...BANDS.map((b) => share(f.bands[b], f.readings)),
                ])}
              />
            ) : (
              <p className="text-sm">No readings yet.</p>
            )}
          </Part>
        </>
      )}
    </section>
  )
}
