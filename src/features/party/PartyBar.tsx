import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Users } from 'lucide-react'
import { useSession } from '../authentication/useSession'
import { useMyParty } from './partyApi'
import { PartyPanel } from './PartyPanel'

const LINE_SHOWN_MS = 5_000

/** The HUD chip for the player's party: opens the party panel; a new party line shows beside it for 5 seconds. */
export function PartyBar() {
  const { t } = useTranslation()
  const uid = useSession().session?.user.id
  const party = useMyParty(uid).data?.party
  const [open, setOpen] = useState(false)
  const latest = party?.lines[0]
  const [fresh, setFresh] = useState<string | null>(null)

  useEffect(() => {
    if (!latest) return
    const left = LINE_SHOWN_MS - (Date.now() - Date.parse(latest.at))
    if (left <= 0) return
    setFresh(latest.at)
    const id = setTimeout(() => setFresh(null), left)
    return () => clearTimeout(id)
  }, [latest])

  if (!party) return null
  return (
    <>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-grass-dark bg-cream/95 px-3 py-1 text-xs font-bold text-wood-dark"
        >
          <Users size={14} className="text-grass-dark" aria-hidden />
          <span>{t('party.open', { n: party.members.length })}</span>
        </button>
        {latest && fresh === latest.at && (
          <p role="status" className="max-w-48 truncate rounded-full bg-ink/70 px-2 py-0.5 text-xs font-semibold text-white">
            {t('party.said', { name: latest.name ?? t('friends.someone'), line: t(`party.line.${latest.line}`) })}
          </p>
        )}
      </div>
      {open && <PartyPanel party={party} onClose={() => setOpen(false)} />}
    </>
  )
}
