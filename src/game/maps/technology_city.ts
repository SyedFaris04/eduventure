import type { MapSource } from '../map'

/**
 * Technology City, 60 × 60: circuit roads, server towers and neon lamps. The Code Academy stands in the north
 * with Cikgu Byte at its door; the Glitch Golem waits in the north-east. Monsters ask programming questions.
 */
export const TECHNOLOGY_CITY: MapSource = {
  id: 'technology_city',
  theme: 'tech',
  monsters: { bugsy: 6, bytebot: 5, loopy: 5 },
  areas: [
    { name: 'Kem Teknologi', x0: 24, y0: 3, x1: 35, y1: 11 },
    { name: 'Hutan Teknologi', x0: 1, y0: 1, x1: 20, y1: 15 },
    { name: 'Lereng Batu', x0: 38, y0: 1, x1: 58, y1: 15 },
    { name: 'Padang Herba', x0: 45, y0: 16, x1: 58, y1: 53 },
    { name: 'Code Academy', x0: 15, y0: 19, x1: 28, y1: 29 },
    { name: 'Neon Plaza', x0: 15, y0: 35, x1: 28, y1: 44 },
    { name: 'Data Docks', x0: 15, y0: 49, x1: 29, y1: 59 },
    { name: 'Server Gardens', x0: 0, y0: 16, x1: 43, y1: 59 },
  ],
  legend: {
    '!': { tile: 'metal', prop: 'treasure_chest', blocks: true }, // a hidden treasure chest (decision #71; supabase treasure_chests)
    Q: { tile: 'circuit', prop: 'lore_stand', blocks: true }, // an explorer's notebook on its reading stand (decision #96; the stand's tile is in the book's content file)
    '@': { tile: 'metal', npc: 'engineer', blocks: true }, // story chapter NPC by the jetty path (decision #68)
    t: { tile: 'metal', prop: 'harvest_tree', blocks: true }, // harvest tree (wood)
    o: { tile: 'metal', prop: 'harvest_rock', blocks: true }, // rock node (stone)
    c: { tile: 'metal', prop: 'crystal', blocks: true }, // crystal rock (needs a pickaxe)
    v: { tile: 'metal', prop: 'herb', blocks: true }, // herb bush
    k: { tile: 'metal', prop: 'workbench', blocks: true }, // camp workbench
    n: { tile: 'metal', prop: 'camp_bench' }, // camp build spot: bench (drawn once built)
    l: { tile: 'metal', prop: 'camp_lantern' }, // camp build spot: lantern
    a: { tile: 'metal', prop: 'camp_flag' }, // camp build spot: flag
    z: { tile: 'metal', prop: 'whiteboard' }, // camp build spot: whiteboard stand
    '.': { tile: 'metal' },
    g: { tile: 'grass' },
    '=': { tile: 'circuit' },
    '~': { tile: 'water', blocks: true },
    V: { tile: 'metal', prop: 'server_tower', blocks: true },
    L: { tile: 'metal', prop: 'neon_lamp', blocks: true },
    H: { tile: 'grass', prop: 'holo_tree', blocks: true },
    R: { tile: 'circuit', prop: 'robot_statue', blocks: true },
    Y: { tile: 'circuit', prop: 'academy', blocks: true }, // top-left of the 3 × 3 Code Academy
    y: { tile: 'circuit', blocks: true },
    T: { tile: 'circuit', npc: 'teacher', blocks: true },
    X: { tile: 'circuit', boss: 'glitch_golem', blocks: true },
    J: { tile: 'jetty' },
    B: { tile: 'metal', npc: 'boatman', blocks: true },
    A: { tile: 'circuit', arrival: true, spawn: 'player' },
    '1': { tile: 'grass', zone: 'bugsy' },
    '2': { tile: 'metal', zone: 'bytebot' },
    '3': { tile: 'metal', zone: 'loopy' },
  },
  rows: [
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
    'V..........................................................V',
    'V..t.t...tt.t.t.t..t....................o......o...........V',
    'V...t.tt.....tt...tt...........................coo.........V',
    'V.ttt.ttt....................a............o..c....o........V',
    'V.....t!......t....t.....................o..oo...o.........V',
    'V.t.tt.ttt....t..t...........k.........oc.............o....V',
    'V......t....tt..t........................o.......o....o....V',
    'V.t......t.........t......n......l..........o.....o.o.o..o.V',
    'V....ttt.t..t1111111..........z.............ooo............V',
    'V...t.....t..1111111....................o....o.c..oo....o..V',
    'V..t.tt..tt..1111111....................o.......o.o.....o..V',
    'V.t.t.t......1111111....................o...ooo............V',
    'V.t.tt.tt....1111111......................o...o.o....o..o..V',
    'V..........................................................V',
    'V..........................................................V',
    'VVVVVVVVVVVVVVVVVVVVVVVVVVVVVV.VVVVVVVVVVVVV...............V',
    'V..........V................H........V.....V...............V',
    'V....................V..............V......V..........v....V',
    'V..........V...V.V.V....V...V..========....V...............V',
    'V...............============...========....V.....v.........V',
    'V...............============..V===X====....V...............V',
    'V..............H============...========...VV....v..........V',
    'V...........H...==Q=Yyy=====..H========....V......vv.v.....V',
    'V...............====yyy=====...========....V..........v....V',
    'V....V..........====yyy=====......=..H.....V...v....v.v....V',
    'V.............H.============.H....=......V.V.....v.........V',
    'V...V...........======T=====......=........V...............V',
    'VV...........V..============......=.V...V..V...v...v.......V',
    'V..............V..V.L=L...........=.......VV...v.....v.....V',
    'V.......===========================........V....v.v........V',
    'V.gggggH=gggggg....H.=........V............V...............V',
    'V.gggHgg=Hggggg......=....H.H.22222222222H.V...............V',
    'V.g11111=1111gg.V...L=L.......22222222222..V...............V',
    'V.g11111=1111gHV...V.=V.......22222222222..V...............V',
    'V.H11111=1111gg......=V......V22222222222..V...............V',
    'V.g11111=1111Hg..L========L...22222222222..V...............V',
    'V.g11111=1111Hg..==========...22222222222..V...............V',
    'V.g11111=1111gg..=======R==...22222222222..................V',
    'V.g11111=1111gg..==========..V22222222222..V...............V',
    'VVg11==================================22..V...............V',
    'V.g1111111111gg..==========...22222222222..V...............V',
    'V.g1111111111gg.H==========...22222222222..V...............V',
    'V.g1111111111gg..L========L................V..222222222222.V',
    'V.H1111111111Hg.H....=......V..............V..222222222222.V',
    'V.HgHggHgHggggg.....L=L.....3333333333333..V..222222222222.V',
    'V.gggggHggggggg......=......3333333333333V.V..222222222222.V',
    'V.HggggHggggggg......=......3333333333333..V..222222222222.V',
    'V.ggggggggggggg......========333333333333..V..222222222222.V',
    'V.ggggggHgggggH..H..L=L.....3333333333333..V..222222222222.V',
    'V.ggggggggggggg......=......3333333333333..V..222222222222.V',
    'V.gggHHgggggggg......=..@...3333333333333..V..222222222222.V',
    'VVgggggggHgggHg......=..V.H.3333333333333..V..222222222222.V',
    'V.ggggggggggggg.....L=L.....3333333333333..V..............!V',
    'V.ggHgggggggggg......=......H..........V...VVVVVVVVVVVVVVVVV',
    'VV..VV.........H..H..=.....V...............V~~~~~~~~~~~~~~~~',
    'V...........H.......=BA==.V................V~~~~~~~~~~~~~~~~',
    'V.....HV..........~~~~J~~~~..V.............V~~~~~~~~~~~~~~~~',
    'V!................~~~~J~~~~...........V....V~~~~~~~~~~~~~~~~',
    'VVVVVVVVVVVVVVVVVV~~~~J~~~~VVVVVVVVVVVVVVVVV~~~~~~~~~~~~~~~~',
  ],
}
