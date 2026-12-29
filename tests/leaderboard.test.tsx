import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { tests } from '../src/bench/suite'
import { deepseek, maxTokens, models } from '../src/inference/catalog'
import { Details } from '../src/leaderboard/Details'
import Leaderboard, { Standings } from '../src/leaderboard/Leaderboard'
import { rank, type Query } from '../src/leaderboard/rank'
import { generateRuns } from '../src/leaderboard/synthetic'

const now = Date.UTC(2026, 11, 28)
const runs = generateRuns(2000, now)
const filters: Query = {
  view: 'models', sort: 'accuracy', days: 90, modelId: '', device: '', size: 'all', page: 0,
}
const noop = () => {}

it('identifies the simulation before any results load', () => {
  const html = renderToStaticMarkup(<Leaderboard choose={noop} />)
  expect(html).toContain('Synthetic data')
  expect(html).toContain('Preparing simulated runs')
  expect(html).not.toContain('Saved on this device')
})

it('filters simulated DeepSeek runs and explains their longer output', () => {
  const query: Query = { ...filters, view: 'runs', modelId: deepseek.id, size: 'large' }
  const ranking = rank(runs, query, now)
  expect(ranking.rows.length).toBeGreaterThan(0)
  expect(ranking.rows.every(row => row.model === deepseek && row.run?.kind === 'synthetic')).toBe(true)
  const [first] = ranking.rows
  expect(first.run!.tokens).toBeGreaterThan(maxTokens(models[0]) * tests.length)
  const html = renderToStaticMarkup(<Details row={first} choose={noop} close={noop} deviceFilter="" />)
  expect(html).toContain('Simulated run')
  expect(html).toContain(deepseek.name)
  expect(html).toContain('1,024 tokens per question')
  expect(html).toContain('reasoning tokens')
})

it.each(['models', 'devices', 'runs'] as const)('renders only the current page of synthetic %s', view => {
  const query = { ...filters, view }
  const ranking = rank(runs, query, now)
  const html = renderToStaticMarkup(<Standings ranking={ranking} query={query} update={noop} inspect={noop} />)
  expect(html).toContain('Synthetic leaderboard')
  expect(html.match(/class="inspect"/g)).toHaveLength(ranking.rows.length)
  expect(html).toContain('aria-sort="descending"')
  expect(html.includes('Next page')).toBe(ranking.total > ranking.rows.length)
  const row = ranking.rows[0]
  const details = renderToStaticMarkup(<Details row={row} choose={noop} close={noop} deviceFilter="" />)
  expect(details).toContain(view === 'runs' ? 'Simulated run' : 'Synthetic results')
  expect(details).toContain('Test this model locally')
  for (const test of tests) expect(details).toContain(test.name)
  if (row.run) expect(details.match(/aria-label="Correct"/g)?.length ?? 0).toBe(row.run.correct)
})
