import { create } from 'zustand'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { StoryReward, StoryState } from './storyRules'

export const storyKey = (uid: string | undefined) => ['story', uid]

/**
 * The latest story state, for the 3D world and the dialogue box (outside React Query's reach inside the canvas),
 * and a finished quest's reward until the player has seen it.
 */
export const useStoryStore = create<{ state: StoryState | null; reward: StoryReward | null }>(() => ({ state: null, reward: null }))

// Development builds only: lets automated tests read the story state.
if (import.meta.env.DEV) (window as unknown as { __story: typeof useStoryStore }).__story = useStoryStore

/** Asks the server to move the story on (after an event the server can't see, or just to check) and keeps the result. */
export async function storySync(event?: 'talk' | 'deliver' | 'sail', target?: string): Promise<StoryState> {
  const { data, error } = await supabase!.rpc('story_sync', { p_event: event ?? null, p_target: target ?? null })
  if (error) throw error
  const state = data as StoryState
  useStoryStore.setState((s) => ({ state, reward: state.reward ?? s.reward }))
  return state
}

/** Loads the story; battles and the boss refresh it (useProgressRefresh), which moves won battles into the story. */
export const useStory = (uid: string | undefined) => useQuery({ queryKey: storyKey(uid), enabled: Boolean(uid), queryFn: () => storySync() })
