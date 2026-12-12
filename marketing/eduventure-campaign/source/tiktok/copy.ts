// Every word on screen in the TikTok series (Dec 2026), in Malaysian Malay. *Stars* mark the gold words. Game terms
// follow the game's own Malay (src/i18n/locales/ms.json): Tahap, XP, Emas, Pulau, Penjaga. Numbers are the live
// game's (checked 12 Dec 2026: 630 published questions in 25 subjects). Website words are the live site's
// (site/copy.ts): "Main percuma", "Muat turun APK".

export const TT = {
  badge: 'AKSES AWAL · PERCUMA · WEB & ANDROID',
  tagReal: 'PERMAINAN SEBENAR',
  tagWorld: 'DUNIA PERMAINAN SEBENAR',
  tagTwo: 'PERMAINAN SEBENAR · 2 PERANTI',
  tagSite: 'LAMAN WEB SEBENAR',
  tagPhone: 'PERMAINAN SEBENAR · TELEFON',
  // The subjects the three battle clips really asked (assets/recordings/tt-subjects.json).
  subjects: ['SAINS', 'MATEMATIK', 'BAHASA INGGERIS'],
  t1: {
    hook: 'MACAM MANA KALAU BELAJAR JADI SATU *PENGEMBARAAN?*',
    welcome: 'SELAMAT DATANG KE *EDUVENTURE*',
    explore: 'TEROKA. BELAJAR. *TEMUI.*',
    next: 'PENGEMBARAAN SETERUSNYA *BERMULA DI SINI.*',
    end: ['IKUTI KAMI', 'DAN TEROKAI EDUVENTURE!'] as [string, string],
  },
  t2: {
    hook: 'SIAPA KATA BELAJAR ITU *MEMBOSANKAN?*',
    answer: 'JAWAB SOALAN. *UJI ILMU ANDA.*',
    reward: 'DAPAT GANJARAN. NAIK TAHAP. *TERUS MENEROKA.*',
    every: 'BELAJAR SESUATU YANG BAHARU *SETIAP PENGEMBARAAN.*',
    end: ['630 SOALAN · 25 SUBJEK', 'RASA DIRI HEBAT? CUBA EDUVENTURE!'] as [string, string],
  },
  t3: {
    hook: 'PENGEMBARAAN LEBIH SERONOK *BERSAMA!*',
    meet: 'JUMPA. HUBUNG. *TEROKA.*',
    coop: 'BEKERJASAMA. *BELAJAR BERSAMA.*',
    waiting: 'KAWAN ANDA *SEDANG MENUNGGU!*',
    end: ['TAG KAWAN ANDA', 'DAN MULAKAN PENGEMBARAAN BERSAMA!'] as [string, string],
  },
  t4: {
    hook: 'SEDIA UNTUK PENGEMBARAAN *SETERUSNYA?*',
    features: 'TEROKA. BELAJAR. *NAIK TAHAP.*',
    web: 'MAIN DI *WEB ATAU ANDROID.*',
    steps: ['Buka laman web', 'Tekan "Main percuma"', 'Mulakan pengembaraan!'],
    apk: 'ANDROID: *MUAT TURUN APK*',
    free: 'PERCUMA. TIADA IKLAN. *TIADA PEMBELIAN.*',
    end: ['MULAKAN PENGEMBARAAN ANDA HARI INI!', 'LAYARI LAMAN WEB KAMI'] as [string, string],
  },
}
