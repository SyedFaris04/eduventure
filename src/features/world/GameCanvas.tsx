import type { Pet } from '../pet/petRules'
import { Component, lazy, Suspense, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'
import { Button } from '../../components/ui'
import type { Appearance } from '../character/appearance'
import { hasWebGL } from '../../world3d/webgl'
import { usePlace } from '../../game/placeStore'
import { placeMap } from '../../game/placeMaps'
import { useGame } from '../../game/store'
import { Travel } from './Travel'
import { useSession } from '../authentication/useSession'
import { useCamp, useRegrowing } from '../harvest/harvestApi'
import { useFestivals } from '../festival/festivalApi'
import { useMyChests } from '../treasure/treasureApi'
import { useBuildings } from '../production/productionApi'
import { readyToCollect } from '../../game/buildings'
import type { PlotLook } from '../../world3d/ProductionBuildings'
import { useIslandItems } from '../island/islandApi'
import { isPrivatePlace } from '../../game/places'
import { useExpedition } from '../expedition/expeditionApi'

// three.js and the models download only when the world opens.
const World3D = lazy(() => import('../../world3d/World3D'))

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 grid place-items-center p-6 text-center">{<div className="pointer-events-auto flex max-w-sm flex-col items-center gap-3 rounded-2xl border-[3px] border-wood bg-cream/95 p-5 font-semibold text-wood-dark">{children}</div>}</div>
}

/** The current place: its map downloads on demand (Suspense), then the 3D world shows it. */
function PlaceWorld({ hero, pet, returning }: { hero: Appearance; pet?: Pet | null; returning?: Record<string, number> }) {
  const travel = useGame((s) => s.travel)
  return travel ? <Travel hero={hero} to={travel.to} /> : <CurrentPlace hero={hero} pet={pet} returning={returning} />
}

function CurrentPlace({ hero, pet, returning }: { hero: Appearance; pet?: Pet | null; returning?: Record<string, number> }) {
  const place = usePlace((s) => s.place)
  const arriving = usePlace((s) => s.arriving)
  const map = use(placeMap(place))
  const uid = useSession().session?.user.id
  const regrowing = useRegrowing(uid, place).data
  const opened = useMyChests(uid, place).data
  const camp = useCamp(place, Boolean(uid)).data
  const built = useMemo(() => new Set<string>(camp?.filter((p) => p.built).map((p) => p.project)), [camp])
  const fest = useFestivals(uid).data
  // My island: the things this player has built there, or, when visiting a friend's island, theirs (read-only).
  const visiting = usePlace((s) => s.visiting)
  const own = useIslandItems(isPrivatePlace(place) && !visiting ? uid : undefined).data
  const island = visiting && isPrivatePlace(place) ? visiting.items : own
  // Its production plots (decision #76): this player's own, with a bubble when one is worth collecting, or the owner's.
  const mine = useBuildings(isPrivatePlace(place) && !visiting ? uid : undefined).data
  const plots = useMemo<PlotLook[]>(
    () => (visiting ? (visiting.buildings ?? []).map((b) => ({ ...b, ready: false })) : (mine?.list ?? []).map((b) => ({ id: b.id, level: b.level, ready: readyToCollect(b) }))),
    [visiting, mine],
  )
  const festivals = useMemo(() => fest?.festivals.map((f) => f.kind), [fest])
  // The vault door opens once the player holds all five map fragments (decision #94).
  const vaultDoor = Boolean(useExpedition(uid).data?.complete)
  // Coming back from the Code Academy: start where the player left, not at the jetty. The spot is cleared only
  // once the world has really appeared, because the map download can make React throw the first render away.
  const resumeAt = usePlace((s) => s.resumeAt)
  // Per place: walking out of the vault changes the place without remounting this component.
  useEffect(() => {
    if (usePlace.getState().resumeAt) usePlace.setState({ resumeAt: null })
  }, [place])
  return <World3D key={`${place}:${visiting?.code ?? ''}`} hero={hero} pet={pet} returning={returning?.[place] ?? 0} map={map} atArrival={arriving} startAt={resumeAt ?? undefined} regrowing={regrowing} opened={opened} built={built} festivals={festivals} island={island} plots={plots} vaultDoor={vaultDoor} />
}

/** The 3D world, or a clear message when this device can't show it or the download failed. */
export function GameCanvas({ hero, pet, returning }: { hero: Appearance; pet?: Pet | null; returning?: Record<string, number> }) {
  const { t } = useTranslation()
  const [attempt, setAttempt] = useState(0)
  const place = usePlace((s) => s.place)
  if (!hasWebGL())
    return (
      <Notice>
        <p>{t('world.noWebgl')}</p>
      </Notice>
    )
  return (
    <div role="application" aria-label={t('world.canvasLabel', { place: t(`regions.${place}.name`) })} className="absolute inset-0 touch-none">
      <Boundary
        key={attempt}
        fallback={
          <Notice>
            <p>{t('world.loadFailed')}</p>
            <Button
              onClick={() =>
                // A failed download stays cached by the loader; clear it so the retry really fetches again.
                void import('../../world3d/World3D')
                  .then((m) => (m as { clearWorldCache?: () => void }).clearWorldCache?.())
                  .catch(() => undefined)
                  .finally(() => setAttempt((a) => a + 1))
              }
            >
              <RefreshCw size={18} aria-hidden /> {t('world.retry')}
            </Button>
          </Notice>
        }
      >
        <Suspense fallback={null}>
          <PlaceWorld hero={hero} pet={pet} returning={returning} />
        </Suspense>
      </Boundary>
    </div>
  )
}
