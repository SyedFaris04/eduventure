import { Axe, Coins, Pickaxe, Sprout, type LucideIcon } from 'lucide-react'
import type { BuildingId } from '../../game/buildings'

export const BUILDING_ICON: Record<BuildingId, LucideIcon> = { lumber_camp: Axe, stone_quarry: Pickaxe, herb_garden: Sprout, gold_mine: Coins }
