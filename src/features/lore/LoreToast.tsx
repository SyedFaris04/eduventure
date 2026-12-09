import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { create } from 'zustand'
import { BookOpen, X } from 'lucide-react'
import { playSfx } from '../../audio/engine'
import { useGame } from '../../game/store'
import { useAchievementStore } from '../journal/AchievementToast'
import { bookName, useLore, type LoreState } from './loreApi'

/** Pages (and the rewards on pages 3 and 5) that one load of the notebooks opened, told as one notice. */
export type LoreNews = { keys: string[]; pages: number; books: { id: string; title?: string }[]; pets: string[]; keepsakes: string[] }

/** What a load newly opened, leaving out pages already told ("book:page" keys). */
export function loreNews(s: LoreState, skip: ReadonlySet<string>): LoreNews | null {
  const news: LoreNews = { keys: [], pages: 0, books: [], pets: [], keepsakes: [] }
  for (const b of s.books) {
    if (!b.found) continue
    for (const p of b.pages) {
      const key = `${b.id}:${p.page}`
      if (!p.new || skip.has(key)) continue
      news.keys.push(key)
      news.pages++
      if (!news.books.some((x) => x.id === b.id)) news.books.push({ id: b.id, title: b.title })
      if (p.page === 3) news.pets.push(b.pet_item)
      if (p.page === 5) news.keepsakes.push(b.keepsake)
    }
  }
  return news.pages ? news : null
}

/** Per account: signing in as someone else on the same device starts again with nothing told. */
export const useLoreToast = create<{ uid: string | null; queue: LoreNews[]; seen: Set<string> }>(() => ({ uid: null, queue: [], seen: new Set() }))
/** Pages told some other way (the reader just opened page 1 at the stand): no notice for them. */
export const markLoreSeen = (keys: string[]) => useLoreToast.setState((s) => ({ seen: new Set([...s.seen, ...keys]) }))
const next = () => useLoreToast.setState((s) => ({ queue: s.queue.slice(1) }))

/** Watches the player's notebooks (refreshed after every battle) and queues one notice per load that opened pages. */
export function LoreWatcher({ uid }: { uid: string }) {
  const { data } = useLore(uid)
  useEffect(() => {
    if (useLoreToast.getState().uid !== uid) useLoreToast.setState({ uid, queue: [], seen: new Set() })
  }, [uid])
  useEffect(() => {
    if (!data) return
    const news = loreNews(data, useLoreToast.getState().seen)
    if (news) useLoreToast.setState((s) => ({ queue: [...s.queue, news], seen: new Set([...s.seen, ...news.keys]) }))
  }, [data])
  return null
}

/**
 * "New notebook pages": pops in like an achievement, then moves on by itself after a few seconds or when closed. It
 * waits while a notebook is open (the reader covers it) and while an achievement card is showing in the same place.
 */
export function LoreToast() {
  const { t } = useTranslation()
  const queued = useLoreToast((s) => s.queue[0])
  const reading = useGame((s) => Boolean(s.lore))
  const achievement = useAchievementStore((s) => s.queue.length > 0)
  const news = reading || achievement ? undefined : queued
  useEffect(() => {
    if (!news) return
    playSfx('victory')
    const timer = setTimeout(next, 5000)
    return () => clearTimeout(timer)
  }, [news])
  if (!news) return null
  return (
    <div className="pointer-events-auto fixed inset-x-0 top-16 z-40 mx-auto w-[min(22rem,90vw)] short:top-12">
      <div role="status" className="achievement-pop flex items-center gap-3 rounded-2xl border-[3px] border-wood-dark bg-gradient-to-b from-[#f7f1e1] to-[#e8d9b0] p-3 shadow-[0_6px_0_var(--color-wood-dark)] short:gap-2 short:p-2">
        <BookOpen size={32} className="shrink-0 text-wood-dark short:size-6" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xs font-bold tracking-wide text-wood-dark uppercase">{t('lore.newPages', { count: news.pages })}</p>
          <p className="font-display text-base font-bold short:text-sm">{news.books.length === 1 ? bookName(news.books[0], t) : t('lore.yourNotebooks')}</p>
          {news.pets.map((id) => (
            <p key={id} className="text-xs font-semibold">{t('lore.newPet', { item: t(`character.opt.${id}`) })}</p>
          ))}
          {news.keepsakes.map((id) => (
            <p key={id} className="text-xs font-semibold">{t('lore.newKeepsake', { item: t(`island.item.${id}`) })}</p>
          ))}
        </div>
        <button type="button" onClick={next} aria-label={t('common.close')} className="self-start rounded-lg p-1 hover:bg-wood/10">
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>
  )
}
