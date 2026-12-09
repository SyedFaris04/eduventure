import type { MapSource } from '../map'

/**
 * Mathematics Mountains, 60 × 60: lake and sundial terraces below, Pillar Pass in the middle, and the snowy
 * summit where the Abacus Titan waits behind the abacus gate. Monsters ask maths-family questions.
 */
export const MATHEMATICS_MOUNTAINS: MapSource = {
  id: 'mathematics_mountains',
  theme: 'alpine',
  monsters: { cubelet: 6, hexowl: 5, pisnake: 5 },
  areas: [
    { name: 'Kem Matematik', x0: 24, y0: 3, x1: 35, y1: 11 },
    { name: 'Hutan Matematik', x0: 1, y0: 1, x1: 20, y1: 15 },
    { name: 'Lereng Batu', x0: 38, y0: 1, x1: 58, y1: 15 },
    { name: 'Padang Herba', x0: 45, y0: 16, x1: 58, y1: 53 },
    { name: 'Summit Gate', x0: 0, y0: 16, x1: 43, y1: 28 },
    { name: 'Pillar Pass', x0: 0, y0: 29, x1: 43, y1: 41 },
    { name: 'Sundial Terraces', x0: 0, y0: 42, x1: 43, y1: 59 },
  ],
  legend: {
    '!': { tile: 'grass', prop: 'treasure_chest', blocks: true }, // a hidden treasure chest (decision #71; supabase treasure_chests)
    L: { tile: 'snow', prop: 'lore_stand', blocks: true }, // an explorer's notebook on its reading stand (decision #96; the stand's tile is in the book's content file)
    '@': { tile: 'grass', npc: 'mathematician', blocks: true }, // story chapter NPC by the jetty path (decision #68)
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
    '*': { tile: 'snow' },
    '=': { tile: 'stone' },
    s: { tile: 'sand' },
    '~': { tile: 'water', blocks: true },
    P: { tile: 'snow', prop: 'pine_snow', blocks: true },
    T: { tile: 'grass', prop: 'tree', blocks: true },
    R: { tile: 'grass', prop: 'rock', blocks: true },
    K: { tile: 'snow', prop: 'rock', blocks: true },
    b: { tile: 'grass', prop: 'bush', blocks: true },
    f: { tile: 'grass', prop: 'fence', blocks: true },
    I: { tile: 'stone', prop: 'pillar', blocks: true },
    D: { tile: 'grass', prop: 'sundial', blocks: true },
    Q: { tile: 'stone', prop: 'abacus_gate' }, // the arch you walk under; its posts stand on the q tiles
    q: { tile: 'stone', blocks: true },
    J: { tile: 'jetty' },
    B: { tile: 'sand', npc: 'boatman', blocks: true },
    A: { tile: 'stone', arrival: true, spawn: 'player' },
    X: { tile: 'stone', boss: 'abacus_titan', blocks: true },
    '7': { tile: 'grass', zone: 'cubelet' },
    '8': { tile: 'snow', zone: 'hexowl' },
    '9': { tile: 'grass', zone: 'pisnake' },
  },
  rows: [
    'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
    'P!........................................................!P',
    'P.....t..tt..t..t.t..............................oo..o.....P',
    'P.tt..t.........tttt.....................o......o.....oc.o.P',
    'P...t...tt...t.t.............a.............o...o.........o.P',
    'P........ttt.tt...tt.........................o.oo...oo.o...P',
    'P.tt..tt.....t.tt............k.....................o...o...P',
    'P...........tt..t.tt................................oo.o.o.P',
    'P...t......tt..tt.tt......n......l............o....o.....o.P',
    'P...t...t....7777777..........z.........o....c.........oo..P',
    'P.........ttt7777777.....................co....oo.o..c.....P',
    'P..t.....t...7777777............................o.....o..o.P',
    'P.t...tt....t7777777...............................ooo.....P',
    'P....t....tt.7777777.......................o......o......o.P',
    'P..........................................................P',
    'P..........................................................P',
    'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP.PPPPPPPPPPPP...............P',
    'P******P**PP**PP*PPK*PP*P****KP**P******P**P...............P',
    'P***P***********P**=======****K*****K******P..........v....P',
    'P*P*****K*******KP*===X===8888888888888K*PPP......v....v...P',
    'P*P***********P**P*=======8888888888888P***P..vv.vv..v.....P',
    'P****************K*=======8888888888888****P...............P',
    'P*******K***PP*****K**=***8888888888888**K*P.....v.........P',
    'P*KKP*PP*****P**P****qQq**8888888888888****P...v.....v.....P',
    'P***P***K**P***P******=====888888888888****P....v..........P',
    'P***K*********K**P*KL*=*P*8888888888888P***P...v...........P',
    'P***P*********P**K*P**=***8888888888888****P...............P',
    'P****P****K***K*K****K=*P*PK*P***P*KKP***P*P..v.v........v.P',
    'PPK****K*******P***P**=*P*KP*****KK******K*P...............P',
    'T...............T..T..=............b...T..TT........v...v..P',
    'T..99999999999999.T...===========R...T.....T.....v..v.v....P',
    'T..99999999999999..bTT....T..T..=..T..bT...T...............P',
    'Tb.99999999999999..........T...R=..........T...............P',
    'TR.99999999999999...T...........=.R..R.....T...............P',
    'T..99999999999999.....T.b..TT...=..bT.T.T.bT...............P',
    'T.R99999999999====...T.....b..T.=..........T...............P',
    'T..99999999999999....T.T........=.T.T.T....T...............P',
    'T..99999999999999..I..IT.I..I..I=.T......TTT...............P',
    'T..99999999999===================..........................P',
    'T..99999999999=99b.I..I..I..I..I...R....b..T...............P',
    'Tb.99999999999=99........T.....R.bT........T...............P',
    'TT.RT.........=.....T...RT...Rb....b..T....T...............P',
    'Tb...T..b...TT=.R...T.=====.T!...T.......T.T...............P',
    'T.....T.T.....=....T.b=b.ffffff.ffffffffb..T..888888888888.P',
    'TTR.T.T...T.b.=....D..=...7777777777777b.T.T..888888888888.P',
    'T..sssssssss..=Tb....T=...7777777777777....T..888888888888.P',
    'T.Ts~~~~~~~s.T=......R=TD.7777777777777.D.TT..888888888888.P',
    'TT.s~~~~~~~s..=.T.....=...7777777777777..T.T..888888888888.P',
    'T..s~~~~~~~sbb=========..b7777777777777b...T..888888888888.P',
    'TT.s~~~~~~~s.b........=...7777777777777....T..888888888888.P',
    'T..s~~~~~~~s....T.....=.b.7777777777777.b..T..888888888888.P',
    'T..s~~~~~~~s......R...=..T7777777777777.TR.T..888888888888.P',
    'T.bs~~~~~~~sR....TD...=.DT7777777777777....T..888888888888.P',
    'T.bsssssssssbR....bTTb=...7777777777777....T...............P',
    'T.......T.......R...T.=.@.7777777777777....TPPPPPPPPPPPPPPPP',
    'T............b.......b=......b.............T~~~~~~~~~~~~~~~~',
    'Tb......T.T........TsBAss...........R.bT..bT~~~~~~~~~~~~~~~~',
    'T...b.....b..R...b~~~~J~~~~bT..T......b....T~~~~~~~~~~~~~~~~',
    'T.T...............~~~~J~~~~..b.R...........T~~~~~~~~~~~~~~~~',
    'TTTTTTTTTTTTTTTTTT~~~~J~~~~TTTTTTTTTTTTTTTTT~~~~~~~~~~~~~~~~',
  ],
}
