import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../components/ui'
import { useGame } from '../../game/store'
import { usePlace } from '../../game/placeStore'
import { useSession } from '../authentication/useSession'
import { bookName, findLoreBook, LoreError, loreKey, useLore } from './loreApi'
import { LoreReader } from './LoreReader'
import { markLoreSeen } from './LoreToast'

/** Read at a reading stand: the server records the find (page 1), then the island's notebook opens. */
export function LoreStandPanel() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id
  const req = useGame((s) => s.lore)
  const place = usePlace((s) => s.place)
  const lore = useLore(uid)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!req) return
    let live = true
    setError(null)
    // The reader shows page 1 right away: no "new page" notice for it.
    markLoreSeen([`${place}:1`])
    findLoreBook(place, req.x, req.y, i18n.language).then(
      (data) => live && queryClient.setQueryData(loreKey(uid, i18n.language), data),
      (e: unknown) => live && setError(e instanceof LoreError ? e.message : 'lore.errors.generic'),
    )
    return () => {
      live = false
    }
  }, [req, place, uid, i18n.language, queryClient])

  if (!req) return null
  const close = () => useGame.setState({ lore: null })
  const book = lore.data?.books.find((b) => b.place === place)
  const found = book?.found ? book : null
  return (
    <Modal open onClose={close} title={found ? bookName(found, t) : t('lore.notebooks')}>
      {error ? (
        <p role="alert" className="font-display text-wood-dark">{t(error)}</p>
      ) : found ? (
        <LoreReader key={found.id} book={found} />
      ) : (
        <p className="font-display">{t('common.loading')}</p>
      )}
    </Modal>
  )
}
