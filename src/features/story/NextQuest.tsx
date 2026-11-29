import { useTranslation } from 'react-i18next'
import { ScrollText } from 'lucide-react'
import { useStoryStore } from './storyApi'
import { goalText } from './storyText'

/** Home's reminder of the story: the quest under way and its next step (brief, part 2, step 10). */
export function NextQuest({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const state = useStoryStore((s) => s.state)
  if (!state) return null
  return (
    <section aria-label={t('story.quest')} className={`flex items-start gap-2 rounded-2xl border-[3px] border-wood bg-cream/95 px-2.5 py-1.5 shadow-[0_3px_0_var(--color-wood)] ${className}`}>
      <ScrollText size={18} className="mt-0.5 shrink-0 text-wood-dark" aria-hidden />
      {state.quest ? (
        <p className="min-w-0 text-start">
          <span className="block font-display text-sm font-bold text-wood-dark tiny:text-xs">{t(`story.quests.${state.quest.id}.title`)}</span>
          <span className="block text-xs font-semibold">{goalText(t, state)}</span>
        </p>
      ) : (
        <p className="text-xs font-semibold">{t('story.chapterDone')}</p>
      )}
    </section>
  )
}
