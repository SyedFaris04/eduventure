import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { Button, Modal } from '../../components/ui'
import { useSession } from '../authentication/useSession'
import { titleKey } from '../character/TitlePicker'
import { ownedItemsKey } from '../shop/useShop'
import { playSfx } from '../../audio/engine'
import { useStoryStore } from './storyApi'

/** "Quest complete!": what the server paid, and the next quest (brief, part 2, steps 9 and 10). */
export function QuestReward() {
  const { t } = useTranslation()
  const reward = useStoryStore((s) => s.reward)
  const next = useStoryStore((s) => s.state?.quest)
  const queryClient = useQueryClient()
  const uid = useSession().session?.user.id

  useEffect(() => {
    if (!reward) return
    playSfx('victory')
    queryClient.setQueryData(['progression', uid], { xp: Number(reward.totals.xp), level: reward.totals.level, gold: Number(reward.totals.gold) })
    for (const key of [ownedItemsKey(uid), titleKey(uid), ['missions', uid], ['achievements', uid]]) void queryClient.invalidateQueries({ queryKey: key })
  }, [reward, queryClient, uid])

  if (!reward) return null
  const close = () => useStoryStore.setState({ reward: null })
  const chips = [
    reward.xp > 0 && t('story.xp', { n: reward.xp }),
    reward.gold > 0 && t('story.gold', { n: reward.gold }),
    reward.item && t('story.item', { name: t(`character.opt.${reward.item}`) }),
    reward.title && t('story.title', { name: t(`titles.${reward.title}`) }),
  ].filter(Boolean) as string[]

  return (
    <Modal open onClose={close} title={t('story.complete')}>
      <div className="flex flex-col items-center gap-3 text-center short:gap-2">
        <Sparkles size={36} className="text-gold short:hidden" aria-hidden />
        <p className="font-display text-xl font-bold text-wood-dark short:text-lg">{t(`story.quests.${reward.quest}.title`)}</p>
        <p className="short:text-sm">{t(`story.quests.${reward.quest}.done`)}</p>
        <ul className="flex flex-wrap justify-center gap-2">
          {chips.map((c) => (
            <li key={c} className="rounded-full border-2 border-wood bg-gold/60 px-3 py-0.5 font-bold short:text-sm">{c}</li>
          ))}
        </ul>
        {reward.leveled_up && <p className="font-display font-bold text-grass-dark">{t('story.levelUp')}</p>}
        <p className="font-semibold text-wood-dark short:text-sm">{next ? t('story.next', { title: t(`story.quests.${next.id}.title`) }) : t('story.chapterDone')}</p>
        <Button onClick={close}>{t('story.onward')}</Button>
      </div>
    </Modal>
  )
}
