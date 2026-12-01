// The EDUVENTURE brand drawings, as SVG strings: the logo, the icon set and the mascot (decision #80).
// One source for both the website (inline) and the standalone files in site/public/branding (npm run gen:brand).
// No imports, so `node --experimental-strip-types` can load this file.

/** The brand's colours (the website's tokens use the same values). */
export const BRAND = {
  night: '#0a1640',
  navy: '#0b2a6b',
  blue: '#2f6bff',
  cyan: '#3ee6ff',
  violet: '#9b5cff',
  gold: '#ffc83d',
  goldLight: '#fff3a3',
  orange: '#f08a1c',
  emerald: '#2fd38a',
  pink: '#ff5fa8',
  ink: '#1b1033',
}

const svg = (w: number, h: number, body: string, title: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title>${body}</svg>`

/* ---------------------------------------------------------------- logo */

/** The compass-star symbol with a knowledge crystal at its heart. Square, 0 0 100 100. */
function symbolBody(id: string, mono?: string) {
  const gold = mono ?? `url(#${id}g)`
  const dark = mono ? 'none' : BRAND.navy
  const defs = mono
    ? ''
    : `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BRAND.goldLight}"/><stop offset=".55" stop-color="${BRAND.gold}"/><stop offset="1" stop-color="${BRAND.orange}"/></linearGradient>` +
      `<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9f7ff"/><stop offset=".5" stop-color="${BRAND.cyan}"/><stop offset="1" stop-color="${BRAND.blue}"/></linearGradient></defs>`
  const star = (r: number, rot: number) =>
    `<path transform="rotate(${rot} 50 50)" d="M50 ${50 - r} L57 43 L${50 + r} 50 L57 57 L50 ${50 + r} L43 57 L${50 - r} 50 L43 43 Z"/>`
  return (
    defs +
    `<circle cx="50" cy="50" r="36" fill="none" stroke="${gold}" stroke-width="5"/>` +
    `<circle cx="50" cy="50" r="36" fill="none" stroke="${dark}" stroke-width="1.5" opacity=".6"/>` +
    `<g fill="${gold}" stroke="${dark}" stroke-width="2" stroke-linejoin="round">${star(30, 45)}${star(46, 0)}</g>` +
    `<path d="M50 34 L60 46 L50 66 L40 46 Z" fill="${mono ?? `url(#${id}c)`}" stroke="${dark === 'none' ? mono : BRAND.navy}" stroke-width="2" stroke-linejoin="round"/>` +
    (mono ? '' : `<path d="M50 34 L54 46 L50 66 Z" fill="#fff" opacity=".45"/>`)
  )
}

export const logoSymbol = (opts: { mono?: string } = {}) => svg(100, 100, symbolBody('s', opts.mono), 'EDUVENTURE')

/** `font` is an @font-face rule (the standalone files embed Fredoka; the website already loads it). */
function wordmarkBody(font: string, mono?: string) {
  const fill = mono ?? 'url(#wg)'
  const defs = mono
    ? ''
    : `<defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BRAND.goldLight}"/><stop offset=".5" stop-color="${BRAND.gold}"/><stop offset="1" stop-color="${BRAND.orange}"/></linearGradient>` +
      `<filter id="wglow" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="${BRAND.cyan}" flood-opacity=".45"/></filter></defs>`
  return (
    (font ? `<style>${font}</style>` : '') +
    defs +
    `<text x="250" y="78" text-anchor="middle" textLength="470" lengthAdjust="spacingAndGlyphs" font-family="Fredoka, 'Arial Rounded MT Bold', sans-serif" font-weight="700" font-size="80"` +
    ` fill="${fill}" stroke="${mono ? 'none' : BRAND.navy}" stroke-width="12" stroke-linejoin="round" paint-order="stroke"${mono ? '' : ' filter="url(#wglow)"'}>EDUVENTURE</text>`
  )
}

export const wordmark = (opts: { font?: string; mono?: string } = {}) => svg(500, 100, wordmarkBody(opts.font ?? '', opts.mono), 'EDUVENTURE')

/** The full logo: the symbol, the wordmark, and the "Learn by Playing" ribbon. */
export function fullLogo(opts: { font?: string; mono?: string; tagline?: string } = {}) {
  const tagline = opts.tagline ?? 'Learn by Playing'
  const ribbon = opts.mono
    ? `<text x="422" y="150" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="30" fill="${opts.mono}">${tagline}</text>`
    : `<path d="M262 118 H582 L567 136 L582 154 H262 L277 136 Z" fill="${BRAND.blue}" stroke="${BRAND.navy}" stroke-width="4" stroke-linejoin="round"/>` +
      `<text x="422" y="146" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="27" fill="#fff">${tagline}</text>` +
      `<path d="M290 136 l4 -9 l4 9 l-4 9 z M554 136 l4 -9 l4 9 l-4 9 z" fill="${BRAND.gold}"/>`
  return svg(
    680,
    170,
    `<g transform="translate(4 10) scale(1.5)">${symbolBody('l', opts.mono)}</g>` +
      `<g transform="translate(172 4)">${wordmarkBody(opts.font ?? '', opts.mono)}</g>` +
      ribbon,
    'EDUVENTURE: Learn by Playing',
  )
}

/** The app icon and favicon: the symbol on a night-sky tile (it stays readable at 16 px). */
export const appIcon = () =>
  svg(
    100,
    100,
    `<defs><radialGradient id="bg" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#3550c8"/><stop offset=".6" stop-color="${BRAND.night}"/><stop offset="1" stop-color="#050b24"/></radialGradient></defs>` +
      `<rect width="100" height="100" rx="22" fill="url(#bg)"/><rect x="2.5" y="2.5" width="95" height="95" rx="20" fill="none" stroke="${BRAND.gold}" stroke-width="3"/>` +
      `<g transform="translate(6 6) scale(.88)">${symbolBody('a')}</g>`,
    'EDUVENTURE',
  )

/* ---------------------------------------------------------------- icons */

// Shared look: a dark outline, a gold rim, rich fills and a soft highlight, on a 64 × 64 grid.
const O = `stroke="${BRAND.ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`
const gradients =
  `<defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BRAND.goldLight}"/><stop offset=".55" stop-color="${BRAND.gold}"/><stop offset="1" stop-color="${BRAND.orange}"/></linearGradient>` +
  `<linearGradient id="ib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2ff"/><stop offset="1" stop-color="#2a4fd6"/></linearGradient>` +
  `<linearGradient id="iv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7b3ff"/><stop offset="1" stop-color="#6b2fd6"/></linearGradient>` +
  `<linearGradient id="ic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9fbff"/><stop offset=".5" stop-color="${BRAND.cyan}"/><stop offset="1" stop-color="${BRAND.blue}"/></linearGradient>` +
  `<linearGradient id="is" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9aa7c7"/></linearGradient></defs>`

const ICONS = {
  cap: `<path d="M12 44 L32 52 L52 44 L52 50 L32 58 L12 50 Z" fill="#e8dcc0" ${O}/><path d="M14 44 L32 51 L50 44" fill="none" stroke="#a8875a" stroke-width="2"/>` +
    `<path d="M32 10 L60 22 L32 34 L4 22 Z" fill="url(#ib)" ${O}/><path d="M18 28 V38 Q32 46 46 38 V28 L32 34 Z" fill="#1d3a9e" ${O}/>` +
    `<path d="M32 22 L52 26 V40" fill="none" stroke="url(#ig)" stroke-width="3"/><circle cx="52" cy="42" r="3.5" fill="url(#ig)" ${O}/>`,
  book: `<path d="M32 22 C24 17 14 17 6 20 V52 C14 49 24 49 32 54 C40 49 50 49 58 52 V20 C50 17 40 17 32 22 Z" fill="#fff6e3" ${O}/>` +
    `<path d="M32 22 V54" ${O}/><path d="M11 28 H25 M11 34 H25 M39 28 H53 M39 34 H53" stroke="#c9b48c" stroke-width="2"/>` +
    `<path d="M6 52 C14 49 24 49 32 54 C40 49 50 49 58 52 V56 C50 53 40 53 32 58 C24 53 14 53 6 56 Z" fill="url(#ig)" ${O}/>` +
    `<path d="M32 2 L39 11 L32 20 L25 11 Z" fill="url(#ic)" ${O}/><circle cx="32" cy="11" r="11" fill="${BRAND.cyan}" opacity=".18"/>`,
  trophy: `<path d="M20 8 H44 V24 C44 33 38 38 32 38 C26 38 20 33 20 24 Z" fill="url(#ig)" ${O}/>` +
    `<path d="M20 12 H10 C10 22 14 27 21 28 M44 12 H54 C54 22 50 27 43 28" fill="none" ${O}/>` +
    `<path d="M28 38 H36 L37 46 H27 Z" fill="url(#ig)" ${O}/><rect x="18" y="46" width="28" height="10" rx="3" fill="#7a4a1f" ${O}/>` +
    `<path d="M32 14 l2.6 5.3 l5.8 .8 l-4.2 4.1 l1 5.8 l-5.2 -2.7 l-5.2 2.7 l1 -5.8 l-4.2 -4.1 l5.8 -.8 Z" fill="#fff6c7" stroke="#c98213" stroke-width="1.2"/>`,
  shield: `<path d="M32 4 L54 12 V30 C54 44 44 54 32 60 C20 54 10 44 10 30 V12 Z" fill="url(#ig)" ${O}/>` +
    `<path d="M32 10 L48 16 V30 C48 41 41 49 32 54 C23 49 16 41 16 30 V16 Z" fill="url(#ib)" stroke="#173a9e" stroke-width="1.5"/>` +
    `<path d="M32 20 l3.5 7.2 l7.9 1.1 l-5.7 5.6 l1.4 7.8 l-7.1 -3.7 l-7.1 3.7 l1.4 -7.8 l-5.7 -5.6 l7.9 -1.1 Z" fill="url(#ig)" stroke="${BRAND.ink}" stroke-width="1.8" stroke-linejoin="round"/>`,
  paw: `<circle cx="32" cy="32" r="27" fill="url(#ig)" ${O}/><circle cx="32" cy="32" r="21" fill="#7a3d12" ${O}/>` +
    `<g fill="url(#ig)" stroke="${BRAND.ink}" stroke-width="1.8"><ellipse cx="32" cy="38" rx="9" ry="7.5"/><ellipse cx="21.5" cy="28" rx="3.6" ry="4.6"/><ellipse cx="28" cy="21.5" rx="3.6" ry="4.6"/><ellipse cx="36" cy="21.5" rx="3.6" ry="4.6"/><ellipse cx="42.5" cy="28" rx="3.6" ry="4.6"/></g>`,
  chest: `<path d="M8 28 C8 16 16 10 32 10 C48 10 56 16 56 28 Z" fill="url(#iv)" ${O}/><rect x="8" y="28" width="48" height="26" rx="3" fill="url(#iv)" ${O}/>` +
    `<path d="M20 11 V54 M44 11 V54" stroke="url(#ig)" stroke-width="5"/><path d="M8 28 H56" stroke="url(#ig)" stroke-width="5"/>` +
    `<rect x="26" y="24" width="12" height="14" rx="3" fill="url(#ig)" ${O}/><path d="M32 28 l3 4 l-3 4 l-3 -4 Z" fill="${BRAND.pink}"/>`,
  swords: `<g ${O}><path d="M50 6 L56 8 L58 14 L28 44 L20 36 Z" fill="url(#is)"/><path d="M14 6 L8 8 L6 14 L36 44 L44 36 Z" fill="url(#is)"/>` +
    `<path d="M16 34 L30 48" stroke-width="6" stroke="${BRAND.ink}"/><path d="M16 34 L30 48" stroke-width="3.5" stroke="${BRAND.gold}"/><path d="M48 34 L34 48" stroke-width="6" stroke="${BRAND.ink}"/><path d="M48 34 L34 48" stroke-width="3.5" stroke="${BRAND.gold}"/>` +
    `<path d="M22 46 L14 54" stroke-width="5"/><path d="M42 46 L50 54" stroke-width="5"/><circle cx="12" cy="56" r="4" fill="url(#ig)"/><circle cx="52" cy="56" r="4" fill="url(#ig)"/></g>`,
  island: `<path d="M8 34 C8 30 56 30 56 34 L44 52 C40 58 24 58 20 52 Z" fill="#8a5a3b" ${O}/><path d="M6 32 C6 26 58 26 58 32 C58 36 6 36 6 32 Z" fill="${BRAND.emerald}" ${O}/>` +
    `<path d="M20 30 V20 H38 V30" fill="#fff6e3" ${O}/><path d="M17 21 L29 12 L41 21 Z" fill="#e2574c" ${O}/><rect x="26" y="23" width="6" height="7" fill="#7a4a1f"/>` +
    `<path d="M46 30 V22" ${O}/><circle cx="46" cy="19" r="6" fill="#3fa34d" ${O}/>`,
  crystal: `<path d="M32 4 L44 20 L36 46 H28 L20 20 Z" fill="url(#iv)" ${O}/><path d="M32 4 L36 20 L32 46 L28 20 Z" fill="#fff" opacity=".35"/>` +
    `<path d="M14 40 L10 30 L18 34 Z M50 40 L54 30 L46 34 Z" fill="url(#ic)" stroke="${BRAND.ink}" stroke-width="1.8"/>` +
    `<path d="M12 46 H52 L46 58 H18 Z" fill="url(#ig)" ${O}/><path d="M22 46 L32 52 L42 46" fill="none" stroke="#c98213" stroke-width="2"/>`,
  compass: `<circle cx="32" cy="32" r="24" fill="none" stroke="url(#ig)" stroke-width="4"/>` +
    `<path d="M32 2 L38 26 L62 32 L38 38 L32 62 L26 38 L2 32 L26 26 Z" fill="url(#ig)" ${O}/><path d="M32 2 L38 26 L32 32 Z M62 32 L38 38 L32 32 Z M32 62 L26 38 L32 32 Z M2 32 L26 26 L32 32 Z" fill="#fff" opacity=".35"/>` +
    `<circle cx="32" cy="32" r="7" fill="url(#ib)" ${O}/>`,
} as const
export type IconName = keyof typeof ICONS | 'gem'
export const ICON_NAMES = [...(Object.keys(ICONS) as (keyof typeof ICONS)[]), 'gem'] as IconName[]

const GEM_COLOURS = { blue: ['#a8d4ff', '#2f6bff'], green: ['#b6ffd8', '#1fae63'], purple: ['#e0c4ff', '#7a35e6'], orange: ['#ffe0a3', '#f08a1c'], pink: ['#ffc4e1', '#e83e8c'] } as const
export type GemColour = keyof typeof GEM_COLOURS
export const GEM_COLOUR_NAMES = Object.keys(GEM_COLOURS) as GemColour[]
const gem = (c: GemColour) => {
  const [light, dark] = GEM_COLOURS[c]
  return (
    `<defs><linearGradient id="gm${c}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>` +
    `<path d="M20 8 H44 L56 22 L32 58 L8 22 Z" fill="url(#gm${c})" ${O}/><path d="M8 22 H56 M20 8 L26 22 L32 58 L38 22 L44 8" fill="none" stroke="${BRAND.ink}" stroke-width="1.6" opacity=".55"/>` +
    `<path d="M20 8 L26 22 H8 Z" fill="#fff" opacity=".45"/>`
  )
}

/** One icon as a 64 × 64 SVG. */
export function icon(name: IconName, opts: { gem?: GemColour; title?: string } = {}) {
  const body = name === 'gem' ? gem(opts.gem ?? 'blue') : gradients + ICONS[name]
  return svg(64, 64, body, opts.title ?? name)
}

/* ---------------------------------------------------------------- mascot */

export const MASCOT_MOODS = ['happy', 'excited', 'thinking', 'celebrating', 'encouraging'] as const
export type MascotMood = (typeof MASCOT_MOODS)[number]

/**
 * The blue dragon-cat, in one of five moods. 200 × 200. The same head, ears, horns and body every time;
 * only the eyes, mouth, arms and extras change, so it reads as one character.
 */
export function mascot(mood: MascotMood, title = 'EDUVENTURE mascot') {
  const line = (w = 4) => `stroke="#16205a" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
  const S = line()
  const defs =
    `<defs><radialGradient id="mb" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#bfe4ff"/><stop offset=".55" stop-color="#6fb6ff"/><stop offset="1" stop-color="#3a7ee6"/></radialGradient>` +
    `<linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BRAND.goldLight}"/><stop offset="1" stop-color="${BRAND.orange}"/></linearGradient></defs>`
  // Back: tail and spikes. Body: sitting, with a white belly.
  const back =
    `<path d="M140 168 C172 168 184 140 170 124 C182 146 160 158 140 152 Z" fill="url(#mb)" ${S}/>` +
    `<path d="M168 126 l10 -6 l-2 12 Z" fill="url(#mg)" ${S}/>`
  const body =
    `<path d="M58 186 C50 150 62 124 100 124 C138 124 150 150 142 186 Z" fill="url(#mb)" ${S}/>` +
    `<path d="M76 186 C72 160 82 142 100 142 C118 142 128 160 124 186 Z" fill="#f4fbff"/>` +
    `<ellipse cx="74" cy="188" rx="16" ry="8" fill="url(#mb)" ${S}/><ellipse cx="126" cy="188" rx="16" ry="8" fill="url(#mb)" ${S}/>`
  // Head: big and round, cat ears with pink insides, three golden horn-spikes, a white muzzle.
  const head =
    `<path d="M44 66 L40 18 L80 44 Z" fill="url(#mb)" ${S}/><path d="M50 56 L48 30 L70 46 Z" fill="#ff9fcf"/>` +
    `<path d="M156 66 L160 18 L120 44 Z" fill="url(#mb)" ${S}/><path d="M150 56 L152 30 L130 46 Z" fill="#ff9fcf"/>` +
    `<path d="M80 36 L86 6 L96 30 Z M94 30 L104 0 L112 30 Z M108 32 L120 6 L122 36 Z" fill="url(#mg)" ${S}/>` +
    `<ellipse cx="100" cy="80" rx="64" ry="56" fill="url(#mb)" ${S}/>` +
    `<ellipse cx="100" cy="104" rx="36" ry="24" fill="#f4fbff"/>` +
    `<ellipse cx="62" cy="98" rx="9" ry="5" fill="#ff9fcf" opacity=".7"/><ellipse cx="138" cy="98" rx="9" ry="5" fill="#ff9fcf" opacity=".7"/>`
  const openEye = (x: number) =>
    `<ellipse cx="${x}" cy="78" rx="14" ry="17" fill="#16205a"/><ellipse cx="${x}" cy="82" rx="10" ry="12" fill="#2f6bff"/>` +
    `<circle cx="${x - 5}" cy="71" r="5.5" fill="#fff"/><circle cx="${x + 5}" cy="86" r="2.5" fill="#fff"/>`
  const happyEye = (x: number) => `<path d="M${x - 12} 82 Q${x} 66 ${x + 12} 82" fill="none" ${line(5)}/>`
  const starEye = (x: number) =>
    `<path transform="translate(${x} 78)" d="M0 -15 L4.4 -5 L15 -4.6 L7 2.6 L9.3 13 L0 7.4 L-9.3 13 L-7 2.6 L-15 -4.6 L-4.4 -5 Z" fill="url(#mg)" stroke="#16205a" stroke-width="2.5" stroke-linejoin="round"/>`
  const lookUpEye = (x: number) =>
    `<ellipse cx="${x}" cy="78" rx="14" ry="17" fill="#16205a"/><ellipse cx="${x + 3}" cy="72" rx="9" ry="10" fill="#2f6bff"/><circle cx="${x + 1}" cy="67" r="5" fill="#fff"/>`
  const bigMouth =
    `<path d="M84 100 Q100 126 116 100 Z" fill="#7a1f3d" ${line(3)}/><path d="M92 112 Q100 120 108 112 Q100 108 92 112 Z" fill="#ff7aa8"/>` +
    `<path d="M88 101 l3 6 l3 -5 M106 102 l3 5 l3 -6" fill="#fff" stroke="#16205a" stroke-width="1.5"/>`
  // An arm is a rounded tube (outline, then fill) ending in a paw, so every pose matches.
  const arm = (d: string, paw: [number, number]) =>
    `<path d="${d}" fill="none" stroke="#16205a" stroke-width="20" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#5ea8f8" stroke-width="13" stroke-linecap="round"/>` +
    `<circle cx="${paw[0]}" cy="${paw[1]}" r="10" fill="#7fc0ff" ${line(3.5)}/>`
  const down = { left: arm('M68 146 Q56 158 60 170', [60, 172]), right: arm('M132 146 Q144 158 140 170', [140, 172]) }

  const moods: Record<MascotMood, string> = {
    happy: openEye(76) + openEye(124) + bigMouth + down.left + down.right,
    excited:
      starEye(76) + starEye(124) + bigMouth + arm('M68 146 Q48 146 46 128', [46, 124]) + arm('M132 146 Q152 146 154 128', [154, 124]) +
      `<g fill="url(#mg)"><path d="M28 40 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z"/><path d="M176 52 l2.4 5.6 l5.6 2.4 l-5.6 2.4 l-2.4 5.6 l-2.4 -5.6 l-5.6 -2.4 l5.6 -2.4 Z"/></g>`,
    thinking:
      lookUpEye(76) + lookUpEye(124) + `<path d="M94 106 H108" ${line(3.5)}/>` +
      down.left + arm('M132 146 Q140 132 126 122', [122, 120]) +
      `<g transform="translate(160 22)"><circle r="16" fill="#fff" ${line(3)}/><text y="7" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" fill="#2f6bff">?</text></g>` +
      `<circle cx="146" cy="44" r="4" fill="#fff" ${line(2)}/>`,
    celebrating:
      happyEye(76) + happyEye(124) + bigMouth + arm('M70 140 Q40 128 30 96', [28, 90]) + arm('M130 140 Q160 128 170 96', [172, 90]) +
      `<g><rect x="22" y="70" width="8" height="14" rx="2" fill="${BRAND.pink}" transform="rotate(-25 26 77)"/><rect x="170" y="80" width="8" height="14" rx="2" fill="${BRAND.emerald}" transform="rotate(30 174 87)"/>` +
      `<rect x="34" y="128" width="7" height="12" rx="2" fill="${BRAND.cyan}" transform="rotate(40 37 134)"/><rect x="164" y="132" width="7" height="12" rx="2" fill="${BRAND.gold}" transform="rotate(-35 167 138)"/>` +
      `<circle cx="30" cy="104" r="4" fill="${BRAND.gold}"/><circle cx="172" cy="112" r="4" fill="${BRAND.violet}"/></g>`,
    encouraging:
      openEye(76) + happyEye(124) + bigMouth + down.left + arm('M132 146 Q158 146 160 126', [160, 122]) +
      `<path d="M156 116 C154 104 160 98 166 102 C168 106 166 112 164 116" fill="#7fc0ff" ${line(3)}/>`,
  }
  return svg(200, 200, defs + back + body + head + moods[mood], title)
}
