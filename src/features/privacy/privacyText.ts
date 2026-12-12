// Plain-language privacy notice (decision #58). Every line must stay true of the code and database: check it when
// what the game stores changes. English and Malay only until a lawyer has checked it; other languages show English.

/** Where privacy requests go. Empty until the owner chooses an address: the page then says so. */
export const PRIVACY_CONTACT = ''
export const UPDATED = '2026-12-12'

export type Section = { title: string; items: string[] }
export type PrivacyText = { title: string; intro: string; updated: string; contactPlanned: string; contact: string; sections: Section[] }

const en: PrivacyText = {
  title: 'Privacy',
  intro:
    'EDUVENTURE is a learning game made in Malaysia. This page says, in plain words, what the game keeps about you and why. It is for the beta and will be checked again before the public launch.',
  updated: 'Last updated: 12 December 2026',
  contactPlanned: 'An address for privacy requests is being set up before the public launch.',
  contact: 'Privacy requests: {{contact}}',
  sections: [
    {
      title: 'What we keep about your account',
      items: [
        'Playing as a guest: no name, email or contact details, only a random account number.',
        'An account: your email address and password. Passwords are stored scrambled; nobody can read them.',
        'Your birth year (never the full date), so the rules for under 13, 13 to 17 and 18 and over apply.',
        "Under 13: a parent's or guardian's email address, given when the account is made.",
      ],
    },
    {
      title: 'What we keep while you play',
      items: [
        "Your hero: its name (under 13s pick from a safe list), look, level, XP, gold, items, pet and island.",
        'Learning: your school level, country, curriculum, grade, subjects and goals; your answers to questions and lessons; how well you know each topic; and the days and minutes you play, so a parent can set time limits; and your time zone, so days and streaks follow your local time.',
        'Friends and the arena: your friend code, your friends and friend requests, when you were last online, and your duel results, arena rating and weekly points.',
        'What you write or send: camp-board notes, messages to friends, reports about other players, players you block, and feedback.',
        'Messages to friends are deleted after 30 days. A reported message is kept with the report for moderators.',
        'Feedback also keeps the screen you were on, your device type and screen size, and the game version. It never keeps your name.',
        'How smoothly the 3D world runs on your device: frames a second, the graphics setting, whether it is a phone, tablet or computer, and whether you play on the web or in the Android app. It is kept only as totals that never name anyone.',
      ],
    },
    {
      title: 'What we never do',
      items: [
        'No adverts, no tracking or analytics tools, and we never sell or rent your data.',
        'We never use your location, camera or microphone. Language Hall voices are made by your own device.',
        'Under 13s cannot type messages to other players; they choose ready-made phrases instead.',
      ],
    },
    {
      title: 'Who can see it',
      items: [
        "Other players can see your hero's name and look, your camp-board notes, and, if you play in the arena, your name, title and weekly points on the leaderboard.",
        'Your friends see when you were last online. While you are in a party, its members see which island you are on; that is deleted when you leave the party. Anyone you give your island code to can visit your island, but cannot change it.',
        'A parent or guardian who links to your account sees your learning progress and play time, and can set limits.',
        "A teacher whose class you join sees your learning progress only, never your email or age.",
        'The people who run the game (admins and moderators), to fix problems and keep players safe. Feedback reaches them without your name, and the player numbers they see are totals that never name anyone.',
      ],
    },
    {
      title: 'Where it is stored',
      items: [
        'In a database run by Supabase in Tokyo, Japan. Everything travels encrypted (HTTPS).',
        'The game is served by GitHub Pages, and Code Academy loads its Python runner from jsDelivr. Like any website host, they see your IP address when files load; we send them nothing about you.',
        "When other players are near you, your hero's position and emotes pass through a Cloudflare server so you can see each other. They are not stored.",
        'Signing up, logging in, starting as a guest or asking for a new password may run a quick Cloudflare Turnstile check that you are a person. Cloudflare sees your IP address and browser details for that check; we only learn whether it passed.',
        'Settings such as sound, camera, graphics and language are saved only on your device.',
      ],
    },
    {
      title: 'How long we keep it, and your choices',
      items: [
        'We keep your data while your account exists. Deleting an account deletes everything linked to it; reports you made stay, without your name.',
        'You can change your hero, learning profile and settings at any time. You, or your parent, can ask to see, correct or delete your data.',
      ],
    },
  ],
}

