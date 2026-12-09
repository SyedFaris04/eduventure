import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, MapPin } from 'lucide-react'
import { bookName, openPages, useLore } from './loreApi'
import { LoreReader } from './LoreReader'

/**
 * Journal → Lore: the five explorer's notebooks. Found ones open in the reader; the rest say only which island. The
 * Journal may keep which notebook is open (its phone layout remounts the tab when the screen size changes).
 */
export function LoreTab({ uid, open: shown, onOpen }: { uid: string; open?: string | null; onOpen?: (id: string | null) => void }) {
  const { t } = useTranslation()
  const lore = useLore(uid)
  const [own, setOwn] = useState<string | null>(null)
  const open = shown === undefined ? own : shown
  const setOpen = onOpen ?? setOwn
  if (!lore.data) return <p className="font-display">{lore.isError ? t('lore.errors.generic') : t('common.loading')}</p>
  const book = lore.data.books.find((b) => b.id === open)
  if (book?.found)
    return (
      <section aria-label={bookName(book, t)} className="flex flex-col gap-2 rounded-2xl border-[3px] border-wood bg-cream/95 p-3 short:gap-1 short:p-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-wood-dark short:text-base">
          <BookOpen size={20} aria-hidden /> {bookName(book, t)}
        </h2>
        <LoreReader key={book.id} book={book} onBack={() => setOpen(null)} />
      </section>
    )
  return (
    <ul aria-label={t('lore.notebooks')} className="grid gap-2 sm:grid-cols-2 short:grid-cols-2 short:gap-1.5">
      {lore.data.books.map((b) => (
        <li key={b.id}>
          {b.found ? (
            <button
              type="button"
              onClick={() => setOpen(b.id)}
              className="flex w-full items-center gap-3 rounded-2xl border-[3px] border-wood bg-cream/95 p-3 text-start hover:border-wood-dark short:gap-2 short:p-2"
            >
              <BookOpen size={26} className="shrink-0 text-wood-dark short:size-5" aria-hidden />
              <span className="flex min-w-0 flex-col">
                <span className="font-display font-bold short:text-sm">{bookName(b, t)}</span>
                <span className="text-sm font-semibold text-wood-dark short:text-xs">{t('lore.pagesOf', { n: openPages(b) })}</span>
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border-[3px] border-dashed border-wood/50 bg-cream/70 p-3 short:gap-2 short:p-2">
              <MapPin size={22} className="shrink-0 text-wood-dark/70 short:size-5" aria-hidden />
              <span className="font-semibold text-wood-dark short:text-sm">{t('lore.somewhere', { place: t(`regions.${b.place}.name`) })}</span>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
