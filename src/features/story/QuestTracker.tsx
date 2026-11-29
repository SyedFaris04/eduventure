import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Lock, ScrollText } from 'lucide-react'
import { Modal } from '../../components/ui'
import { CHAPTERS } from './chapters'
import { useStoryStore } from './storyApi'
import type { StoryState } from './storyRules'
import { goalText } from './storyText'

/** The HUD card: the current quest and its next step. Tapping it opens the quest list. */
export function QuestTracker() {
  const { t } = useTranslation()
  const state = useStoryStore((s) => s.state)
  const [open, setOpen] = useState(false)
  if (!state?.quest) return null
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pointer-events-auto flex max-w-60 items-center gap-2 rounded-2xl border-[3px] border-wood bg-cream/95 px-2 py-1 text-start shadow-[0_3px_0_var(--color-wood-dark)] short:max-w-52 short:py-0.5"
      >
        <ScrollText size={18} className="shrink-0 text-wood-dark" aria-hidden />
        <span className="min-w-0">
          <span className="sr-only">{t('story.open')}: </span>
          <span className="block truncate font-display text-xs font-bold text-wood-dark">{t(`story.quests.${state.quest.id}.title`)}</span>
          <span className="line-clamp-2 block text-xs leading-tight font-semibold">{goalText(t, state)}</span>
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('story.listTitle')}>
        {open && <QuestList state={state} />}
      </Modal>
    </>
  )
}

/** The quests of the chapter under way (the last chapter once every quest is done). */
export function QuestList({ state }: { state: StoryState }) {
  const { t } = useTranslation()
  const chapter = CHAPTERS.find((c) => c.quests.some((q) => q.id === state.quest?.id)) ?? CHAPTERS[CHAPTERS.length - 1]
  return (
    <div className="flex flex-col gap-2">
      <p className="font-display font-bold text-wood-dark short:text-sm">{t(`story.chapters.${chapter.id}`)}</p>
      <ul aria-label={t('story.listTitle')} className="flex flex-col gap-1.5">
        {chapter.quests.map((q) => {
          const done = state.done.includes(q.id)
          const now = state.quest?.id === q.id
          return (
            <li key={q.id} className={`flex items-center gap-2 rounded-xl border-2 px-2 py-1.5 short:py-1 ${now ? 'border-wood-dark bg-gold/40' : 'border-wood/30 bg-white/60'}`}>
              {done ? <Check size={18} className="shrink-0 text-grass-dark" aria-hidden /> : now ? <ScrollText size={18} className="shrink-0 text-wood-dark" aria-hidden /> : <Lock size={16} className="shrink-0 text-wood/60" aria-hidden />}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold short:text-sm">{t(`story.quests.${q.id}.title`)}</span>
                {now && <span className="block text-xs">{goalText(t, state)}</span>}
              </span>
              <span className="shrink-0 text-xs font-bold text-wood-dark">{t(done ? 'story.done' : now ? 'story.now' : 'story.later')}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
