import { lazy, Suspense, useState } from 'react'
import { can3D, useInView } from './useInView'
import { Fallback } from './ErrorBoundary'
import { asset } from './ui'

const NightIsland = lazy(() => import('./three/NightIsland'))
// ?still draws the scene without movement, for taking the still picture (scripts/site-images.mjs).
const stillMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('still')
// Phones get the still picture: four animated heroes are too much for a low-end Android phone (decision #80).
const wideScreen = () => window.matchMedia?.('(min-width: 768px)').matches ?? true

/** The game's heroes on a floating island at night; a still picture of it on phones, without WebGL, or with reduced motion. */
export function Hero3D({ label }: { label: string }) {
  const { ref, near, visible } = useInView<HTMLDivElement>()
  const [three] = useState(() => stillMode || (can3D() && wideScreen()))
  const picture = <img src={asset('hero-night.jpg')} alt="" width={900} height={760} className="h-full w-full object-contain" />
  return (
    <div ref={ref} role="img" aria-label={label} data-testid="hero-scene" className="scene-3d relative aspect-[9/7.6] w-full">
      {three && near ? (
        <Fallback still={picture}>
          <Suspense fallback={picture}>
            <NightIsland active={visible} still={stillMode} />
          </Suspense>
        </Fallback>
      ) : (
        picture
      )}
    </div>
  )
}
