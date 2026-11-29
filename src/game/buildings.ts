/**
 * Production buildings on My island (decision #76). Copy of the server's catalogue, for the level-up list and the 3D
 * plots; everything that costs or pays is decided by the server (supabase/migrations/*_island_production.sql).
 */
export type BuildingId = 'lumber_camp' | 'stone_quarry' | 'herb_garden' | 'gold_mine'
export type Resource = 'gold' | 'wood' | 'stone' | 'herbs'

export const BUILDINGS: { id: BuildingId; resource: Resource; unlockLevel: number }[] = [
  { id: 'lumber_camp', resource: 'wood', unlockLevel: 2 },
  { id: 'stone_quarry', resource: 'stone', unlockLevel: 3 },
  { id: 'herb_garden', resource: 'herbs', unlockLevel: 4 },
  { id: 'gold_mine', resource: 'gold', unlockLevel: 5 },
]
export const BUILDING_IDS = BUILDINGS.map((b) => b.id)
export const isBuilding = (kind: string): kind is BuildingId => (BUILDING_IDS as string[]).includes(kind)
export const MAX_BUILDING_LEVEL = 5

export type NextStep = { level: number; gold: number; wood: number; stone: number; per_hour: number; capacity: number }
/** One row of my_buildings(): level 0 is not built yet; `next` is null at the top level. */
export type MyBuilding = { id: BuildingId; resource: Resource; unlock_level: number; level: number; per_hour: number; capacity: number; stored: number; next: NextStep | null }

/** What is waiting `elapsed` seconds after the server counted `stored` (the panel counts up between visits). */
export const storedNow = (b: MyBuilding, elapsed: number) =>
  b.level === 0 ? 0 : Math.min(b.capacity, b.stored + Math.floor((Math.max(0, elapsed) * b.per_hour) / 3600))

/** A bubble shows over a building from a quarter full, so it's worth walking over. */
export const readyToCollect = (b: MyBuilding) => b.level > 0 && b.stored >= Math.max(1, b.capacity / 4)
