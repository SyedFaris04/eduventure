import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../services/supabase'

/** Friends and friend chat (decision #77): every rule is checked on the server; this is what the client sees. */
export type ChatLevel = 'typed' | 'phrases' | 'none'
export type FriendRights = { can_friend: boolean; can_chat: boolean; can_type: boolean; reason: string | null }
export type FriendCard = { public_id: string; name: string | null; level: number | null }
export type Friend = FriendCard & { online: boolean; chat: ChatLevel; unread: number }
export type MyFriends = { rights: FriendRights; code: string | null; friends: Friend[]; incoming: FriendCard[]; outgoing: FriendCard[] }
export type ChatMessage = { id: number; mine: boolean; phrase: string | null; body: string | null; created_at: string }

/** Ready-made phrases: the camp board's 20, and 8 for friends. */
export const PHRASES = [...['f01', 'f02', 'f03', 'f04', 'f05', 'f06', 'f07', 'f08'], ...Array.from({ length: 20 }, (_, i) => `p${String(i + 1).padStart(2, '0')}`)]
export const phraseKey = (id: string) => (id.startsWith('f') ? `friends.phrase.${id}` : `board.phrase.${id}`)

export class FriendsError extends Error {}
const ERRORS: [RegExp, string][] = [
  [/No player with that code/, 'code'],
  [/Already friends/, 'already'],
  [/friend list is full/, 'full'],
  [/Too many requests/, 'tooMany'],
  [/Not friends/, 'notFriends'],
  [/friend cannot chat/, 'friendCant'],
  [/You cannot chat/, 'cantChat'],
  [/Ready-made phrases only/, 'phrasesOnly'],
  [/Not allowed/, 'notAllowed'],
  [/Slow down|Too many messages/, 'slow'],
  [/Too many reports/, 'reports'],
]
export const friendsErrorKey = (message: string) => `friends.errors.${ERRORS.find(([re]) => re.test(message))?.[1] ?? 'generic'}`

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new FriendsError(friendsErrorKey(error.message))
  return data as T
}

export const friendsKey = (uid: string | undefined) => ['friends', uid]
export const chatKey = (uid: string | undefined, friend: string) => ['friend-chat', uid, friend]

/** My friends, requests and code; checked every 20 s while shown, for new requests and who is online. */
export const useFriends = (uid: string | undefined) =>
  useQuery({ queryKey: friendsKey(uid), enabled: Boolean(uid), queryFn: () => call<MyFriends>('my_friends'), refetchInterval: 20_000 })

/** The chat with one friend, checked every 4 s while open (opening it marks their messages read). */
export const useFriendChat = (uid: string | undefined, friend: string) =>
  useQuery({ queryKey: chatKey(uid, friend), enabled: Boolean(uid), queryFn: () => call<ChatMessage[]>('friend_chat', { p_public_id: friend }), refetchInterval: 4_000 })

export const addFriend = (code: string) => call<{ status: 'requested' | 'friends' }>('add_friend', { p_code: code })
export const answerRequest = (publicId: string, accept: boolean) => call<void>('answer_friend_request', { p_public_id: publicId, p_accept: accept })
export const removeFriend = (publicId: string) => call<void>('remove_friend', { p_public_id: publicId })
export const newFriendCode = () => call<string>('new_friend_code')
export const sendMessage = (publicId: string, m: { phrase?: string; body?: string }) =>
  call<ChatMessage>('send_friend_message', { p_public_id: publicId, p_phrase: m.phrase ?? null, p_body: m.body ?? null })
export const reportMessage = (id: number) => call<void>('report_friend_message', { p_id: id, p_reason: 'bad_behaviour' })

/** Tells the server this player is in the game, every minute while the page is open and showing. */
export function usePresence(uid: string | undefined) {
  useEffect(() => {
    if (!uid || !supabase) return
    const ping = () => document.visibilityState === 'visible' && void supabase!.rpc('ping_presence').then(() => undefined, () => undefined)
    ping()
    const id = setInterval(ping, 60_000)
    return () => clearInterval(id)
  }, [uid])
}
