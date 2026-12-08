import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { supabase } from '../../services/supabase'
import type { PlaceId } from '../../game/places'

// The Lost Treasure Expedition (decision #94). The server keeps the spots: the app only ever gets the island and the
// words of the current clue, in the player's age group and language.
export type ExpeditionClue = { idx: number; place: PlaceId; text: string; hint: string | null }
export type Expedition = {
  id: string
  name: string
  ends_at: string
  preview: boolean
  found: number[]
  total: number
  clue: ExpeditionClue | null
  complete: boolean
  vault_opened: boolean
  can_open_vault: boolean
}

export const expeditionKey = (uid?: string) => ['expedition', uid]

export async function myExpedition(lang: string): Promise<Expedition | null> {
  const { data, error } = await supabase!.rpc('my_expedition', { p_lang: lang })
  if (error) throw error
  return data as Expedition | null
}

/** One dig on the player's tile; the server says only whether a fragment was there. */
export async function digHere(event: string, place: PlaceId, x: number, y: number) {
  const { data, error } = await supabase!.rpc('dig', { p_event: event, p_place: place, p_x: x, p_y: y })
  if (error) throw error
  return data as { found: boolean; found_count: number; complete: boolean }
}

/** Opens the vault once all five fragments are found: the explorer's hat (null if already owned) and the achievement. */
export async function openVault(event: string) {
  const { data, error } = await supabase!.rpc('open_vault', { p_event: event })
  if (error) throw error
  return data as { item: string | null; achievement: string }
}

export function useExpedition(uid?: string) {
  const { i18n } = useTranslation()
  return useQuery({ queryKey: [...expeditionKey(uid), i18n.language], enabled: Boolean(uid), queryFn: () => myExpedition(i18n.language) })
}
