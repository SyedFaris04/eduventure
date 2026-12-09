import type { MapSource } from '../map'

/**
 * Science Island (Hutan Borneo), 60 × 60: rainforest, mangrove swamp, a waterfall pool under the cliff and
 * Raja Rafflesia's clearing in the north-east. Monsters here ask science-family questions (server: public.islands).
 */
export const SCIENCE_ISLAND: MapSource = {
  id: 'science_island',
  theme: 'rainforest',
  monsters: { hornbill: 6, tapir: 5, pangolin: 5 },
  // First match wins where areas overlap.
  areas: [
    { name: 'Kem Sains', x0: 24, y0: 3, x1: 35, y1: 11 },
    { name: 'Hutan Sains', x0: 1, y0: 1, x1: 20, y1: 15 },
    { name: 'Lereng Batu', x0: 38, y0: 1, x1: 58, y1: 15 },
    { name: 'Padang Herba', x0: 45, y0: 16, x1: 58, y1: 53 },
    { name: 'Air Terjun Langkawi', x0: 15, y0: 17, x1: 28, y1: 25 },
    { name: 'Pekan Kuching', x0: 13, y0: 49, x1: 29, y1: 59 },
    { name: 'Paya Bakau', x0: 28, y0: 33, x1: 42, y1: 54 },
    { name: 'Hutan Borneo', x0: 0, y0: 16, x1: 43, y1: 59 },
  ],
  legend: {
    '!': { tile: 'grass', prop: 'treasure_chest', blocks: true }, // a hidden treasure chest (decision #71; supabase treasure_chests)
    L: { tile: 'grass', prop: 'lore_stand', blocks: true }, // an explorer's notebook on its reading stand (decision #96; the stand's tile is in the book's content file)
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
    '-': { tile: 'mud' },
    s: { tile: 'sand' },
    '~': { tile: 'water', blocks: true },
    T: { tile: 'grass', prop: 'tree', blocks: true },
    b: { tile: 'grass', prop: 'bush', blocks: true },
    R: { tile: 'grass', prop: 'rock', blocks: true },
    F: { tile: 'grass', prop: 'fern', blocks: true },
    M: { tile: 'grass', prop: 'mushroom', blocks: true },
    G: { tile: 'sand', prop: 'mangrove', blocks: true },
    J: { tile: 'jetty' },
    B: { tile: 'sand', npc: 'boatman', blocks: true },
    A: { tile: 'mud', arrival: true, spawn: 'player' },
    X: { tile: 'flowers', boss: 'raja_rafflesia', blocks: true },
    D: { tile: 'flowers', npc: 'scientist', blocks: true }, // Dr. Aisyah's research station by the town path (story chapter two)
    '4': { tile: 'grass', zone: 'hornbill' },
    '5': { tile: 'grass', zone: 'tapir' },
    '6': { tile: 'grass', zone: 'pangolin' },
  },
  rows: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'T..........................................................T',
    'T.........t..,..t..t......................oo.....oo.....o..T',
    'T.,t...ttt.t...tt.t.,..................o.................o.T',
    'T..tt...!tt..t..t.tt.........a..........c.o.......o........T',
    'T..t...tt.tt.t.t............................oo......o......T',
    'T..t....t.t.,,.t...........L.k............,.o..........o...T',
    'T..ttt...,..t..tt.tt....................o..o.....,.........T',
    'T..........ttt...,.t......n......l......o..................T',
    'T.....t.t..t.4444444..........z............,c.....oc.......T',
    'T.t....t...t,4444444....................o.........,,.......T',
    'T..tttt......4444444...........................coo.ooo.o...T',
    'T...t.t,.....4444444......................oo.....o......o..T',
    'T..t.........4444444......................oo..o........o...T',
    'T...,......................................,...............T',
    'T.....,......................,...........,.............,...T',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT.TTTTTTTTTTTTT...............T',
    'T.............bRRRRRRRRRRRRRRF.......R.TsGsT,..............T',
    'T.bR..T.MT....F.RRRRRRRRRRRRF..T..TF....sGsT...v......v....T',
    'TTF66666666666T..s~~~~~~~~s....,,,,,,,..sssT...v...........T',
    'T.M66666666666bFRs~~~~~~~~s...R,,,,,,,.TsGsT..,,.....,.....T',
    'T..66666666666T..s~~~~~~~~s...F,,,,,,,bFsssT...v...........T',
    'T.T66666666666F..s~~~~~~~~s..R.,,,X,,,.bsGsT......v.....v..T',
    'T..66666666666T..s~~~~~~~~s....,,,-b,F.bsssT....v..........T',
    'T..66666666666.T.s~~~~~~~~s....,,,-,,,..sssT.....,...v.....T',
    'T..66666666666F..ssssssssssTRRM,,b-,F,..sGsT...,...........T',
    'TT.66666---------------------------.....sGsT......,........T',
    'T..66666-66666.....M.-.F...T...MT.T.....sssT....v........v.T',
    'T.M66666-66666....FF.-...F..R.Tbb..b....sGsT......v....v...T',
    'T..66666-66666b..T..T-...b..MTT.TTT....bsssT....v..v.v.....T',
    'T.T.....-......R...TT-...Tb.......bTF...sGsT........v......T',
    'T.RT....-.....T......-.....FTF..F.......sGsT..........,.,..T',
    'T.....MT-F...FF......-.M...........F..bFsssT...............T',
    'T..444444444444RT...F-.b.T...MR.....M.RMsssT...............T',
    'TF.444444444444..M...-.F.T.MG..bG.GG.GGGsGsT...............T',
    'TF.444444444444T..bTF-..MRbTG.G..F.RT.GGsGsT...............T',
    'T..444444444444....T.-.......F555555555GsGsT..........,....T',
    'TT.444444444444....Fb-......Gb555555555.sssT.......,.......T',
    'T.b444444444444....M.-Fb.F.bG.555555555.sss..........,.....T',
    'TM.444444444444.M.R..-.T.....M555555555GsGsT......,...,....T',
    'TMT444---------------------------------GsGsT.....,.........T',
    'TT.444444444444-b.R.T-.......G555555555FsGsT...............T',
    'T..444444444444-.....-.......G555555555GsGsT...............T',
    'T..444444444444-..bb.-T..T..TG555555555GsssT..555555555555.T',
    'T.T444444444444-.F.TF-T.......555555555.sGsT..555555555555.T',
    'T..444444444444-.....-..RTT.G.555555555GsGsT..555555555555.T',
    'T..444444444444-T.T..-.F.T.RGG555555555.sGsT..555555555555.T',
    'Tb.MM.R.TF....b..RT.R-.F.R.FGG555555555FsGsT..555555555555.T',
    'T..T.F...FF..T.R.Mb..-F..TbF.G555555555.sssT..555555555555.T',
    'T...T.b.FF.TT.....T..-...F.R...FFGGG.FFGsGsT..555555555555.T',
    'T...R.T..bM...,Fb,,,,-,,,,,,,.bGTGF.....sssT..555555555555.T',
    'T.bM...b...Rb.,,,,,,,-,,D,,,,M.M.T....R.sGsT..555555555555.T',
    'T....T.M..MT..b,,,,F,-,,,b,,,.b...F.....sGsT..555555555555.T',
    'T.............,-------------,b.......R..sGsT.........,....!T',
    'T.bT..........,,F,,,,-,,,,,,,b...RM..bFFsGsTTTTTTTTTTTTTTTTT',
    'T!....T.F....F,,,,,,,-,,,,,,,..F...b.bT.sssT~~~~~~~~~~~~~~~~',
    'TsssssssssssssssssssBAsssssssssssssssssssssT~~~~~~~~~~~~~~~~',
    'TGGsGGGGGssGGGssGs~~~J~~~GGGGGsGsGsGGssssGGT~~~~~~~~~~~~~~~~',
    'Tsssssssssssssssss~~~J~~~ssssssssssssssssssT~~~~~~~~~~~~~~~~',
    'TTTTTTTTTTTTTTTTTT~~~J~~~TTTTTTTTTTTTTTTTTTT~~~~~~~~~~~~~~~~',
  ],
}
