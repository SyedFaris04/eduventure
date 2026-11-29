import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { initI18n } from '../../i18n'
import { useGame } from '../../game/store'
import type { PublicQuestion } from './questionSchema'

vi.mock('../authentication/useSession', () => ({ useSession: () => ({ session: { user: { id: 'u' } } }) }))
vi.mock('../character/useCharacter', () => ({ useProgression: () => ({ data: { xp: 0, level: 1, gold: 0 }, isError: false }) }))
vi.mock('../../world3d/SnapshotImage', () => ({ Snapshot: () => null }))
vi.mock('../pet/BattlePetGuess', () => ({ BattlePetGuess: () => null }))
vi.mock('../pet/PetCheer', () => ({ MyPetCheer: () => null }))
vi.mock('../pet/PetHint', () => ({ MyPetHint: () => null }))
vi.mock('../../audio/engine', () => ({ playSfx: () => undefined }))
const api = vi.hoisted(() => ({ startEncounter: vi.fn(), answerQuestion: vi.fn() }))
vi.mock('./battleApi', async (orig) => ({ ...(await orig<object>()), ...api }))

const { BattlePanel } = await import('./BattlePanel')

const question = { id: 'q', type: 'true_false', prompt: 'True or false: 2 is even.', difficulty: 1, subject: 'mathematics', status: 'published' } as unknown as PublicQuestion
const enc = { encounter_id: 'e', monster_id: 'sproutling', monster_hp: 55, monster_max_hp: 55, player_hp: 100, combo: 1, status: 'active', helpers: { second_chance_left: false, fifty_used: false, hidden: [] }, question }
const answer = (over: object, state: object) => ({ correct: true, correct_answer: 'true', explanation: '', wrong_reason: null, damage: 0, farmed: false, xp_gained: 5, gold_gained: 1, bonus: { xp: 0, gold: 0 }, totals: { xp: 5, level: 1, gold: 1 }, leveled_up: false, second_chance: false, missions_completed: [], ...over, state: { ...enc, ...state } })

async function answerOnce(result: object) {
  api.startEncounter.mockResolvedValue(enc)
  api.answerQuestion.mockResolvedValue(result)
  useGame.setState({ battle: { monsterId: 'sproutling-0', monster: 'sproutling' }, finisher: null, defeated: [] })
  render(<QueryClientProvider client={new QueryClient()}><BattlePanel /></QueryClientProvider>)
  fireEvent.click(await screen.findByRole('button', { name: /True/ }))
}

describe('battle feedback', () => {
  beforeAll(async () => {
    await initI18n()
  })
  afterEach(() => useGame.setState({ battle: null, finisher: null, defeated: [] }))

  it('a right answer pops the damage off the monster', async () => {
    await answerOnce(answer({ correct: true }, { monster_hp: 35, combo: 2 }))
    expect((await screen.findByTestId('pop-monster', undefined, { timeout: 4000 })).textContent).toBe('-20')
    expect(screen.queryByTestId('pop-player')).toBeNull()
  }, 10_000)

  it('a wrong answer pops what it cost the player', async () => {
    await answerOnce(answer({ correct: false, correct_answer: 'true', wrong_reason: 'x', damage: 10 }, { player_hp: 90, combo: 0 }))
    expect((await screen.findByTestId('pop-player', undefined, { timeout: 4000 })).textContent).toBe('-10')
    expect(screen.queryByTestId('pop-monster')).toBeNull()
  }, 10_000)
})
