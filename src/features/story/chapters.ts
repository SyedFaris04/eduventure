import type { NpcId } from '../../game/map'

export type StepKind = 'talk' | 'win' | 'boss' | 'deliver' | 'sail'
export type Step = { kind: StepKind; target: string; amount: number }

/**
 * Copy of public.story_quests / story_steps for chapter one (a test checks it matches the migration). The server
 * decides everything; the client uses this for the quest list, so later quests can be shown before they start.
 */
export const CHAPTER_ONE: { id: string; giver: NpcId; steps: Step[] }[] = [
  {
    id: 'gh_arrival',
    giver: 'elder',
    steps: [
      { kind: 'talk', target: 'elder', amount: 1 },
      { kind: 'win', target: 'greenhaven', amount: 1 },
      { kind: 'talk', target: 'elder', amount: 1 },
    ],
  },
  {
    id: 'gh_supplies',
    giver: 'shopkeeper',
    steps: [
      { kind: 'talk', target: 'shopkeeper', amount: 1 },
      { kind: 'deliver', target: 'wood', amount: 3 },
      { kind: 'deliver', target: 'herbs', amount: 2 },
    ],
  },
  {
    id: 'gh_corruption',
    giver: 'elder',
    steps: [
      { kind: 'talk', target: 'elder', amount: 1 },
      { kind: 'win', target: 'greenhaven', amount: 3 },
      { kind: 'talk', target: 'elder', amount: 1 },
    ],
  },
  {
    id: 'gh_crystal',
    giver: 'elder',
    steps: [
      { kind: 'talk', target: 'elder', amount: 1 },
      { kind: 'boss', target: 'guardian', amount: 1 },
      { kind: 'talk', target: 'elder', amount: 1 },
    ],
  },
  {
    id: 'gh_voyage',
    giver: 'boatman',
    steps: [
      { kind: 'talk', target: 'boatman', amount: 1 },
      { kind: 'sail', target: 'science_island', amount: 1 },
    ],
  },
]

/** Titles the story awards, and the quest that awards each (public.story_quests.title; a test checks they match). */
export const STORY_TITLES = [{ key: 'knowledge_guardian', quest: 'gh_crystal' }]
