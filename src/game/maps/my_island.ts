import type { MapSource } from '../map'

/**
 * My island: each player's own island to build on (decision #48), 32 × 32. The grass in x and y 4–27 is the build
 * area (the server checks placements against it: island_fits); sand rings it; the jetty and the boatman are in the
 * south. No monsters, harvest nodes or camp: materials come from the other islands. Generated once; edit freely.
 * The four sand corners hold the production plots (decision #76): a building's 2 × 2 tiles, its prop on the top left.
 */
export const MY_ISLAND: MapSource = {
  id: 'my_island',
  theme: 'kampung',
  monsters: {},
  areas: [],
  legend: {
    '.': { tile: 'grass' },
    s: { tile: 'sand' },
    '~': { tile: 'water', blocks: true },
    J: { tile: 'jetty' },
    B: { tile: 'sand', npc: 'boatman', blocks: true },
    A: { tile: 'sand', arrival: true },
    P: { tile: 'sand', spawn: 'player' },
    L: { tile: 'sand', prop: 'lumber_camp', blocks: true },
    Q: { tile: 'sand', prop: 'stone_quarry', blocks: true },
    H: { tile: 'sand', prop: 'herb_garden', blocks: true },
    G: { tile: 'sand', prop: 'gold_mine', blocks: true },
    '#': { tile: 'sand', blocks: true }, // the rest of a building's plot
  },
  rows: [
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~L#ssssssssssssssssssssssssQ#~~',
    '~~##ssssssssssssssssssssssss##~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~ss........................ss~~',
    '~~H#ssssssssssssPsssssssssssG#~~',
    '~~##ssssssssssBAssssssssssss##~~',
    '~~~~~~~~~~~~~~~JJ~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~JJ~~~~~~~~~~~~~~~',
  ],
}
