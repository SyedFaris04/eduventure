/** Rank titles from the arena rating (decision #78); the server works them out, this copy shows them. */
export type RankId = 'common' | 'intermediate' | 'advanced' | 'expert' | 'master' | 'legend'

export const RANKS: { id: RankId; from: number }[] = [
  { id: 'common', from: 0 },
  { id: 'intermediate', from: 1100 },
  { id: 'advanced', from: 1200 },
  { id: 'expert', from: 1350 },
  { id: 'master', from: 1500 },
  { id: 'legend', from: 1700 },
]

export const rankTitle = (rating: number): RankId => [...RANKS].reverse().find((r) => rating >= r.from)!.id
