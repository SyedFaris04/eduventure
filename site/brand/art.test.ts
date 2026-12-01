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
})
