import { describe, expect, it } from 'vitest'
import sql from '../../../supabase/migrations/20261130150000_duels.sql?raw'
import { RANKS, rankTitle } from './ranks'

describe('rank titles', () => {
  it('match the server, lowest first', () => {
    const rows = [...sql.matchAll(/when p_rating >= (\d+) then '(\w+)'/g)].map((m) => ({ id: m[2], from: Number(m[1]) })).reverse()
    expect(RANKS).toEqual([{ id: 'common', from: 0 }, ...rows])
  })

  it('follow the rating', () => {
    expect([999, 1000, 1099, 1100, 1350, 1699, 1700, 2400].map(rankTitle)).toEqual(['common', 'common', 'common', 'intermediate', 'expert', 'master', 'legend', 'legend'])
  })
})
