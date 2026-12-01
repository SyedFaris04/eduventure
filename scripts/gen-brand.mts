// Writes the EDUVENTURE brand files into site/public/branding from site/brand/art.ts (npm run gen:brand).
// SVGs for the logo, icons and mascot; PNGs of the icon and favicon, rendered by Chromium (Playwright); also the game's
// favicon (public/branding) and the Android launcher icons and splash screens.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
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

// Renders HTML to a PNG of exactly w × h (transparent where the HTML draws nothing).
const browser = await chromium.launch()
const page = await browser.newPage()
const fill = (svg: string) => svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"')
async function png(path: string, w: number, h: number, body: string) {
  mkdirSync(dirname(path), { recursive: true })
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:transparent">${body}</body></html>`)
  await page.screenshot({ path, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } })
}
const centred = (svg: string, share: number) => `<div style="display:grid;place-items:center;width:100%;height:100%"><div style="width:${share * 100}%;height:${share * 100}%">${fill(svg)}</div></div>`

// The website's PNGs where SVG isn't accepted: the 180 px home-screen icon, a 32 px favicon and a 512 px app icon.
for (const [path, size] of [['favicon/favicon-32.png', 32], ['favicon/apple-touch-icon.png', 180], ['app-icon/eduventure-app-icon-512.png', 512]] as const) await png(`${OUT}/${path}`, size, size, fill(appIcon()))

// The game (served from public/, decision #81): its favicon and the symbol beside its name.
for (const path of ['favicon/favicon.svg', 'favicon/favicon-32.png', 'favicon/apple-touch-icon.png', 'logo/eduventure-symbol.svg']) {
  mkdirSync(dirname(`public/branding/${path}`), { recursive: true })
  copyFileSync(`${OUT}/${path}`, `public/branding/${path}`)
}

// The Android app: the launcher icon at every density, and the splash at every size and orientation it already has.
const RES = 'android/app/src/main/res'
const NIGHT = 'radial-gradient(circle at 50% 35%, #3550c8, #0a1640 60%, #050b24)'
const DENSITY = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 } as const
for (const [d, k] of Object.entries(DENSITY)) {
  // Adaptive icon (Android 8+): the symbol inside the 66 dp safe circle of a 108 dp layer; the night blue is the background colour.
  await png(`${RES}/mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k, centred(logoSymbol(), 0.56))
  // Older launchers: the square tile, and a round one.
  await png(`${RES}/mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k, fill(appIcon()))
  await png(`${RES}/mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k, `<div style="width:100%;height:100%;border-radius:50%;background:${NIGHT};box-shadow:inset 0 0 0 ${2 * k}px #ffc83d">${centred(logoSymbol(), 0.78)}</div>`)
}
writeFileSync(`${RES}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0A1640</color>\n</resources>\n')
const SPLASH = { mdpi: [480, 320], hdpi: [800, 480], xhdpi: [1280, 720], xxhdpi: [1600, 960], xxxhdpi: [1920, 1280] } as const
const splash = (w: number, h: number) => {
  const width = Math.min(w * (w > h ? 0.55 : 0.82), 1100)
  return `<div style="display:grid;place-items:center;width:100%;height:100%;background:${NIGHT}"><div style="width:${width}px">${fullLogo({ font: FONT }).replace(/width="\d+" height="\d+"/, 'width="100%"')}</div></div>`
}
for (const [d, [w, h]] of Object.entries(SPLASH)) {
  await png(`${RES}/drawable-land-${d}/splash.png`, w, h, splash(w, h))
  await png(`${RES}/drawable-port-${d}/splash.png`, h, w, splash(h, w))
}
await png(`${RES}/drawable/splash.png`, 480, 320, splash(480, 320))
await browser.close()
console.log(`wrote ${Object.keys(files).length} SVGs and 3 PNGs to ${OUT}, the game's favicon and symbol, and the Android icons and splashes`)
