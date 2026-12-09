import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// The explorer's notebooks (decision #96). Their pages reach players only from the server, once open and published,
// so only tests and scripts/gen-lore.mjs read these files.
type Both = { en: string; ms: string }
export type LoreFile = {
  book: string
  place: string
  stand: { x: number; y: number }
  landmark: { kind: 'prop' | 'npc'; id: string }
  writer: Both
  title: Both
  pet_item: string
  keepsake: string
  achievement: string
  licence: string
  pages: { page: number; title: Both; text: Both; facts: { fact: string; source: string }[] }[]
}

const BOOKS = [
  ['greenhaven', 'notebook_greenhaven', 'pet_charm_greenhaven', 'keepsake_greenhaven'],
  ['science_island', 'notebook_science', 'pet_charm_science', 'keepsake_science'],
  ['mathematics_mountains', 'notebook_maths', 'pet_charm_maths', 'keepsake_maths'],
  ['technology_city', 'notebook_tech', 'pet_charm_tech', 'keepsake_tech'],
  ['language_kingdom', 'notebook_language', 'pet_charm_language', 'keepsake_language'],
] as const
const read = (book: string) => JSON.parse(readFileSync(`content/lore/${book}.json`, 'utf8')) as LoreFile

const appFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return appFiles(p)
    return /\.tsx?$/.test(f) && !/\.test\.tsx?$|\.testutil\.ts$/.test(f) ? [p] : []
  })

describe("the explorer's notebooks", () => {
  it('has one file per place, naming its achievement, pet charm and keepsake', () => {
    expect(readdirSync('content/lore').filter((f) => f.endsWith('.json')).sort()).toEqual(BOOKS.map(([b]) => `${b}.json`).sort())
    for (const [book, achievement, pet, keepsake] of BOOKS) {
      const f = read(book)
      expect(f, book).toMatchObject({ book, place: book, achievement, pet_item: pet, keepsake })
      expect(Number.isInteger(f.stand.x) && Number.isInteger(f.stand.y), `${book} stand`).toBe(true)
      expect(['prop', 'npc'], `${book} landmark`).toContain(f.landmark.kind)
    }
  })

  it('every book has a writer, a title and a licence, in English and Malay', () => {
    for (const [book] of BOOKS) {
      const f = read(book)
      for (const l of ['en', 'ms'] as const) {
        expect(f.writer[l]?.trim(), `${book} writer.${l}`).toBeTruthy()
        expect(f.title[l]?.trim().length, `${book} title.${l}`).toBeGreaterThan(0)
        expect(f.title[l].length, `${book} title.${l}`).toBeLessThanOrEqual(80)
      }
      expect(f.licence?.trim(), `${book} licence`).toBeTruthy()
    }
  })

  it('every book has five pages, each with a title and text in both languages, short enough for a phone', () => {
    for (const [book] of BOOKS) {
      const { pages } = read(book)
      expect(pages.map((p) => p.page), book).toEqual([1, 2, 3, 4, 5])
      for (const p of pages)
        for (const l of ['en', 'ms'] as const) {
          const w = `${book} page ${p.page} ${l}`
          expect(p.title[l]?.trim(), `${w} title`).toBeTruthy()
          expect(p.title[l].length, `${w} title`).toBeLessThanOrEqual(60)
          expect(p.text[l]?.trim(), `${w} text`).toBeTruthy()
          expect(p.text[l].length, `${w} text`).toBeLessThanOrEqual(600)
        }
    }
  })

  it('every page has one or two facts, each with a source', () => {
    for (const [book] of BOOKS)
      for (const p of read(book).pages) {
        expect(p.facts.length, `${book} page ${p.page}`).toBeGreaterThanOrEqual(1)
        expect(p.facts.length, `${book} page ${p.page}`).toBeLessThanOrEqual(2)
        for (const f of p.facts) {
          expect(f.fact?.trim(), `${book} page ${p.page} fact`).toBeTruthy()
          expect(f.source?.trim(), `${book} page ${p.page} source`).toBeTruthy()
        }
      }
  })

  it('the app never reads the content files', () => {
    expect(existsSync('content/lore')).toBe(true)
    for (const f of appFiles('src')) expect(readFileSync(f, 'utf8'), f).not.toMatch(/content\/lore/)
  })
})
