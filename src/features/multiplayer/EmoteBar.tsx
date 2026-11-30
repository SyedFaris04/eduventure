import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Smile } from 'lucide-react'
import { EMOTE_ICON, EMOTES, useRoom, type Emote } from './useRoom'
import { useGame } from '../../game/store'

/**
 * Emotes only, no typing: a button that opens six emotes. Hidden when a parent turned emotes off. While the player
 * places it (Customise controls) it shows even offline. `up` and `align` open the list towards the middle of the
 * screen once the player has moved the button.
 */
export function EmoteBar({ onEmote, up = false, align }: { onEmote: (e: Emote) => void; up?: boolean; align?: 'left' | 'right' }) {
  const { t } = useTranslation()
  const can = useRoom((s) => s.canEmote && s.visible && s.status === 'online')
  const allowed = useRoom((s) => s.canEmote)
  const customising = useGame((s) => s.customising)
  const [open, setOpen] = useState(false)
  if (!can && !(customising && allowed && import.meta.env.VITE_ROOMS_URL)) return null
  return (
    // The list floats beside the button, so the bar is the button's size and a moved button never shifts. A moved
    // button opens towards the screen's middle on a physical side, whatever the language's direction.
    <div dir={align && 'ltr'} className="pointer-events-auto relative">
      <button type="button" aria-label={t('multiplayer.emotes')} aria-expanded={open && !customising} onClick={() => setOpen((o) => !o)} className="grid size-12 place-items-center rounded-full border-2 border-wood bg-cream text-wood-dark shadow">
        <Smile aria-hidden />
      </button>
      {open && !customising && (
        <ul className={`absolute grid w-max grid-cols-3 gap-1.5 rounded-2xl border-2 border-wood bg-cream/95 p-2 ${up ? 'bottom-full mb-2' : 'top-full mt-2'} ${align === 'left' ? 'start-0' : 'end-0'}`}>
          {EMOTES.map((e) => (
            <li key={e}>
              <button
                type="button"
                aria-label={t(`multiplayer.emote.${e}`)}
                title={t(`multiplayer.emote.${e}`)}
                onClick={() => {
                  onEmote(e)
                  setOpen(false)
                }}
                className="grid size-11 place-items-center rounded-xl bg-white text-2xl"
              >
                {EMOTE_ICON[e]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
