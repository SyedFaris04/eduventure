import type { useGame } from '../game/store'

type GameState = ReturnType<typeof useGame.getState>
export type BackState = Pick<GameState, 'battle' | 'boss' | 'coop' | 'lore' | 'playerCard' | 'settings' | 'customising' | 'board' | 'workbench' | 'building' | 'jetty' | 'dialogue'>

// Topmost first. Battles and boss fights (also team fights) are not here: back never skips or closes a question.
const PANELS = [
  ['customising', false], // cancels, like the Cancel button
  ['playerCard', null],
  ['settings', false],
  ['board', false],
  ['workbench', false],
  ['building', null],
  ['jetty', false],
  ['dialogue', null],
  ['lore', null],
] as const

/** What Android's back button does: close the top panel, go back a page, or leave the app from the first pages. */
export function backAction(s: BackState, path: string): { patch: Partial<BackState> } | 'ignore' | 'back' | 'exit' {
  if (s.battle || s.boss || s.coop) return 'ignore'
  for (const [key, closed] of PANELS) if (s[key]) return { patch: { [key]: closed } }
  return ['/', '/welcome', '/home'].includes(path) ? 'exit' : 'back'
}
