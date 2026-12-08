import type { MapSource } from '../map'

/**
 * The Lost Treasure vault (decision #94), 13 × 12, behind the door on Greenhaven. Private and hidden: no monsters,
 * harvest, camp, festival decorations or multiplayer room, and the boatman never sails here.
 */
export const TREASURE_VAULT: MapSource = {
  id: 'treasure_vault',
  theme: 'kampung',
  monsters: {},
  areas: [{ name: 'Bilik Harta Karun', x0: 1, y0: 1, x1: 11, y1: 10 }],
  legend: {
    '.': { tile: 'stone' },
    R: { tile: 'stone', prop: 'rock', blocks: true },
    L: { tile: 'stone', prop: 'vault_lantern', blocks: true },
    C: { tile: 'stone', prop: 'vault_chest', blocks: true },
    X: { tile: 'stone', prop: 'vault_exit', blocks: true }, // the way back to Greenhaven
    A: { tile: 'stone', arrival: true, spawn: 'player' },
  },
  rows: [
    'RRRRRRRRRRRRR',
    'R...........R',
    'R.L...C...L.R',
    'R...........R',
    'R...........R',
    'R...........R',
    'R...........R',
    'R...........R',
    'R...........R',
    'R.L.......L.R',
    'R.....A.....R',
    'RRRRRRXRRRRRR',
  ],
}
