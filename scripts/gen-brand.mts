// Writes the EDUVENTURE brand files into site/public/branding from site/brand/art.ts (npm run gen:brand).
// SVGs for the logo, icons and mascot; PNGs of the icon and favicon, rendered by Chromium (Playwright).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { appIcon, fullLogo, GEM_COLOUR_NAMES, icon, ICON_NAMES, logoSymbol, mascot, MASCOT_MOODS, wordmark } from '../site/brand/art.ts'

const OUT = 'site/public/branding'
const font = (weight: number) => {
  const b64 = readFileSync(`node_modules/@fontsource/fredoka/files/fredoka-latin-${weight}-normal.woff2`).toString('base64')
  return `@font-face{font-family:Fredoka;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2')}`
}
// Standalone files embed Fredoka (an SVG shown as an image can't load the page's fonts).
const FONT = font(700) + font(600)

const files: Record<string, string> = {
  'logo/eduventure-logo.svg': fullLogo({ font: FONT }),
  'logo/eduventure-logo-mono-dark.svg': fullLogo({ font: FONT, mono: '#0b2a6b' }),
  'logo/eduventure-logo-mono-light.svg': fullLogo({ font: FONT, mono: '#ffffff' }),
  'logo/eduventure-wordmark.svg': wordmark({ font: FONT }),
  'logo/eduventure-symbol.svg': logoSymbol(),
  'logo/eduventure-symbol-mono.svg': logoSymbol({ mono: '#0b2a6b' }),
  'app-icon/eduventure-app-icon.svg': appIcon(),
  'favicon/favicon.svg': appIcon(),
}
for (const name of ICON_NAMES) if (name !== 'gem') files[`icons/${name}.svg`] = icon(name)
for (const c of GEM_COLOUR_NAMES) files[`icons/gem-${c}.svg`] = icon('gem', { gem: c })
for (const m of MASCOT_MOODS) files[`mascot/mascot-${m}.svg`] = mascot(m)

for (const [path, content] of Object.entries(files)) {
  mkdirSync(`${OUT}/${path.split('/')[0]}`, { recursive: true })
  writeFileSync(`${OUT}/${path}`, content + '\n')
}

// PNGs where SVG isn't accepted: the 180 px home-screen icon, a 32 px favicon and a 512 px app icon.
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [path, size] of [['favicon/favicon-32.png', 32], ['favicon/apple-touch-icon.png', 180], ['app-icon/eduventure-app-icon-512.png', 512]] as const) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0;background:transparent">${appIcon().replace('width="100" height="100"', `width="${size}" height="${size}"`)}</body></html>`)
  await page.screenshot({ path: `${OUT}/${path}`, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
}
await browser.close()
console.log(`wrote ${Object.keys(files).length} SVGs and 3 PNGs to ${OUT}`)
