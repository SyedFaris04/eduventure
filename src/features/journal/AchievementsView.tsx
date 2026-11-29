import { useTranslation } from 'react-i18next'
import { Award, BookOpen, Compass, Gem, PartyPopper, Swords, Users, type LucideIcon } from 'lucide-react'
import { Paged, ProgressBar } from '../../components/ui'
import { useShortScreen } from '../../app/useShortScreen'
import { CATEGORIES, type Achievement, type Category } from './achievements'

export const CATEGORY_ICON: Record<Category, LucideIcon> = { exploration: Compass, learning: BookOpen, combat: Swords, collection: Gem, social: Users, events: PartyPopper }

/** The achievement collection: cards by category, earned ones dated, the rest with how far along (brief, part 8). */
export function AchievementsView({ list }: { list: Achievement[] }) {
  const { t, i18n } = useTranslation()
  const short = useShortScreen()
  const earned = list.filter((a) => a.earned_at).length
  const groups = CATEGORIES.map((c) => ({ c, items: list.filter((a) => a.category === c) })).filter((g) => g.items.length)
  return (
    <div className="flex flex-col gap-2">
      <p className="font-display font-bold text-wood-dark short:text-sm">{t('journal.earned', { n: earned, total: list.length })}</p>
      <Paged items={groups} perPage={short ? 2 : Infinity} label={t('journal.achievements')} className="grid gap-3 md:grid-cols-2 short:grid-cols-2 short:gap-2">
        {({ c, items }) => {
          const Icon = CATEGORY_ICON[c]
          return (
            <section key={c} className="rounded-2xl border-[3px] border-wood bg-cream/95 p-2.5 short:p-1.5">
              <h2 className="mb-1 flex items-center gap-1.5 font-display font-bold text-wood-dark short:text-sm">
                <Icon size={18} aria-hidden /> {t(`journal.category.${c}`)}
              </h2>
              <ul aria-label={t(`journal.category.${c}`)} className="flex flex-col gap-1.5 short:gap-1">
                {items.map((a) => (
                  <li key={a.id} className={`flex items-center gap-2 rounded-xl border-2 p-1.5 short:p-1 ${a.earned_at ? 'border-wood-dark bg-gold/40' : 'border-wood/30 bg-white/70'}`}>
                    <Award size={22} className={`shrink-0 short:size-5 ${a.earned_at ? 'text-wood-dark' : 'text-wood/40'}`} aria-hidden />
                    {/* Phones: one row (name and count); the bar and the how-to line show on bigger screens. */}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold short:text-xs">{t(`achievements.${a.id}.name`)}</span>
                        <span className={`shrink-0 text-xs font-semibold ${a.earned_at ? 'text-grass-dark' : ''}`}>
                          {a.earned_at ? t('journal.earnedOn', { date: new Date(a.earned_at).toLocaleDateString(i18n.language) }) : `${a.progress}/${a.goal}`}
                        </span>
                      </span>
                      <span className="block text-xs text-ink/70 short:hidden">{t(`achievements.${a.id}.how`)}</span>
                      {!a.earned_at && <ProgressBar thin value={a.progress / a.goal} label={t('journal.progressOf', { name: t(`achievements.${a.id}.name`) })} className="mt-1 h-2! short:hidden" />}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )
        }}
      </Paged>
    </div>
  )
}
