import type { BossId, NpcId } from '../../game/map'
import type { Step } from './chapters'

export type StoryQuest = { id: string; chapter: string; giver: NpcId; step: number; steps: Step[]; progress: number }
export type StoryReward = { quest: string; xp: number; gold: number; item?: string; title?: string; leveled_up: boolean; totals: { xp: number; level: number; gold: number } }
/** What story_sync returns. */
export type StoryState = { quest: StoryQuest | null; done: string[]; reward?: StoryReward }

const current = (s: StoryState | null | undefined) => (s?.quest ? s.quest.steps[s.quest.step - 1] : undefined)

/** The NPC whose next conversation moves the story on (a hand-over is made to the quest giver), if any. */
export function storyNpc(s: StoryState | null | undefined): NpcId | null {
  const step = current(s)
  if (step?.kind === 'talk') return step.target as NpcId
  if (step?.kind === 'deliver') return s!.quest!.giver
  return null
}

/** The story part of a conversation with `npc`, when the story's next step is talking to them. */
export function storyDialogue(s: StoryState | null | undefined, npc: NpcId): { quest: string; step: number; kind: 'talk' | 'deliver' } | undefined {
  if (!s?.quest || storyNpc(s) !== npc) return undefined
  return { quest: s.quest.id, step: s.quest.step, kind: current(s)!.kind as 'talk' | 'deliver' }
}

/** The goal line: an i18n key under story.goal and its values. */
export function goal(s: StoryState): { key: string; params: Record<string, string | number> } | null {
  const step = current(s)
  if (!step) return null
  const done = s.quest!.progress
  switch (step.kind) {
    case 'talk':
      return { key: 'story.goal.talk', params: { npc: step.target } }
    case 'win':
      return { key: 'story.goal.win', params: { n: step.amount, done, place: step.target } }
    case 'deliver':
      return { key: 'story.goal.deliver', params: { n: step.amount, done, material: step.target, npc: s.quest!.giver } }
    case 'boss':
      return { key: 'story.goal.boss', params: { boss: step.target } }
    case 'sail':
      return { key: 'story.goal.sail', params: { place: step.target } }
  }
}

/** Where the quest marker floats: over a person, over the boss, or nowhere (any monster will do). */
export function markerFor(s: StoryState | null | undefined): { kind: 'npc'; id: NpcId } | { kind: 'boss'; id: BossId } | null {
  const step = current(s)
  const npc = storyNpc(s)
  if (npc) return { kind: 'npc', id: npc }
  if (step?.kind === 'boss') return { kind: 'boss', id: step.target as BossId }
  if (step?.kind === 'sail') return { kind: 'npc', id: 'boatman' }
  return null
}
