import { useEffect } from 'react'
import { useLang } from './lang'
import { Nav } from './Nav'
import { Footer } from './Footer'
import { Hero } from './sections/Hero'
import { Stats } from './sections/Stats'
import { Features } from './sections/Features'
import { Worlds } from './sections/Worlds'
import { Gameplay } from './sections/Gameplay'
import { Learn } from './sections/Learn'
import { TryQuestion } from './sections/TryQuestion'
import { Progress } from './sections/Progress'
import { Community } from './sections/Community'
import { Safety } from './sections/Safety'
import { DownloadSection } from './sections/Download'
import { FinalCta } from './sections/FinalCta'
import type { COPY } from './copy'

export type SiteCopy = (typeof COPY)['en']

/** The EDUVENTURE website (decision #80): one page that shows the game, opens it, and hands out the Android app. */
export function App() {
  const [lang, setLang, t] = useLang()
  useEffect(() => {
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description)
  }, [t])
  return (
    <div id="top" className="sky relative min-h-dvh overflow-x-clip">
      <div aria-hidden className="stars pointer-events-none absolute inset-0 opacity-70" />
      <Nav t={t} lang={lang} setLang={setLang} />
      <main className="relative">
        <Hero t={t} />
        <Stats t={t} />
        <Features t={t} />
        <Worlds t={t} />
        <Gameplay t={t} />
        <Learn t={t} />
        <TryQuestion t={t} lang={lang} />
        <Progress t={t} />
        <Community t={t} />
        <Safety t={t} />
        <DownloadSection t={t} />
        <FinalCta t={t} />
      </main>
      <Footer t={t} />
    </div>
  )
}
