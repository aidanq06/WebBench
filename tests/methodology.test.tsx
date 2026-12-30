import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { bankSize, perTest, question } from '../src/bench/bank'
import { grade, tests } from '../src/bench/suite'
import Methodology from '../src/components/Methodology'
import { deepseek, maxTokens, models, modelURL } from '../src/inference'

const page = renderToStaticMarkup(<Methodology />)

it('describes the bank, response budgets and simulated results', () => {
  expect(page).toContain(bankSize.toLocaleString('en-US') + ' synthetic questions')
  expect(page).toContain(perTest + ' variations per test')
  expect(page).toContain('href="#questions"')
  expect(page).toContain(maxTokens(models[0]) + ' output tokens')
  expect(page).toContain(maxTokens(deepseek).toLocaleString('en-US') + ' tokens')
  expect(page).toContain('uses simulated data')
  expect(page).toContain('href="#leaderboard"')
})

it('offers one accepted time and two counterexamples for the same bank question', () => {
  const test = question(tests.find(skill => skill.id === 'scheduling')!, 12)
  expect(page).toContain(test.question)
  expect(page).toContain(test.context)
  expect(page).toContain('View prompt')
  const options = [...page.matchAll(/aria-pressed="(true|false)">(\d+:\d+ AM)<\/button>/g)]
  expect(options.map(([, , time]) => time)).toEqual(['10:00 AM', '10:30 AM', '10:45 AM'])
  for (const [, active, time] of options) {
    expect(grade(test, time).correct).toBe(active === 'true')
  }
  expect(page).toContain('Correct · 1 point')
})

it('links the current model builds and separates them from related evaluation research', () => {
  for (const model of models) expect(page).toContain('href="' + modelURL(model) + '"')
  expect(page).toContain('WebBench generates its own questions')
  expect(page).toContain('huggingface.co/docs/leaderboards/en/open_llm_leaderboard/about')
  expect(page).toContain('huggingface.co/docs/transformers.js/en/guides/webgpu')
  for (const paper of ['2211.09110', '2311.07911', '2412.15803']) {
    expect(page).toContain('href="https://arxiv.org/abs/' + paper + '"')
  }
})
