import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import type { Appearance } from '../character/appearance'
import type { Pet } from '../pet/petRules'
import { supabase } from '../../services/supabase'
import { useSession } from '../authentication/useSession'
import { useBlocks, useMyVisibility } from './multiplayerApi'
import { startRoom, type RoomClient } from './roomClient'

/** Kept in step with server/rooms/src/room.ts. */
export const EMOTES = ['wave', 'cheer', 'clap', 'thumbs_up', 'good_luck', 'well_done'] as const
export type Emote = (typeof EMOTES)[number]
export const EMOTE_ICON: Record<Emote, string> = { wave: '👋', cheer: '🎉', clap: '👏', thumbs_up: '👍', good_luck: '🍀', well_done: '⭐' }
export type OtherPet = Pick<Pet, 'species' | 'stage' | 'form' | 'look'>
export type OtherPlayer = { id: string; name: string | null; appearance: Appearance; pet: OtherPet | null; x: number; y: number; battle: boolean }

type RoomState = {
  /** off: multiplayer not configured or stopped; solo: configured but not connected right now. */
  status: 'off' | 'connecting' | 'online' | 'solo'
  you: string | null
  /** Whether other players can see me (false: I still see them, but send nothing). */
  visible: boolean
  canEmote: boolean
  /** The copy of this place joined (null until welcomed). */
  slot: number | null
  players: Record<string, OtherPlayer>
  emotes: Record<string, { e: Emote; at: number }>
}
export const EMPTY_ROOM: RoomState = { status: 'off', you: null, visible: true, canEmote: true, slot: null, players: {}, emotes: {} }
export const useRoom = create<RoomState>(() => EMPTY_ROOM)

let active: RoomClient | null = null
/** Sends an emote through this island's room, when there is one. */
export const sendEmote = (e: Emote) => active?.sendEmote(e)

/** The live room for this place, or null when multiplayer is off (no VITE_ROOMS_URL, no session). */
/** `place` null: a private place (My island), where nobody else can be. */
/** `firstSlot`: the party leader's copy here; a change moves the player there unless they are in it already. */
export function useRoomConnection(place: string | null, firstSlot?: number): RoomClient | null {
  const uid = useSession().session?.user.id
  const slot = useRoom((s) => s.slot)
  // The copy to start from: reset on a new place; changed only when the leader's copy changes to one I'm not in.
  const from = useRef({ place, slot: firstSlot ?? 0 })
  if (from.current.place !== place) from.current = { place, slot: firstSlot ?? 0 }
  else if (firstSlot !== undefined && firstSlot !== from.current.slot && firstSlot !== slot) from.current = { place, slot: firstSlot }
  const start = from.current.slot
  const visible = useMyVisibility(uid).data?.visible
  const blocks = useBlocks(uid).data
  const blocked = useRef(blocks)
  blocked.current = blocks
  const [client, setClient] = useState<RoomClient | null>(null)

  useEffect(() => {
    const url = import.meta.env.VITE_ROOMS_URL as string | undefined
    // Wait for my own visibility, so the first join isn't thrown away a moment later (which could leave a ghost).
    if (!place || !url || !uid || !supabase || visible === undefined) return
    const c = startRoom({
      url,
      place,
      token: async () => (await supabase!.auth.getSession()).data.session?.access_token ?? null,
      blocked: () => blocked.current ?? new Set(),
      firstSlot: start,
    })
    setClient(c)
    active = c
    return () => {
      c.stop()
      if (active === c) active = null
      setClient(null)
    }
    // Rejoining when my own switch changes shows or hides me to the others straight away.
  }, [place, uid, visible, start])

  // Someone I just hid disappears now, not at the next join.
  useEffect(() => {
    if (!blocks?.size) return
    useRoom.setState((s) => ({ players: Object.fromEntries(Object.entries(s.players).filter(([id]) => !blocks.has(id))) }))
  }, [blocks])

  return client
}
