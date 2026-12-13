import type { Page } from '@playwright/test'
import { bank, T, type Opt } from './ms'

/** Answers the duel's question (a choice or true/false, as duels ask), rightly or wrongly, from the question files. */
export async function duelAnswer(p: Page, right: boolean) {
  const main = p.locator('main')
  const lead = (await main.locator('p.text-xl').innerText()).trim()
  // Some prompts repeat across the bank with different options: the options on screen pick the right one.
  const shown = new Set((await main.locator('button > bdi').allInnerTexts()).map((s) => s.trim()))
  const isTf = (await main.getByRole('button', { name: new RegExp(`${T('battle.true')}$`) }).count()) > 0
  const q = bank.find((x) => x.prompt.split('\n\n')[0] === lead && (isTf ? x.type === 'true_false' : x.type === 'mcq' && (x.options as Opt[]).every((o) => shown.has(o.text))))
  if (!q) throw new Error(`duel question not in content/questions: ${lead}`)
  if (q.type === 'true_false') {
    const yes = (q.answer === 'true') === right
    await main.getByRole('button', { name: new RegExp(`${yes ? T('battle.true') : T('battle.false')}$`) }).click()
  } else {
    const opts = q.options as Opt[]
    const o = opts.find((x) => (x.id === q.answer) === right)!
    await main.locator('button:has(> bdi)').filter({ has: p.getByText(o.text, { exact: true }) }).first().click()
  }
}
