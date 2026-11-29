import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { BuildingId, MyBuilding, Resource } from '../../game/buildings'

export const buildingsKey = (uid: string | undefined) => ['buildings', uid]

/** A refusal from the server, carrying the text key to show. */
export class ProductionError extends Error {}

const ERRORS: [RegExp, string][] = [
  [/Not enough gold/, 'gold'],
  [/Not enough wood/, 'wood'],
  [/Not enough stone/, 'stone'],
  [/Nothing to collect/, 'nothing'],
  [/Opens at level/, 'level'],
  [/Already built/, 'built'],
]
export const productionErrorKey = (message: string) => `production.errors.${ERRORS.find(([re]) => re.test(message))?.[1] ?? 'generic'}`

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new ProductionError(productionErrorKey(error.message))
  return data as T
}

/** This player's buildings, and when the server counted them (the panel counts up from there). */
export const useBuildings = (uid: string | undefined) =>
  useQuery({ queryKey: buildingsKey(uid), enabled: Boolean(uid), queryFn: async () => ({ list: await call<MyBuilding[]>('my_buildings'), at: Date.now() }) })

export const buyBuilding = (id: BuildingId) => call<{ level: number; gold: number }>('buy_building', { p_building: id })
export const upgradeBuilding = (id: BuildingId) => call<{ level: number; collected: number; gold: number }>('upgrade_building', { p_building: id })
export const collectBuilding = (id: BuildingId) => call<{ amount: number; resource: Resource; gold: number }>('collect_building', { p_building: id })
