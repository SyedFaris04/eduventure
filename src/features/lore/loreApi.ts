import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { supabase } from '../../services/supabase'
import type { PlaceId } from '../../game/places'

/** A notebook page as my_lore sends it (decision #96): words only once open and published. */
export type LorePage = {
  page: number
  open: boolean
  published: boolean
  /** Different right answers this page needs (0 for page 1: finding the book). */
  need: number
  /** Opened by this very call. */
  new: boolean
  reward?: 'pet' | 'keepsake'
  title?: string
  text?: string
  sources?: string[]
}
export type FoundBook = {
  id: PlaceId
  place: PlaceId
  found: true
  /** Different questions answered right in the book's subjects. */
  count: number
  /** Shown once page 1 is published. */
  title?: string
  writer?: string
  pet_item: string
  keepsake: string
  pages: LorePage[]
}
export type LoreBook = { id: PlaceId; place: PlaceId; found: false } | FoundBook
export type LoreState = { books: LoreBook[] }

export class LoreError extends Error {}
/** Pages are written in English and Malay; every other language reads the English. */
export const loreLang = (lang: string) => (lang.startsWith('ms') ? 'ms' : 'en')
export const loreKey = (uid: string | undefined, lang: string) => ['lore', uid, loreLang(lang)]

async function call(fn: string, args: object): Promise<LoreState> {
  const { data, error } = await supabase!.rpc(fn, args)
  if (error) throw new LoreError(/No book here/.test(error.message) ? 'lore.errors.notHere' : 'lore.errors.generic')
  return data as LoreState
}

/** The player's notebooks. The server opens newly earned pages (and gives page 3's pet charm) when asked. */
export function useLore(uid: string | undefined) {
  const { i18n } = useTranslation()
  return useQuery({ queryKey: loreKey(uid, i18n.language), enabled: Boolean(uid), queryFn: () => call('my_lore', { p_lang: loreLang(i18n.language) }) })
}

export const findLoreBook = (place: PlaceId, x: number, y: number, lang: string) =>
  call('find_lore_book', { p_place: place, p_x: x, p_y: y, p_lang: loreLang(lang) })

/** The book's own title once published; until then "Greenhaven Kampung notebook". */
export const bookName = (b: { id: string; title?: string }, t: TFunction) => b.title ?? t('lore.notebookOf', { place: t(`regions.${b.id}.name`) })
export const openPages = (b: FoundBook) => b.pages.filter((p) => p.open).length
