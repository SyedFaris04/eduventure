import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { BossId } from '../../game/map'
import type { PlaceId } from '../../game/places'
import type { Appearance } from '../character/appearance'
import type { Emote } from '../multiplayer/useRoom'
import type { AnswerPayload, AnswerResult, Helpers } from '../battle/battleApi'
import type { PublicQuestion } from '../battle/questionSchema'
import type { MyParty } from '../party/partyApi'

/** The island each boss stands on (as the server's coop_boss_place). */
export const BOSS_PLACE: Record<BossId, PlaceId> = {
  guardian: 'greenhaven',
  raja_rafflesia: 'science_island',
  abacus_titan: 'mathematics_mountains',
  glitch_golem: 'technology_city',
  lexicon_dragon: 'language_kingdom',
}

/** The party leader at a boss, with another member online on that island and no team fight open, may fight together. */
export function canFightTogether(party: MyParty['party'], boss: BossId) {
  if (!party || party.fight || !party.members.find((m) => m.you)?.leader) return false
  return party.members.some((m) => !m.you && m.online && m.place === BOSS_PLACE[boss])
}

export type CoopFighter = { public_id: string; name: string | null; appearance: Appearance; hearts: number; right: number; status: 'in' | 'out'; leader: boolean; you: boolean }
export type CoopEvent = { public_id: string; name: string | null; kind: 'hit' | 'out' | 'emote'; emote: Emote | null; at: string }
export type CoopReward = { xp: number; gold: number; share: number; already_today: boolean; leveled_up: boolean }
export type CoopState = {
  fight_id: string
  boss_id: BossId
  status: 'forming' | 'active' | 'won' | 'lost' | 'abandoned' | 'cancelled'
  forming_until: string
  nobody_joined: boolean
  round: number
  rounds: number
  need: number
  progress: number
  fighters: CoopFighter[]
  feed: CoopEvent[]
  you: {
    run_id: string
    hearts: number
    right: number
    status: 'active' | 'won' | 'lost' | 'fled' | 'out'
    helpers: Helpers
    question: PublicQuestion | null
    reward: CoopReward | null
    won: boolean
  } | null
}
export type CoopResult = Pick<AnswerResult, 'correct' | 'correct_answer' | 'explanation' | 'wrong_reason' | 'missions_completed' | 'totals' | 'second_chance'> & {
  reward: CoopReward | null
  state: CoopState
}
export const isOpen = (s: CoopState | undefined) => s?.status === 'forming' || s?.status === 'active'

/** A server refusal as an i18n key. */
export class CoopError extends Error {}
const ERRORS: [RegExp, string][] = [
  [/take a moment/, 'battle.errors.tooFast'],
  [/reach level \d+ to challenge/i, 'battle.errors.bossLevel'],
  [/50\/50/, 'battle.helpers.fiftyFailed'],
  [/time's up/i, 'parents.timeUp'],
  [/no questions/i, 'battle.errors.noQuestions'],
  [/Not in a party/, 'coop.errors.notInParty'],
  [/Only the party leader/, 'coop.errors.onlyLeader'],
  [/Not on this island/, 'coop.errors.notHere'],
  [/Nobody in your party is here/, 'coop.errors.nobodyHere'],
  [/already fighting/, 'coop.errors.alreadyFighting'],
  [/Finish your boss fight first/, 'coop.errors.finishSolo'],
  [/Fight not found/, 'coop.errors.notFound'],
  [/Too late to join/, 'coop.errors.tooLate'],
  [/Wait for a friend/, 'coop.errors.waitForFriend'],
  [/has ended|already ended/, 'coop.errors.ended'],
  [/out of this fight/, 'coop.errors.out'],
  [/Too fast/, 'coop.errors.tooFast'],
  [/Chat is off/, 'coop.errors.chatOff'],
]
export const coopErrorKey = (message: string | undefined) => ERRORS.find(([re]) => re.test(message ?? ''))?.[1] ?? 'coop.errors.generic'

async function call<T>(fn: string, args: object): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new CoopError(coopErrorKey(error.message))
  return data as T
}

export const coopKey = (id: string | null) => ['coop', id]
/** The server no longer has the fight for this player (called off, or their run removed): it is closed. */
export const isGone = (e: unknown) => e instanceof CoopError && e.message === 'coop.errors.notFound'
/** The fight, polled every second while it is forming or running, and never again once it is gone. */
export const useCoopState = (id: string | null) =>
  useQuery({
    queryKey: coopKey(id),
    enabled: Boolean(id),
    queryFn: () => call<CoopState>('coop_state', { p_fight: id }),
    refetchInterval: (q) => (isOpen(q.state.data) && !isGone(q.state.error) ? 1000 : false),
    retry: false,
  })

export const startCoop = (boss: BossId) => call<CoopState>('start_coop', { p_boss: boss })
export const joinCoop = (id: string) => call<CoopState>('join_coop', { p_fight: id })
export const beginCoop = (id: string) => call<CoopState>('begin_coop', { p_fight: id })
export const cancelCoop = (id: string) => call<void>('cancel_coop', { p_fight: id })
export const answerCoop = (id: string, answer: AnswerPayload) => call<CoopResult>('answer_coop', { p_fight: id, p_answer: answer })
export const coopFifty = (id: string) => call<{ hidden: string[] }>('coop_fifty', { p_fight: id })
export const coopEmote = (id: string, e: Emote) => call<void>('coop_emote', { p_fight: id, p_emote: e })
export const leaveCoop = (id: string) => call<void>('leave_coop', { p_fight: id })

/** Fights the player closed: they don't reopen by themselves (an out player watching, then closing). */
const closed = new Set<string>()
export const closeFight = (id: string) => closed.add(id)
export const wasClosed = (id: string) => closed.has(id)
