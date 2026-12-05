import { supabase } from '../../services/supabase'
import type { TopicRow } from './mastery'
import type { AvailableTopic, Reason } from './next'

/** The current focus topic (my_focus): it comes up 4x as often until the day ends or 5 answers on it. */
export type Focus = { subject: string; topic: string; reason: Reason | 'chosen'; island: string; expires_at: string; left: number }

export const masteryKey = (uid: string | undefined) => ['mastery-levels', uid] as const
export const myTopicsKey = (uid: string | undefined) => ['my-topics', uid] as const
export const myFocusKey = (uid: string | undefined) => ['my-focus', uid] as const

/** The player's own topic rows (RLS: own rows only). */
export async function masteryRows(): Promise<TopicRow[]> {
  const { data, error } = await supabase!.from('topic_mastery').select('subject_id, topic, attempts, correct, mastery, strength_days, due_at, last_seen')
  if (error) throw error
  return data as TopicRow[]
}

export async function myTopics(): Promise<AvailableTopic[]> {
  const { data, error } = await supabase!.rpc('my_topics')
  if (error) throw error
  return (data ?? []) as AvailableTopic[]
}

export async function myFocus(): Promise<Focus | null> {
  const { data, error } = await supabase!.rpc('my_focus')
  if (error) throw error
  return (data ?? null) as Focus | null
}

export async function setFocus(subject: string, topic: string, reason: Reason | 'chosen'): Promise<Focus> {
  const { data, error } = await supabase!.rpc('set_focus', { p_subject: subject, p_topic: topic, p_reason: reason })
  if (error) throw error
  return data as Focus
}
