import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'

export const chestsKey = (uid: string | undefined, place: string) => ['my-chests', uid, place]

/** The chests this player has opened on this island ("x,y"), from their own rows (RLS). */
export const useMyChests = (uid: string | undefined, place: string) =>
  useQuery({
    queryKey: chestsKey(uid, place),
    enabled: Boolean(uid),
    queryFn: async () => {
      const { data, error } = await supabase!.from('player_chests').select('x, y').eq('place', place)
      if (error) throw error
      return new Set((data as { x: number; y: number }[]).map((c) => `${c.x},${c.y}`))
    },
  })

export type ChestReward = { gold: number; xp: number; leveled_up: boolean; totals: { xp: number; level: number; gold: number } }
