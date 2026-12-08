import type { Point } from '../../game/iso'

/** The vault door: a blocked tile in Greenhaven's Lereng Batu hillside, against the northern trees (decision #94). */
export const VAULT_DOOR = { place: 'greenhaven', x: 36, y: 1 } as const

/** The walkable tile in front of the door, where a player comes back out of the vault. */
export const DOOR_FRONT: Point = { x: 36, y: 2 }
