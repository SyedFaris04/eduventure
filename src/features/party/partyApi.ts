import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'
import type { Appearance } from '../character/appearance'
import type { BossId } from '../../game/map'
import { partyWhere } from './partyWhere'

/** Parties (decision #95): every rule is checked on the server; this is what the client sees. */
export const PARTY_LINES = ['ready', 'come_to_boss', 'wait_for_me', 'on_my_way', 'good_job', 'thanks', 'one_more', 'bye'] as const
export type PartyLineKey = (typeof PARTY_LINES)[number]
export type PartyMember = { public_id: string; name: string | null; appearance: Appearance; leader: boolean; online: boolean; place: string | null; slot: number | null; you: boolean }
export type PartyLine = { public_id: string; name: string | null; line: PartyLineKey; at: string }
export type PartyInvite = { invite_id: string; from: { public_id: string; name: string | null }; expires_at: string }
/** The party's team boss fight while it is forming or running (decision #95). */
export type PartyFight = { id: string; boss_id: BossId; status: 'forming' | 'active'; forming_until: string; joined: boolean; leader: boolean }
export type MyParty = {
  party: { id: string; can_say: boolean; fight: PartyFight | null; members: PartyMember[]; lines: PartyLine[] } | null
  invites: PartyInvite[]
}

export class PartyError extends Error {}
const ERRORS: [RegExp, string][] = [
  [/You cannot join parties/, 'cantJoin'],
  [/No player with that id/, 'noPlayer'],
  [/can't join parties/, 'theyCant'],
  [/Already in your party/, 'alreadyIn'],
  [/Only friends/, 'onlyFriends'],
  [/party is full/, 'full'],
  [/Already invited/, 'alreadyInvited'],
  [/Too many invitations/, 'tooManyInvites'],
  [/Invitation not found/, 'notFound'],
  [/Invitation expired/, 'expired'],
  [/party has ended/, 'ended'],
  [/Leave your party first/, 'leaveFirst'],
  [/Not in a party/, 'notInParty'],
  [/Chat is off/, 'chatOff'],
  [/Too fast/, 'tooFast'],
  [/Too many lines/, 'tooManyLines'],
  [/Unknown line/, 'unknownLine'],
]
export const partyErrorKey = (message: string) => `party.errors.${ERRORS.find(([re]) => re.test(message))?.[1] ?? 'generic'}`

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new PartyError(partyErrorKey(error.message))
  return data as T
}

export const partyKey = (uid: string | undefined) => ['party', uid]

/** The party, its lines and my invitations: every 3 s in a party (the poll also tells the server where I am), 5 s otherwise. */
export const useMyParty = (uid: string | undefined) =>
  useQuery({
    queryKey: partyKey(uid),
    enabled: Boolean(uid),
    queryFn: () => {
      const { place, slot } = partyWhere()
      return call<MyParty>('my_party', { p_place: place, p_slot: slot })
    },
    refetchInterval: (q) => (q.state.data?.party ? 3_000 : 5_000),
  })

export const inviteToParty = (publicId: string) => call<void>('invite_to_party', { p_public_id: publicId })
export const answerPartyInvite = (id: string, accept: boolean) => call<void>('answer_party_invite', { p_invite: id, p_accept: accept })
export const leaveParty = () => call<void>('leave_party')
export const sayParty = (line: PartyLineKey) => call<void>('say_party', { p_line: line })

export const leaderOf = (p: MyParty['party']): PartyMember | null => p?.members.find((m) => m.leader) ?? null
