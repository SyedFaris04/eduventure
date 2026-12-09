import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Gift, Lock } from 'lucide-react'
import { Button } from '../../components/ui'
import { loreLang, type FoundBook } from './loreApi'

/**
 * One notebook, one page at a time (no scrolling on a phone held sideways). An open, published page shows its words
 * (in their own direction: English stays left to right in an Arabic layout) and sources; an open page in review says
 * it is still being written; a locked page says how many different right answers it needs and how far the player is.
 */
export function LoreReader({ book, onBack }: { book: FoundBook; onBack?: () => void }) {
  const { t, i18n } = useTranslation()
  const [i, setI] = useState(0)
  const last = book.pages.length - 1
  const p = book.pages[Math.min(i, book.pages.length - 1)]
  const anySubject = book.id === 'greenhaven'
  return (
    <div className="flex flex-col gap-2 short:gap-1">
      {/* The writer and the page turner share one row, so a full page still fits a small phone held sideways. */}
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-sm font-semibold text-wood-dark short:text-xs">{book.writer && t('lore.by', { name: book.writer })}</p>
        {/* aria-disabled, not disabled: the button keeps keyboard focus at the first and last page. */}
        <Button variant="secondary" className="min-h-9! px-3! short:min-h-8! aria-disabled:opacity-50" aria-label={t('lore.prev')} aria-disabled={i === 0} onClick={() => setI((n) => Math.max(0, n - 1))}>
          <ChevronLeft size={18} className="rtl:rotate-180" aria-hidden />
        </Button>
        <span aria-live="polite" className="text-sm font-bold whitespace-nowrap text-wood-dark short:text-xs">{t('lore.page', { n: p.page })}</span>
        <Button variant="secondary" className="min-h-9! px-3! short:min-h-8! aria-disabled:opacity-50" aria-label={t('lore.next')} aria-disabled={i >= last} onClick={() => setI((n) => Math.min(last, n + 1))}>
          <ChevronRight size={18} className="rtl:rotate-180" aria-hidden />
        </Button>
      </div>
      {/* The page's own language (English or Malay), so a screen reader in another layout reads it with the right voice. */}
      <article lang={loreLang(i18n.language)} className="flex min-h-0 flex-col gap-1.5 rounded-2xl border-2 border-wood/40 bg-[#fbf6e9] p-3 short:gap-0.5 short:p-1.5">
        {p.open && p.published ? (
          <>
            <h3 dir="auto" className="font-display text-lg font-bold text-wood-dark short:text-sm short:leading-tight">{p.title}</h3>
            <p dir="auto" className="leading-snug short:text-[13px] short:leading-tight">{p.text}</p>
            {p.sources && p.sources.length > 0 && (
              <p dir="auto" className="text-xs text-wood-dark/80 short:text-[10px] short:leading-tight">
                <span className="font-bold">{t('lore.sources')}:</span> {p.sources.join(' · ')}
              </p>
            )}
          </>
        ) : p.open ? (
          <p className="font-display text-wood-dark">{t('lore.writing')}</p>
        ) : (
          <p className="flex items-start gap-1.5 font-semibold">
            <Lock size={16} className="mt-0.5 shrink-0 text-wood-dark" aria-hidden />
            {anySubject
              ? t('lore.lockedAny', { need: p.need, n: book.count })
              : t('lore.lockedSubject', { need: p.need, n: book.count, subject: t(`lore.subject.${book.id}`) })}
          </p>
        )}
        {/* What reading on gives; once a page is open and published its reward was given (and announced), and the
            line would push a long page past a small phone's screen. */}
        {p.reward && !(p.open && p.published) && (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-grass-dark short:text-xs">
            <Gift size={14} className="shrink-0" aria-hidden />
            {p.reward === 'pet'
              ? t('lore.rewardPet', { item: t(`character.opt.${book.pet_item}`) })
              : t('lore.rewardKeepsake', { item: t(`island.item.${book.keepsake}`) })}
          </p>
        )}
      </article>
      {onBack && (
        <Button variant="secondary" onClick={onBack} className="min-h-9! self-start">
          {t('lore.backToList')}
        </Button>
      )}
    </div>
  )
}
