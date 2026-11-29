import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { Visit } from '../../game/placeStore'

export const COMPLIMENTS = ['c01', 'c02', 'c03', 'c04', 'c05', 'c06', 'c07', 'c08'] as const

/** Server refusals as i18n keys (the server's words in supabase/migrations/20261129190000_island_visits.sql). */
export function visitErrorKey(message: string | undefined) {
  const m = message ?? ''
  return /no island with that code/i.test(m) ? 'visits.error.notFound'
    : /closed to visitors/i.test(m) ? 'visits.error.closed'
    : /link their account/i.test(m) ? 'visits.error.parent'
    : /parent has turned/i.test(m) ? 'visits.error.parentOff'
    : /not available/i.test(m) ? 'visits.error.banned'
    : /others can see me/i.test(m) ? 'visits.error.off'
    : /already complimented/i.test(m) ? 'visits.error.already'
    : 'visits.error.generic'
}

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new Error(visitErrorKey(error.message))
  return data as T
}

export type IslandCode = { code: string; open: boolean }
export const codeKey = ['island-code']
export const useIslandCode = () => useQuery({ queryKey: codeKey, queryFn: () => call<IslandCode>('island_code') })
export const useCompliments = () => useQuery({ queryKey: ['island-compliments'], queryFn: () => call<{ phrase: string; count: number }[]>('my_island_compliments') })
export const setIslandVisits = (open: boolean) => call<IslandCode>('set_island_visits', { p_open: open })
export const visitIsland = async (code: string): Promise<Visit> => ({ code, ...(await call<Omit<Visit, 'code'>>('visit_island', { p_code: code })) })
export const complimentIsland = (code: string, phrase: string) => call<null>('compliment_island', { p_code: code, p_phrase: phrase })
