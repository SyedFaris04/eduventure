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

/** Chapter two, "The Withering Forest", on Science Island with Dr. Aisyah (decision #62). */
export const CHAPTER_TWO: { id: string; giver: NpcId; steps: Step[] }[] = [
  {
    id: 'sc_station',
    giver: 'scientist',
    steps: [
      { kind: 'talk', target: 'scientist', amount: 1 },
      { kind: 'win', target: 'science_island', amount: 2 },
      { kind: 'talk', target: 'scientist', amount: 1 },
    ],
  },
  {
    id: 'sc_samples',
    giver: 'scientist',
    steps: [
      { kind: 'talk', target: 'scientist', amount: 1 },
      { kind: 'deliver', target: 'herbs', amount: 3 },
      { kind: 'deliver', target: 'stone', amount: 2 },
    ],
  },
  {
    id: 'sc_experiment',
    giver: 'scientist',
    steps: [
      { kind: 'talk', target: 'scientist', amount: 1 },
      { kind: 'win', target: 'science_island', amount: 4 },
      { kind: 'talk', target: 'scientist', amount: 1 },
    ],
  },
  {
    id: 'sc_rafflesia',
    giver: 'scientist',
    steps: [
      { kind: 'talk', target: 'scientist', amount: 1 },
      { kind: 'boss', target: 'raja_rafflesia', amount: 1 },
      { kind: 'talk', target: 'scientist', amount: 1 },
    ],
  },
  {
    id: 'sc_voyage',
    giver: 'boatman',
    steps: [
      { kind: 'talk', target: 'boatman', amount: 1 },
      { kind: 'sail', target: 'mathematics_mountains', amount: 1 },
    ],
  },
]

/** Every chapter in story order; the quest list shows the chapter under way. */
export const CHAPTERS = [
  { id: 'greenhaven', quests: CHAPTER_ONE },
  { id: 'science_island', quests: CHAPTER_TWO },
]
export const ALL_QUESTS = CHAPTERS.flatMap((c) => c.quests)

/** Titles the story awards, and the quest that awards each (public.story_quests.title; a test checks they match). */
export const STORY_TITLES = [
  { key: 'knowledge_guardian', quest: 'gh_crystal' },
  { key: 'forest_guardian', quest: 'sc_rafflesia' },
]
