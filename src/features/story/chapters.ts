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

/** Chapter three, "The Broken Patterns", in the Mathematics Mountains with Sifu Mei (decision #68). */
export const CHAPTER_THREE: { id: string; giver: NpcId; steps: Step[] }[] = [
  {
    id: 'mm_arrival',
    giver: 'mathematician',
    steps: [
      { kind: 'talk', target: 'mathematician', amount: 1 },
      { kind: 'win', target: 'mathematics_mountains', amount: 2 },
      { kind: 'talk', target: 'mathematician', amount: 1 },
    ],
  },
  {
    id: 'mm_supplies',
    giver: 'mathematician',
    steps: [
      { kind: 'talk', target: 'mathematician', amount: 1 },
      { kind: 'deliver', target: 'stone', amount: 3 },
      { kind: 'deliver', target: 'wood', amount: 2 },
    ],
  },
  {
    id: 'mm_patterns',
    giver: 'mathematician',
    steps: [
      { kind: 'talk', target: 'mathematician', amount: 1 },
      { kind: 'win', target: 'mathematics_mountains', amount: 4 },
      { kind: 'talk', target: 'mathematician', amount: 1 },
    ],
  },
  {
    id: 'mm_titan',
    giver: 'mathematician',
    steps: [
      { kind: 'talk', target: 'mathematician', amount: 1 },
      { kind: 'boss', target: 'abacus_titan', amount: 1 },
      { kind: 'talk', target: 'mathematician', amount: 1 },
    ],
  },
  {
    id: 'mm_voyage',
    giver: 'boatman',
    steps: [
      { kind: 'talk', target: 'boatman', amount: 1 },
      { kind: 'sail', target: 'technology_city', amount: 1 },
    ],
  },
]

/** Chapter four, "The Glitched City", in Technology City with Dr. Arjun (decision #68). */
export const CHAPTER_FOUR: { id: string; giver: NpcId; steps: Step[] }[] = [
  {
    id: 'tc_arrival',
    giver: 'engineer',
    steps: [
      { kind: 'talk', target: 'engineer', amount: 1 },
      { kind: 'win', target: 'technology_city', amount: 2 },
      { kind: 'talk', target: 'engineer', amount: 1 },
    ],
  },
  {
    id: 'tc_parts',
    giver: 'engineer',
    steps: [
      { kind: 'talk', target: 'engineer', amount: 1 },
      { kind: 'deliver', target: 'stone', amount: 2 },
      { kind: 'deliver', target: 'wood', amount: 3 },
    ],
  },
  {
    id: 'tc_debug',
    giver: 'engineer',
    steps: [
      { kind: 'talk', target: 'engineer', amount: 1 },
      { kind: 'win', target: 'technology_city', amount: 4 },
      { kind: 'talk', target: 'engineer', amount: 1 },
    ],
  },
  {
    id: 'tc_golem',
    giver: 'engineer',
    steps: [
      { kind: 'talk', target: 'engineer', amount: 1 },
      { kind: 'boss', target: 'glitch_golem', amount: 1 },
      { kind: 'talk', target: 'engineer', amount: 1 },
    ],
  },
  {
    id: 'tc_voyage',
    giver: 'boatman',
    steps: [
      { kind: 'talk', target: 'boatman', amount: 1 },
      { kind: 'sail', target: 'language_kingdom', amount: 1 },
    ],
  },
]

/** Chapter five, "The Lost Words", in the Language Kingdom with Tok Pujangga; it ends by sailing home (decision #68). */
export const CHAPTER_FIVE: { id: string; giver: NpcId; steps: Step[] }[] = [
  {
    id: 'lk_arrival',
    giver: 'poet',
    steps: [
      { kind: 'talk', target: 'poet', amount: 1 },
      { kind: 'win', target: 'language_kingdom', amount: 2 },
      { kind: 'talk', target: 'poet', amount: 1 },
    ],
  },
  {
    id: 'lk_ink',
    giver: 'poet',
    steps: [
      { kind: 'talk', target: 'poet', amount: 1 },
      { kind: 'deliver', target: 'herbs', amount: 3 },
      { kind: 'deliver', target: 'wood', amount: 2 },
    ],
  },
  {
    id: 'lk_words',
    giver: 'poet',
    steps: [
      { kind: 'talk', target: 'poet', amount: 1 },
      { kind: 'win', target: 'language_kingdom', amount: 4 },
      { kind: 'talk', target: 'poet', amount: 1 },
    ],
  },
  {
    id: 'lk_dragon',
    giver: 'poet',
    steps: [
      { kind: 'talk', target: 'poet', amount: 1 },
      { kind: 'boss', target: 'lexicon_dragon', amount: 1 },
      { kind: 'talk', target: 'poet', amount: 1 },
    ],
  },
  {
    id: 'lk_voyage',
    giver: 'boatman',
    steps: [
      { kind: 'talk', target: 'boatman', amount: 1 },
      { kind: 'sail', target: 'greenhaven', amount: 1 },
    ],
  },
]

/** Every chapter in story order; the quest list shows the chapter under way. */
export const CHAPTERS = [
  { id: 'greenhaven', quests: CHAPTER_ONE },
  { id: 'science_island', quests: CHAPTER_TWO },
  { id: 'mathematics_mountains', quests: CHAPTER_THREE },
  { id: 'technology_city', quests: CHAPTER_FOUR },
  { id: 'language_kingdom', quests: CHAPTER_FIVE },
]
export const ALL_QUESTS = CHAPTERS.flatMap((c) => c.quests)

/** Titles the story awards, and the quest that awards each (public.story_quests.title; a test checks they match). */
export const STORY_TITLES = [
  { key: 'knowledge_guardian', quest: 'gh_crystal' },
  { key: 'forest_guardian', quest: 'sc_rafflesia' },
  { key: 'mountain_sage', quest: 'mm_titan' },
  { key: 'code_guardian', quest: 'tc_golem' },
  { key: 'word_keeper', quest: 'lk_dragon' },
]
