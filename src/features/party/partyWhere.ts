/**
 * Where the player is, for the party poll: the room island the world is showing (null anywhere else) and the room
 * copy joined there. The world sets it (World3D); the poll reads it, so the party sees each member's island.
 */
let where: { place: string | null; slot: number | null } = { place: null, slot: null }

export const setPartyWhere = (place: string | null, slot: number | null) => {
  where = { place, slot }
}
export const partyWhere = () => where
