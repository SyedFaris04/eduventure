import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useGame } from '../../game/store'
import { FINISHER } from '../../world3d/finisher'

/**
 * The 2D half of the defeat cutscene (the 3D half is in World3D): cinema bars, the white flash on impact and the
 * VICTORY banner. It ends itself, or on a tap, and then the battle panel shows the rewards. The monster is also marked
 * defeated here, so it disappears even if the 3D world never drew a frame (no WebGL).
 */
export function FinisherOverlay() {
  const { t } = useTranslation()
  const fin = useGame((s) => s.finisher)
  const end = () =>
    useGame.setState((s) => (s.finisher ? { finisher: null, defeated: [...s.defeated, s.finisher.monsterId] } : {}))

  useEffect(() => {
    if (!fin) return
    const timer = setTimeout(end, FINISHER.duration)
    return () => clearTimeout(timer)
  }, [fin])

  if (!fin) return null
  const tag = fin.flawless ? t('battle.flawless') : (fin.combo ?? 0) >= 2 ? t('battle.inARow', { count: fin.combo }) : null
  return (
    <div role="status" aria-live="assertive" onPointerDown={end} className="finisher pointer-events-auto absolute inset-0 z-40 overflow-hidden">
      <div className="finisher-lines absolute inset-0" />
      <div className="finisher-bar top-0" />
      <div className="finisher-bar bottom-0" />
      <div className="finisher-freeze absolute inset-0" />
      <div className="finisher-flash absolute inset-0 bg-white" />
      <div className="finisher-banner absolute inset-x-0 top-[18%] flex flex-col items-center gap-1 text-center short:top-[14%]">
        <div className="finisher-sunburst" aria-hidden />
        <p className="finisher-word relative font-display text-7xl font-bold tracking-wide short:text-5xl">
          {t('battle.victory')}
        </p>
        <p className="finisher-sub relative rounded-full bg-ink/60 px-4 py-1 font-display text-lg font-semibold text-cream short:text-base">{t('battle.finisher', { name: fin.name })}</p>
        {tag && <p className="finisher-tag relative rounded-full border-2 border-wood-dark bg-gold px-4 py-0.5 font-display text-base font-bold text-ink short:text-sm">{tag}</p>}
      </div>
      <div className="absolute inset-x-0 top-0" aria-hidden>
        {CONFETTI.map((c, i) => (
          <span key={i} className="finisher-confetti" style={{ left: `${c.x}%`, background: c.colour, animationDelay: `${FINISHER.cheerAt + c.delay}ms`, ['--drift' as string]: `${c.drift}px` }} />
        ))}
      </div>
    </div>
  )
}

// Fixed, so the confetti falls the same way each time (and in tests).
const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  x: 4 + ((i * 37) % 92),
  delay: (i * 53) % 320,
  drift: ((i * 29) % 80) - 40,
  colour: ['#ffd54f', '#f48fb1', '#81d4fa', '#aed581', '#fff6c2'][i % 5],
}))
