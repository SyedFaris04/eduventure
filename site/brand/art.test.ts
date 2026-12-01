import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { appIcon, GEM_COLOUR_NAMES, icon, ICON_NAMES, logoSymbol, mascot, MASCOT_MOODS } from './art'

const OUT = 'site/public/branding'
const parse = (svg: string) => new DOMParser().parseFromString(svg, 'image/svg+xml')

describe('the brand drawings', () => {
  it('every drawing is valid SVG with a title (an invalid one shows as a broken image)', () => {
    const all = [logoSymbol(), appIcon(), ...ICON_NAMES.filter((n) => n !== 'gem').map((n) => icon(n)), ...GEM_COLOUR_NAMES.map((c) => icon('gem', { gem: c })), ...MASCOT_MOODS.map((m) => mascot(m))]
    for (const svg of all) {
      const doc = parse(svg)
      expect(doc.getElementsByTagName('parsererror')).toHaveLength(0)
      expect(doc.querySelector('title')?.textContent).toBeTruthy()
    }
  })

  it('the files in site/public/branding match the drawings (run npm run gen:brand after changing art.ts)', () => {
    expect(readFileSync(`${OUT}/logo/eduventure-symbol.svg`, 'utf8')).toBe(logoSymbol() + '\n')
    expect(readFileSync(`${OUT}/favicon/favicon.svg`, 'utf8')).toBe(appIcon() + '\n')
    for (const n of ICON_NAMES) if (n !== 'gem') expect(readFileSync(`${OUT}/icons/${n}.svg`, 'utf8')).toBe(icon(n) + '\n')
    for (const c of GEM_COLOUR_NAMES) expect(readFileSync(`${OUT}/icons/gem-${c}.svg`, 'utf8')).toBe(icon('gem', { gem: c }) + '\n')
    for (const m of MASCOT_MOODS) expect(readFileSync(`${OUT}/mascot/mascot-${m}.svg`, 'utf8')).toBe(mascot(m) + '\n')
  })

  it('the game uses the same favicon and symbol as the website', () => {
    for (const path of ['favicon/favicon.svg', 'favicon/favicon-32.png', 'favicon/apple-touch-icon.png', 'logo/eduventure-symbol.svg'])
      expect(readFileSync(`public/branding/${path}`).equals(readFileSync(`${OUT}/${path}`)), path).toBe(true)
    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain('%BASE_URL%branding/favicon/favicon.svg')
    expect(html).toContain('<title>EDUVENTURE</title>')
  })

  it('the Android app has the brand icon at every density and the splash at every size (decision #81)', () => {
    const res = 'android/app/src/main/res'
    const size = (f: string) => {
      const b = readFileSync(`${res}/${f}`)
      return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`
    }
    for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]] as const) {
      expect(size(`mipmap-${d}/ic_launcher_foreground.png`)).toBe(`${108 * k}x${108 * k}`)
      expect(size(`mipmap-${d}/ic_launcher.png`)).toBe(`${48 * k}x${48 * k}`)
      expect(size(`mipmap-${d}/ic_launcher_round.png`)).toBe(`${48 * k}x${48 * k}`)
    }
    for (const [d, w, h] of [['mdpi', 480, 320], ['hdpi', 800, 480], ['xhdpi', 1280, 720], ['xxhdpi', 1600, 960], ['xxxhdpi', 1920, 1280]] as const) {
      expect(size(`drawable-land-${d}/splash.png`)).toBe(`${w}x${h}`)
      expect(size(`drawable-port-${d}/splash.png`)).toBe(`${h}x${w}`)
    }
    expect(readFileSync(`${res}/values/ic_launcher_background.xml`, 'utf8')).toContain('#0A1640') // the night blue behind the symbol
  })
})