const ms: PrivacyText = {
  title: 'Privasi',
  intro:
    'EDUVENTURE ialah permainan pembelajaran buatan Malaysia. Halaman ini menerangkan dengan bahasa mudah apa yang disimpan oleh permainan tentang anda dan sebabnya. Ia untuk versi beta dan akan disemak semula sebelum pelancaran awam.',
  updated: 'Kemas kini terakhir: 12 Disember 2026',
  contactPlanned: 'Alamat untuk permintaan privasi sedang disediakan sebelum pelancaran awam.',
  contact: 'Permintaan privasi: {{contact}}',
  sections: [
    {
      title: 'Apa yang kami simpan tentang akaun anda',
      items: [
        'Bermain sebagai tetamu: tiada nama, e-mel atau butiran hubungan, hanya nombor akaun rawak.',
        'Akaun: alamat e-mel dan kata laluan anda. Kata laluan disimpan dalam bentuk berkod; tiada sesiapa boleh membacanya.',
        'Tahun lahir anda (bukan tarikh penuh), supaya peraturan untuk bawah 13 tahun, 13 hingga 17 tahun dan 18 tahun ke atas dapat digunakan.',
        'Bawah 13 tahun: alamat e-mel ibu bapa atau penjaga, yang diberi semasa akaun dibuat.',
      ],
    },
    {
      title: 'Apa yang kami simpan semasa anda bermain',
      items: [
        'Wira anda: nama (pemain bawah 13 tahun memilih daripada senarai selamat), rupa, tahap, XP, emas, barang, haiwan peliharaan dan pulau.',
        'Pembelajaran: tahap persekolahan, negara, kurikulum, tahun, subjek dan matlamat anda; jawapan anda kepada soalan dan pelajaran; sejauh mana anda menguasai setiap topik; serta hari dan minit anda bermain, supaya ibu bapa boleh menetapkan had masa; dan zon waktu anda, supaya hari dan rentetan mengikut waktu tempatan anda.',
        'Kawan dan arena: kod kawan anda, kawan dan permintaan kawan anda, bila kali terakhir anda dalam talian, serta keputusan pertarungan, rating arena dan mata mingguan anda.',
        'Apa yang anda tulis atau hantar: nota papan kem, mesej kepada kawan, laporan tentang pemain lain, pemain yang anda sekat, dan maklum balas.',
        'Mesej kepada kawan dipadam selepas 30 hari. Mesej yang dilaporkan disimpan bersama laporannya untuk moderator.',
        'Maklum balas juga menyimpan skrin yang anda buka, jenis peranti dan saiz skrin, serta versi permainan. Ia tidak pernah menyimpan nama anda.',
        'Sejauh mana dunia 3D berjalan lancar pada peranti anda: bingkai sesaat, tetapan grafik, sama ada ia telefon, tablet atau komputer, dan sama ada anda bermain di web atau dalam aplikasi Android. Ia disimpan hanya sebagai jumlah yang tidak pernah menamakan sesiapa.',
      ],
    },
    {
      title: 'Apa yang kami tidak pernah buat',
      items: [
        'Tiada iklan, tiada alat penjejakan atau analitik, dan kami tidak pernah menjual atau menyewakan data anda.',
        'Kami tidak pernah menggunakan lokasi, kamera atau mikrofon anda. Suara di Dewan Bahasa dihasilkan oleh peranti anda sendiri.',
        'Pemain bawah 13 tahun tidak boleh menaip mesej kepada pemain lain; mereka memilih ayat sedia ada.',
      ],
    },
    {
      title: 'Siapa yang boleh melihatnya',
      items: [
        'Pemain lain boleh melihat nama dan rupa wira anda, nota papan kem anda, dan, jika anda bermain di arena, nama, pangkat dan mata mingguan anda di papan pendahulu.',
        'Kawan anda melihat bila kali terakhir anda dalam talian. Semasa anda dalam parti, ahlinya melihat pulau mana anda berada; ini dipadam apabila anda keluar daripada parti. Sesiapa yang anda beri kod pulau anda boleh melawat pulau anda, tetapi tidak boleh mengubahnya.',
        'Ibu bapa atau penjaga yang memautkan akaun anda melihat kemajuan pembelajaran dan masa bermain anda, dan boleh menetapkan had.',
        'Guru kelas yang anda sertai hanya melihat kemajuan pembelajaran anda, bukan e-mel atau umur anda.',
        'Pengendali permainan (pentadbir dan moderator), untuk membaiki masalah dan menjaga keselamatan pemain. Maklum balas sampai kepada mereka tanpa nama anda, dan angka pemain yang mereka lihat hanyalah jumlah yang tidak pernah menamakan sesiapa.',
      ],
    },
    {
      title: 'Di mana ia disimpan',
      items: [
        'Dalam pangkalan data yang dikendalikan oleh Supabase di Tokyo, Jepun. Semua data dihantar secara tersulit (HTTPS).',
        'Permainan ini disediakan oleh GitHub Pages, dan Akademi Kod memuatkan pelaksana Python daripada jsDelivr. Seperti mana-mana hos laman web, mereka melihat alamat IP anda semasa fail dimuatkan; kami tidak menghantar apa-apa tentang anda kepada mereka.',
        'Apabila pemain lain berada berhampiran anda, kedudukan dan emosi wira anda melalui pelayan Cloudflare supaya anda boleh melihat satu sama lain. Ia tidak disimpan.',
        'Mendaftar, log masuk, bermula sebagai tetamu atau meminta kata laluan baharu mungkin menjalankan semakan ringkas Cloudflare Turnstile bahawa anda manusia. Cloudflare melihat alamat IP dan butiran pelayar anda untuk semakan itu; kami hanya tahu sama ada ia lulus.',
        'Tetapan seperti bunyi, kamera, grafik dan bahasa disimpan hanya pada peranti anda.',
      ],
    },
    {
      title: 'Berapa lama kami menyimpannya, dan pilihan anda',
      items: [
        'Kami menyimpan data anda selagi akaun anda wujud. Memadam akaun akan memadam semua yang berkaitan dengannya; laporan yang anda buat kekal, tanpa nama anda.',
        'Anda boleh menukar wira, profil pembelajaran dan tetapan anda pada bila-bila masa. Anda, atau ibu bapa anda, boleh meminta untuk melihat, membetulkan atau memadam data anda.',
      ],
    },
  ],
}

export const privacyText = (lang: string): PrivacyText => (lang.startsWith('ms') ? ms : en)
