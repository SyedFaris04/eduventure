// Plain-language terms of use (decision #87). Every line must stay true of the game, like the privacy notice. English
// and Malay only until a lawyer has checked them; other languages show English.
import type { PrivacyText } from './privacyText'

const en: PrivacyText = {
  title: 'Terms of use',
  intro:
    'These are the rules for playing EDUVENTURE, in plain words. They are a draft for the beta: a lawyer will check them before the public launch.',
  updated: 'Last updated: 5 December 2026',
  contactPlanned: 'An address for questions about these terms is being set up before the public launch. Until then, use Send feedback in the game.',
  contact: 'Questions about these terms: {{contact}}',
  sections: [
    {
      title: 'Who can play',
      items: [
        'Anyone can play for free, as a guest or with an account.',
        'Give your real birth year. It decides which safety rules apply to you.',
        "Under 18: friends and friend chat need a parent's or guardian's approval. Under 13s also stay hidden from other players until a parent approves.",
      ],
    },
    {
      title: 'Playing fairly and kindly',
      items: [
        "Be kind. No bullying, rude words, or sharing anyone's personal details, such as phone numbers, addresses or social media.",
        "Don't cheat, use bots or try to break the game. If you find a problem, tell us with Send feedback.",
        'Moderators can hide notes and messages, and stop a player from joining other players, when these rules are broken.',
      ],
    },
    {
      title: 'Your hero, gold and items',
      items: [
        "Gold, items, pets and islands exist only in the game. They can't be bought, sold or swapped for real money, and there is nothing to buy.",
        'We may change prices, rewards and other parts of the game to keep it fair and fun.',
      ],
    },
    {
      title: 'Learning',
      items: [
        'Every question and lesson is checked by a person before players see it. If you spot a mistake, tell us with Send feedback.',
        'EDUVENTURE helps you practise. It does not replace your teachers or your school.',
        'Questions written for EDUVENTURE are shared under the Creative Commons CC BY 4.0 licence.',
      ],
    },
    {
      title: 'The beta, and changes',
      items: [
        'The game is in beta. It is free, it will change, and it may sometimes be unavailable.',
        'If these terms change, the date at the top of this page changes too. Your data is always handled as the Privacy page says.',
      ],
    },
  ],
}

const ms: PrivacyText = {
  title: 'Terma penggunaan',
  intro:
    'Ini ialah peraturan untuk bermain EDUVENTURE, dalam bahasa mudah. Ia ialah draf untuk versi beta: seorang peguam akan menyemaknya sebelum pelancaran awam.',
  updated: 'Kemas kini terakhir: 5 Disember 2026',
  contactPlanned: 'Alamat untuk soalan tentang terma ini sedang disediakan sebelum pelancaran awam. Sehingga itu, gunakan Hantar maklum balas dalam permainan.',
  contact: 'Soalan tentang terma ini: {{contact}}',
  sections: [
    {
      title: 'Siapa yang boleh bermain',
      items: [
        'Sesiapa sahaja boleh bermain secara percuma, sebagai tetamu atau dengan akaun.',
        'Berikan tahun lahir sebenar anda. Ia menentukan peraturan keselamatan yang digunakan untuk anda.',
        'Bawah 18 tahun: kawan dan sembang kawan memerlukan kelulusan ibu bapa atau penjaga. Pemain bawah 13 tahun juga tidak kelihatan kepada pemain lain sehingga ibu bapa meluluskannya.',
      ],
    },
    {
      title: 'Bermain secara adil dan baik',
      items: [
        'Bersikap baik. Jangan membuli, menggunakan kata-kata kasar atau berkongsi butiran peribadi sesiapa, seperti nombor telefon, alamat atau media sosial.',
        'Jangan menipu, menggunakan bot atau cuba merosakkan permainan. Jika anda menemui masalah, beritahu kami melalui Hantar maklum balas.',
        'Moderator boleh menyembunyikan nota dan mesej, dan menghalang pemain daripada menyertai pemain lain, apabila peraturan ini dilanggar.',
      ],
    },
    {
      title: 'Wira, emas dan barang anda',
      items: [
        'Emas, barang, haiwan peliharaan dan pulau hanya wujud dalam permainan. Ia tidak boleh dibeli, dijual atau ditukar dengan wang sebenar, dan tiada apa-apa untuk dibeli.',
        'Kami mungkin mengubah harga, ganjaran dan bahagian lain permainan supaya ia kekal adil dan menyeronokkan.',
      ],
    },
    {
      title: 'Pembelajaran',
      items: [
        'Setiap soalan dan pelajaran disemak oleh seseorang sebelum pemain melihatnya. Jika anda menemui kesilapan, beritahu kami melalui Hantar maklum balas.',
        'EDUVENTURE membantu anda berlatih. Ia tidak menggantikan guru atau sekolah anda.',
        'Soalan yang ditulis untuk EDUVENTURE dikongsi di bawah lesen Creative Commons CC BY 4.0.',
      ],
    },
    {
      title: 'Versi beta, dan perubahan',
      items: [
        'Permainan ini dalam versi beta. Ia percuma, ia akan berubah, dan kadangkala ia mungkin tidak dapat digunakan.',
        'Jika terma ini berubah, tarikh di bahagian atas halaman ini turut berubah. Data anda sentiasa dikendalikan seperti yang dinyatakan di halaman Privasi.',
      ],
    },
  ],
}

export const termsText = (lang: string): PrivacyText => (lang.startsWith('ms') ? ms : en)
