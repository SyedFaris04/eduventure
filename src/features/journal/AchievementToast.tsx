import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { create } from 'zustand'
import { Award, X } from 'lucide-react'
import { playSfx } from '../../audio/engine'

/** Achievements just earned, waiting to be celebrated one at a time. */
export const useAchievementStore = create<{ queue: string[] }>(() => ({ queue: [] }))
export const celebrate = (ids: string[]) => useAchievementStore.setState((s) => ({ queue: [...s.queue, ...ids.filter((id) => !s.queue.includes(id))] }))

const next = () => useAchievementStore.setState((s) => ({ queue: s.queue.slice(1) }))

/** "Achievement unlocked!": a card that pops in, then moves on by itself after a few seconds or when closed. */
export function AchievementToast() {
  const { t } = useTranslation()
  const id = useAchievementStore((s) => s.queue[0])

  useEffect(() => {
    if (!id) return
    playSfx('victory')
    const timer = setTimeout(next, 5000)
    return () => clearTimeout(timer)
  }, [id])

  if (!id) return null
  return (
    <div className="pointer-events-auto fixed inset-x-0 top-16 z-40 mx-auto w-[min(22rem,90vw)] short:top-12">
      <div role="status" className="achievement-pop flex items-center gap-3 rounded-2xl border-[3px] border-wood-dark bg-gradient-to-b from-[#fff4c2] to-gold p-3 shadow-[0_6px_0_var(--color-wood-dark),0_12px_24px_rgb(0_0_0/0.25)] short:p-2">
        <Award size={34} className="shrink-0 text-wood-dark short:size-7" aria-hidden />
        <p className="min-w-0 flex-1">
          <span className="block font-display text-xs font-bold tracking-wide text-wood-dark uppercase">{t('journal.unlocked')}</span>
          <span className="block font-display text-lg font-bold short:text-base">{t(`achievements.${id}.name`)}</span>
          <span className="block text-xs">{t(`achievements.${id}.how`)}</span>
        </p>
        <button type="button" onClick={next} aria-label={t('common.close')} className="self-start rounded-lg p-1 hover:bg-wood/10">
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>
  )
}
