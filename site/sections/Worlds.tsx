import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'
import type { SiteCopy } from '../App'
import { PLAY_URL } from '../links'
import { Section, Shot } from '../ui'

type Key = keyof SiteCopy['worlds']['list']
// The game's six places (src/game/places.ts), each with its own accent colour and a real screenshot.
const WORLDS: { key: Key; shot: string; accent: string }[] = [
  { key: 'greenhaven', shot: 'world-greenhaven', accent: '#2fd38a' },
  { key: 'science', shot: 'world-science', accent: '#9be15d' },
  { key: 'maths', shot: 'world-maths', accent: '#ffb12b' },
  { key: 'tech', shot: 'world-tech', accent: '#3ee6ff' },
  { key: 'language', shot: 'world-language', accent: '#b57cff' },
  { key: 'mine', shot: 'world-my-island', accent: '#ff5fa8' },
]

/** The islands, each a card that opens the game. */
export function Worlds({ t }: { t: SiteCopy }) {
  return (
    <Section id="worlds" title={t.worlds.title} lead={t.worlds.lead}>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {WORLDS.map(({ key, shot, accent }, i) => {
          const w = t.worlds.list[key]
          return (
            <li key={key} style={{ '--accent': accent } as CSSProperties} className="glass lift group relative flex flex-col overflow-hidden rounded-3xl border-t-4! border-t-[var(--accent)]!">
              <div className="relative aspect-[16/10] overflow-hidden">
                <Shot name={shot} alt={t.worlds.shot.replace('{{name}}', w.name)} className="zoom h-full w-full object-cover" />
                <span className="absolute top-3 left-3 rounded-full bg-night-950/80 px-3 py-1 font-display text-sm font-bold" style={{ color: accent }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <h3 className="font-display text-xl font-bold" style={{ color: accent }}>{w.name}</h3>
                <p className="flex-1 text-mist">{w.line}</p>
                <a href={PLAY_URL} className="btn btn-glass mt-2 self-start text-sm">
                  {t.worlds.enter} <span className="sr-only">{w.name}</span> <ArrowRight size={16} aria-hidden />
                </a>
              </div>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
