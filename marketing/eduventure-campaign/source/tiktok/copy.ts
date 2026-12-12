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

// Videos 5–10 (the owner's second brief, Dec 2026): music and on-screen text only, no voice-over. The headlines are
// the brief's lines in Malay; the small labels name what is really on screen (game terms from ms.json).
export const TT2 = {
  t5: {
    hook: 'DUNIA YANG PENUH *KEMUNGKINAN.*',
    discover: 'SETIAP SUDUT ADA SESUATU *UNTUK DITEMUI.*',
    welcome: 'SELAMAT DATANG KE *EDUVENTURE.*',
    tagWeather: 'CUACA SEBENAR DALAM PERMAINAN',
    tagFestival: 'HIASAN PERAYAAN DALAM PERMAINAN',
    sunToRain: 'CERAH → HUJAN',
    weathers: ['KABUS', 'SALJI', 'PERCIKAN CAHAYA', 'KELOPAK BUNGA'],
    festivals: ['TAHUN BARU CINA', 'HARI RAYA', 'DEEPAVALI', 'MERDEKA'],
    end: ['DUNIA YANG HIDUP MENANTI ANDA', 'MAIN PERCUMA DI WEB & ANDROID'] as [string, string],
  },
  t6: {
    hook: 'PULAU ANDA. *PENGEMBARAAN ANDA.*',
    build: 'BINA. NAIK TARAF. *BERKEMBANG.*',
    create: 'CIPTA SESUATU *MILIK ANDA SENDIRI.*',
    steps: ['KUMPUL BAHAN', 'BUAT ALATAN', 'BELAYAR KE PULAU ANDA', 'BINA RUMAH', 'HIAS TAMAN', 'BINA KEM BALAK', 'NAIK TARAF'],
    items: '65 BARANG UNTUK DIBINA',
    end: ['BINA PULAU IMPIAN ANDA', 'MAIN PERCUMA DI WEB & ANDROID'] as [string, string],
  },
  t7: {
    hook: 'SATU *PENGEMBARAAN.*',
    ways: 'PELBAGAI CARA *UNTUK BERMAIN.*',
    anywhere: 'PENGEMBARAAN ANDA, KE MANA SAHAJA *ANDA PERGI.*',
    desktop: 'KOMPUTER · PAPAN KEKUNCI',
    stick: 'TELEFON · KAYU BEDIK',
    tap: 'TELEFON · KETIK UNTUK BERGERAK',
    end: ['MAIN DI WEB ATAU ANDROID', 'PERCUMA · TIADA IKLAN'] as [string, string],
  },
  t8: {
    hook: 'BELAJAR TAK SEMESTINYA *MEMBOSANKAN.*',
    explore: 'TEROKA *PELBAGAI SUBJEK.*',
    turn: 'JADIKAN ILMU SATU *PENGEMBARAAN.*',
    pick: 'PILIH SUBJEK ANDA',
    lessons: { japanese: 'BAHASA JEPUN', mandarin: 'BAHASA MANDARIN', arabic: 'BAHASA ARAB', python: 'PYTHON · KOD SEBENAR' },
    end: ['630 SOALAN · 25 SUBJEK', 'MAIN PERCUMA DI WEB & ANDROID'] as [string, string],
  },
  // What video 8's battle clips really asked (assets/recordings/tt-subjects.json).
  subjectLabels: { malay: 'BAHASA MELAYU', gk: 'PENGETAHUAN AM', maths: 'MATEMATIK', science: 'SAINS', english: 'BAHASA INGGERIS' },
  t9: {
    hook: 'SETIAP PERJALANAN *BERMULA DI SUATU TEMPAT.*',
    stronger: 'SETIAP CABARAN MENJADIKAN ANDA *LEBIH KUAT.*',
    story: 'KISAH ANDA. KEMAJUAN ANDA. *PENGEMBARAAN ANDA.*',
    steps: ['MISI PERTAMA', 'MENANG', 'GANJARAN: MAHKOTA DAUN', 'NAIK TAHAP', 'PENCAPAIAN'],
    end: ['MULAKAN KISAH ANDA HARI INI', 'MAIN PERCUMA DI WEB & ANDROID'] as [string, string],
  },
  t10: {
    idea: 'SETIAP DUNIA HEBAT BERMULA *DENGAN SATU IDEA.*',
    vision: 'DIBINA *DENGAN VISI.*',
    improved: 'DIPERBAIKI DALAM SETIAP *KEMAS KINI.*',
    join: 'JADILAH SEBAHAGIAN DARIPADA *PERJALANAN INI.*',
    try: 'CUBA EDUVENTURE DAN *KONGSI MAKLUM BALAS ANDA.*',
    started: 'BERMULA 16 NOV 2026',
    before: 'SEBELUM · 21 NOV 2026',
    after: 'KINI · 12 DIS 2026',
    end: ['CUBA & KONGSI MAKLUM BALAS ANDA', 'LAMAN UTAMA → HANTAR MAKLUM BALAS'] as [string, string],
  },
}
