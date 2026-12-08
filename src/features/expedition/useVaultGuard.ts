import { useEffect } from 'react'
import { setPlace } from '../../game/placeStore'
import type { PlaceId } from '../../game/places'
import type { Expedition } from './expeditionApi'

/**
 * The game remembers the last place, so a player can reload straight into the vault after it has closed to them (the
 * expedition ended, or a different account signed in). Once the expedition has loaded, anyone without all five
 * fragments is walked back to Greenhaven.
 */
export function useVaultGuard(place: PlaceId, expedition: Expedition | null | undefined, loaded: boolean) {
  const shut = loaded && place === 'treasure_vault' && !expedition?.complete
  useEffect(() => {
    if (shut) setPlace('greenhaven')
  }, [shut])
}
