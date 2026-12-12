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

// Videos 5–10 (the owner's second brief, Dec 2026): Malay voice-over, music and on-screen text. The headlines are
// the brief's lines in Malay; the small labels name what is really on screen (game terms from ms.json).
export const TT2 = {
  t5: {
    hook: 'DUNIA YANG PENUH *KEMUNGKINAN.*',
    discover: 'SETIAP SUDUT ADA SESUATU *UNTUK DITEMUI.*',
    welcome: 'SELAMAT DATANG KE *EDUVENTURE.*',
    tagWeather: 'CUACA SEBENAR DALAM PERMAINAN',
    tagFestival: 'HIASAN PERAYAAN DALAM PERMAINAN',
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
    steps: ['MENANG', 'NAIK TAHAP', 'PENCAPAIAN'],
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

// Videos 11–20 (the owner's third brief, Dec 2026): Malay voice-over, music and on-screen text. The headlines are the
// brief's lines in Malay; the labels name what is really on screen (game terms from ms.json). The brief's tagline
// "An Adventure Beyond the Classroom" is "Pengembaraan Melangkaui Bilik Darjah".
const FREE = 'MAIN PERCUMA DI WEB & ANDROID'
export const TT3 = {
  tagline: 'PENGEMBARAAN MELANGKAUI *BILIK DARJAH.*',
  t11: {
    hook: 'SETIAP PENGEMBARAAN HEBAT *BERMULA DI SUATU TEMPAT.*',
    world: 'DUNIA BAHARU *MENANTI ANDA.*',
    quest: 'TEROKA. BELAJAR. *SELESAIKAN MISI ANDA.*',
    story: 'KISAH ANDA *BARU BERMULA.*',
    steps: ['MISI PERTAMA · TOK ROWAN', 'MISI SELESAI'],
    end: ['PENGEMBARAAN MELANGKAUI BILIK DARJAH', 'MULAKAN PENGEMBARAAN ANDA HARI INI'] as [string, string],
  },
  t12: {
    hook: 'SETIAP PENGEMBARAAN BERMULA *DENGAN SEORANG PEMAIN.*',
    shared: 'TAPI PENGEMBARAAN TERBAIK *DIKONGSI BERSAMA.*',
    together: 'BERFIKIR BERSAMA. BELAJAR BERSAMA. *BERKEMBANG BERSAMA.*',
    team: 'KAWAN ANDA. PASUKAN ANDA. *PENGEMBARAAN ANDA.*',
    labels: { add: 'TAMBAH KAWAN DENGAN KOD', party: 'JEMPUTAN PARTI', boss: 'LAWAN BOS BERSAMA', four: '4 PEMAIN · 4 PERANTI' },
    end: ['PENGEMBARAAN LEBIH SERONOK BERSAMA', FREE] as [string, string],
  },
  t13: {
    hook: 'RASA ANDA *TAHU SEMUANYA?*',
    test: 'UJI *ILMU ANDA.*',
    counts: 'SETIAP JAWAPAN *PENTING.*',
    improve: 'CABAR DIRI ANDA. *TINGKATKAN KEMAHIRAN.*',
    labels: { duel: 'DUEL KAWAN · 3 NYAWA', first: 'JAWAPAN BETUL PERTAMA MENANG', arena: 'GELARAN DARIPADA RATING ELO', board: 'PAPAN PENDAHULU MINGGUAN' },
    end: ['SEJAUH MANA ILMU ANDA BOLEH MEMBAWA ANDA?', FREE] as [string, string],
  },
  t14: {
    hook: 'SETIAP PENGEMBARA *ADA KISAHNYA.*',
    express: 'TONJOLKAN *DIRI ANDA.*',
    yours: 'JADIKAN WATAK ANDA *MILIK ANDA.*',
    journey: 'IDENTITI ANDA. *PERJALANAN ANDA.*',
    labels: { body: 'BADAN & WARNA KULIT', hair: 'RAMBUT', outfit: 'PAKAIAN', gear: 'KELENGKAPAN', crown: 'GANJARAN MISI: MAHKOTA DAUN', free: 'SEMUA PILIHAN PERCUMA' },
    end: ['SIAPAKAH ANDA AKAN JADI?', FREE] as [string, string],
  },
  t15: {
    hook: 'BAGAIMANA JIKA BELAJAR *TERASA BERBALOI?*',
    think: 'FIKIR *BAIK-BAIK.*',
    progress: 'SETIAP CABARAN *MEMBAWA KEMAJUAN.*',
    forward: 'PELAJARI SESUATU YANG BAHARU. *TERUS MARA.*',
    labels: { reward: '+XP · +EMAS', unlock: 'NAIK TAHAP · BUKA KUNCI BAHARU', pet: 'HAIWAN PELIHARAAN MEMBESAR BERSAMA ANDA', topics: 'KEMAJUAN SETIAP TOPIK', wear: 'PAKAI GANJARAN ANDA' },
    end: ['JADIKAN SETIAP PELAJARAN BERMAKNA', FREE] as [string, string],
  },
  t16: {
    hook: 'DI SEBALIK SETIAP *SUDUT...*',
    discover: '...ADA SESUATU *UNTUK DITEMUI.*',
    possible: 'DUNIA YANG PENUH *KEMUNGKINAN.*',
    next: 'PENEMUAN SETERUSNYA *MENANTI ANDA.*',
    places: { kampung: 'KAMPUNG GREENHAVEN', maths: 'PERGUNUNGAN MATEMATIK', science: 'PULAU SAINS', language: 'KERAJAAN BAHASA', tech: 'BANDAR TEKNOLOGI' },
    end: ['TEROKA MELANGKAUI KEBIASAAN', FREE] as [string, string],
  },
  t17: {
    hook: 'BAGAIMANA JIKA BELAJAR *BOLEH LEBIH SERONOK?*',
    welcome: 'SELAMAT DATANG KE CARA BAHARU *MENEROKA ILMU.*',
    explore: 'BELAJAR *SAMBIL MENEROKA.*',
    subjects: 'TEMUI *PELBAGAI SUBJEK.*',
    further: 'ILMU MEMBAWA ANDA *LEBIH JAUH.*',
    where: 'DI MANA PEMBELAJARAN *BERTEMU PENGEMBARAAN.*',
    end: ['DI MANA PEMBELAJARAN BERTEMU PENGEMBARAAN', FREE] as [string, string],
  },
  t18: {
    hook: 'HARI BAHARU. *PENGEMBARAAN BAHARU.*',
    challenge: 'SAHUT CABARAN *BAHARU.*',
    daily: 'BELAJAR SEDIKIT *SETIAP HARI.*',
    steps: 'LANGKAH KECIL. *KEMAJUAN SEBENAR.*',
    labels: { missions: 'MISI HARI INI', rest: 'ADA HARI REHAT · TANPA TEKANAN' },
    end: ['PENGEMBARAAN ANDA MENANTI', FREE] as [string, string],
  },
  t19: {
    hook: 'SETIAP PENGEMBARA *BERBEZA.*',
    meet: 'KENALI *PEMAIN LAIN.*',
    help: 'KONGSI IDEA. *BANTU-MEMBANTU.*',
    respect: 'BERMAIN DENGAN HORMAT. *BELAJAR BERSAMA.*',
    one: 'SATU DUNIA. *PELBAGAI PENGEMBARAAN.*',
    labels: { looks: 'PILIH RUPA ANDA', chat: 'SEMBANG DENGAN KAWAN', party: 'PARTI · LAWAN BOS BERSAMA', safety: 'SEMBUNYIKAN · LAPORKAN' },
    end: ['SATU DUNIA. PELBAGAI PENGEMBARAAN.', FREE] as [string, string],
  },
  t20: {
    hook: 'BAGAIMANA JIKA BELAJAR *MENJADI PENGEMBARAAN?*',
    explore: 'TEROKA DUNIA *PENUH KEMUNGKINAN.*',
    discover: 'TEMUI ILMU *MELALUI PERMAINAN.*',
    build: 'CIPTA. MAJU. *CAPAI.*',
    share: 'KONGSI *PENGEMBARAAN INI.*',
    way: 'MAIN *CARA ANDA.*',
    labels: { desktop: 'KOMPUTER', phone: 'TELEFON' },
    end: ['TEROKA. BELAJAR. MAIN.', 'PENGEMBARAAN ANDA BERMULA DI SINI'] as [string, string],
  },
}
