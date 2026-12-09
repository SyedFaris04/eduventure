import type { MapSource } from '../map'

/**
 * Language Kingdom, 60 × 60: a castle town of letters. The Language Hall stands in the north with Cikgu Lina at
 * its door; the Lexicon Dragon guards the Library Tower in the north-east. Monsters ask language questions.
 */
export const LANGUAGE_KINGDOM: MapSource = {
  id: 'language_kingdom',
  theme: 'kingdom',
  monsters: { wordworm: 6, alphabat: 5, commaleon: 5 },
  areas: [
    { name: 'Kem Bahasa', x0: 24, y0: 3, x1: 35, y1: 11 },
    { name: 'Hutan Bahasa', x0: 1, y0: 1, x1: 20, y1: 15 },
    { name: 'Lereng Batu', x0: 38, y0: 1, x1: 58, y1: 15 },
    { name: 'Padang Herba', x0: 45, y0: 16, x1: 58, y1: 53 },
    { name: 'Language Hall', x0: 15, y0: 19, x1: 28, y1: 29 },
    { name: 'Library Tower', x0: 29, y0: 17, x1: 42, y1: 42 },
    { name: 'Market of Words', x0: 15, y0: 35, x1: 42, y1: 59 },
    { name: 'Story Gardens', x0: 0, y0: 16, x1: 43, y1: 59 },
  ],
  legend: {
    '!': { tile: 'grass', prop: 'treasure_chest', blocks: true }, // a hidden treasure chest (decision #71; supabase treasure_chests)
    L: { tile: 'cobble', prop: 'lore_stand', blocks: true }, // an explorer's notebook on its reading stand (decision #96; the stand's tile is in the book's content file)
    '@': { tile: 'grass', npc: 'poet', blocks: true }, // story chapter NPC by the jetty path (decision #68)
    t: { tile: 'grass', prop: 'harvest_tree', blocks: true }, // harvest tree (wood)
    o: { tile: 'grass', prop: 'harvest_rock', blocks: true }, // rock node (stone)
    c: { tile: 'grass', prop: 'crystal', blocks: true }, // crystal rock (needs a pickaxe)
    v: { tile: 'grass', prop: 'herb', blocks: true }, // herb bush
    k: { tile: 'grass', prop: 'workbench', blocks: true }, // camp workbench
    n: { tile: 'grass', prop: 'camp_bench' }, // camp build spot: bench (drawn once built)
    l: { tile: 'grass', prop: 'camp_lantern' }, // camp build spot: lantern
    a: { tile: 'grass', prop: 'camp_flag' }, // camp build spot: flag
    z: { tile: 'grass', prop: 'whiteboard' }, // camp build spot: whiteboard stand
    '.': { tile: 'grass' },
    ',': { tile: 'flowers' },
    '=': { tile: 'cobble' },
    '~': { tile: 'water', blocks: true },
    W: { tile: 'cobble', prop: 'library_tower', blocks: true },
    P: { tile: 'grass', prop: 'scroll_tree', blocks: true },
    K: { tile: 'cobble', prop: 'letter_block', blocks: true },
    S: { tile: 'cobble', prop: 'signpost', blocks: true },
    Y: { tile: 'cobble', prop: 'language_hall', blocks: true }, // top-left of the 3 × 3 Language Hall
    y: { tile: 'cobble', blocks: true },
    T: { tile: 'cobble', npc: 'linguist', blocks: true },
    X: { tile: 'cobble', boss: 'lexicon_dragon', blocks: true },
    J: { tile: 'jetty' },
    B: { tile: 'cobble', npc: 'boatman', blocks: true },
    A: { tile: 'cobble', arrival: true, spawn: 'player' },
    '1': { tile: 'flowers', zone: 'wordworm' },
    '2': { tile: 'grass', zone: 'alphabat' },
    '3': { tile: 'grass', zone: 'commaleon' },
  },
  rows: [
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
    'W...!......................................................W',
    'W..ttt....tt.tttt.................,.......o..........o,,...W',
    'W....tt.t...t.t.t....................................o.....W',
    'W.t.........tt....t..........a...............o....o,....oo.W',
    'W.,,.....t..........,...................o................,.W',
    'W.t..........................k...........o...,o....o..o....W',
    'W..ttt.....t..t...t....................o.c...,..,o.........W',
    'W...t...t..t...t...t......n......l........oo..........o....W',
    'W..t....t...t1111111..........z........oo...........o......W',
    'W....,.t.....1111111................,...........c.......oo.W',
    'W..tt..t..ttt1111111.......................o...o...........W',
    'W.....tt..ttt1111111,.....................c...o......o..c..W',
    'W.,...tt....t1111111.........................,...,......,,.W',
    'W..........,..........,,...................................W',
    'W..........................................................W',
    'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.WWWWWWWWWWWWW...............W',
    'W...................K............P....K....W..,............W',
    'W.....P..P..........P....K.................W...............W',
    'W.....................K........W======W..K.W.........,,....W',
    'W...P....P.....K============..K========.P..W....,v.........W',
    'W...............============...===X====PP..W........v......W',
    'W...........P...============...========P...W....v....v.....W',
    'W...............====Yyy=====...========....W,....v.......,.W',
    'W...............==L=yyy=====...========..P.W.......,.......W',
    'W...............====yyy=====......=......P.W............,..W',
    'W........P......============......=......P.W....v,.vv...v..W',
    'WP............P.======T=====K.....=........W....v..........W',
    'W...............============P.....=........W..,...vv.......W',
    'W....................=S...P...K...=P.......W..........v.v..W',
    'W.,P,,,P===========================........W......,..v...,.W',
    'W.,,,,,,=,,,,,,......=..K.....22222222222..W...............W',
    'W.,11111=1111,,.K...P=........22222222222..W...............W',
    'W.P11111=1111,,......=........22222222222..W...,...........W',
    'W.P11111=1111,,......=S....P..22222222222..W...............W',
    'W.,11111=1111,,K.....=..P...K.22222222222..W...............W',
    'W.,11111=1111,,..==========...22222222222..W...,...........W',
    'W.,11111=1111,,..=K======K=...22222222222..W...............W',
    'W.,11111=1111,,..==========...22222222222K.................W',
    'W.,11111=1111,,..======S===...22222222222.KW...............W',
    'W.,11==================================22..W...,.......,...W',
    'W.,1111111111,,P.==========...22222222222..W...............W',
    'W.,1111111111P,..=K======K=..P.............W...............W',
    'W.,1111111111,,..==========................W..222222222222.W',
    'W.,,,,,,,,,,,PPK.....=S....P........P......W..222222222222.W',
    'WP,P,,,,,,,,P,,...K..=......3333333333333..W..222222222222.W',
    'W.,,,,,,P,,,,,,......=......3333333333333..W..222222222222.W',
    'W.,,,,P,,,,,,,,......=....K.3333333333333P.W..222222222222,W',
    'W.,,,P,,,,,,,,,......========333333333333..W..222222222222.W',
    'W.,P,,P,,,,,,P,.P....=S.....3333333333333..W..222222222222.W',
    'W.,,,,,,,,,P,,,..K...=......3333333333333..W..222222222222.W',
    'W.,,P,,P,,,,,,,...K.P=......3333333333333..W..222222222222.W',
    'W.,,,,,,,,,,,,,......=..@...3333333333333..W..222222222222.W',
    'W.,,,,P,,,,,,,,P..P..=....P.3333333333333..W..............!W',
    'W.,,,,P,,,,,,,,......=SP.................PKWWWWWWWWWWWWWWWWW',
    'W...............K....=................PPK..W~~~~~~~~~~~~~~~~',
    'W.................P.=BA==..................W~~~~~~~~~~~~~~~~',
    'W...............K.~~~~J~~~~P....P..........W~~~~~~~~~~~~~~~~',
    'W!........P.......~~~~J~~~~................W~~~~~~~~~~~~~~~~',
    'WWWWWWWWWWWWWWWWWW~~~~J~~~~WWWWWWWWWWWWWWWWW~~~~~~~~~~~~~~~~',
  ],
}
