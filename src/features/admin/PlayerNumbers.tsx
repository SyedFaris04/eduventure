import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'

type Day = { day: string; new: number; active: number; questions: number; correct: number; first_wins: number; first_quests: number; followed: number; returned_weak: number; missions_given: number; missions_done: number }
type Back = { players: number; returned: number }
type Coop = { started: number; won: number; lost: number; abandoned: number; right_per_fighter: number | null }
type Stats = { since: string; totals: { players: number; questions: number }; return: { day1: Back; day7: Back }; days: Day[]; variety?: { players: number; average: number | null }; coop?: Coop; class_challenges?: { started: number; claimed: number } }

const back = (b: Back) => (b.players ? `${b.returned} of ${b.players}` : 'none yet')
const share = (part: number, all: number) => (all ? `${Math.round((part / all) * 100)}%` : '—')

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
        </>
      )}
    </section>
  )
}
