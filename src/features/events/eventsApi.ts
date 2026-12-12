import { supabase } from '../../services/supabase'

export type EventGoal = {
  idx: number
  kind: string
  subject?: string | null
  topic?: string | null
  island?: string | null
  target: number
  /** A class goal (shared): the class's total; otherwise the player's own count. */
  progress: number
  shared?: boolean
  /** A class challenge: the player's own right answers towards it. */
  mine?: number
  /** A class goal: how many players have helped (a count, never names). */
  helpers?: number
}
export type GameEvent = {
  id: string
  kind: 'festival' | 'challenge' | 'expedition' | 'class'
  /** A class challenge's class (decision #97). */
  class_name?: string
  /** A class reward can't be claimed until then: one class reward a week. */
  claim_after?: string
  /** Finished, but this week's class reward is had and the claim window closes before the cap lifts. */
  capped_out?: boolean
  /** A finished class challenge the player can't claim because the class was archived or they left it. */
  left_class?: boolean
  festival_kind?: string
  name?: string
  description?: string
  starts_at: string
  ends_at: string
  status: 'draft' | 'upcoming' | 'live' | 'ended'
  objectives?: EventGoal[]
  reward?: { xp: number; gold: number; item: string | null }
  complete?: boolean
  claimed?: boolean
  can_claim?: boolean
  preview?: boolean
  /** An expedition's fragments found, out of total, and whether its vault is open (decision #94). */
  found?: number
  total?: number
  vault_opened?: boolean
}
export type MyEvents = { live: GameEvent[]; upcoming: GameEvent[]; past: GameEvent[] }

export const eventsKey = (uid?: string) => ['events', uid]

/** The server decides what's on, who can take part and the progress (decision #93). Names come in Malay for 'ms', else English. */
export async function myEvents(lang: string): Promise<MyEvents> {
  const { data, error } = await supabase!.rpc('my_events', { p_lang: lang })
  if (error) throw error
  return data as MyEvents
}

/** Pays a finished event's reward once; the server checks completion and the 7-day window. */
export async function claimEventReward(id: string) {
  const { data, error } = await supabase!.rpc('claim_event_reward', { p_event: id })
  if (error) throw error
  return data as { xp: number; gold: number; item: string | null }
}

/** A short day and month in Malaysia time. An end is exclusive, so it shows the last day the event is on. */
export function dayLabel(iso: string, locale: string, end = false): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'Asia/Kuala_Lumpur' })
    .format(new Date(Date.parse(iso) - (end ? 1 : 0)))
}
