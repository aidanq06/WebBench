import { describe, expect, it } from 'vitest'
import { tests } from '../src/bench/suite'
import { models } from '../src/inference/catalog'
import { pageSize, rank, type Query } from '../src/leaderboard/rank'
import { devices, type SyntheticRun } from '../src/leaderboard/synthetic'

const now = Date.UTC(2026, 10, 20)
const day = 86_400_000
const defaults: Query = {
  view: 'models', sort: 'accuracy', days: 90, modelId: '', device: '', size: 'all', page: 0,
}

function run(id: number, overrides: Partial<SyntheticRun> = {}): SyntheticRun {
  return {
    kind: 'synthetic', id, model: models[0], device: devices[0], os: 'macOS', browser: 'Chrome',
    completed: now - id, mask: 1, correct: 1, tokens: 100, seconds: 10, ...overrides,
  }
}

describe('synthetic leaderboard', () => {
  it('computes average accuracy, individual test rates and the median of per-run speeds', () => {
    const runs = [
      run(1), run(2, { tokens: 400, seconds: 20, correct: 2, mask: 3 }),
      run(3, { model: models[1], tokens: 700 }),
      run(4, { model: models[1], tokens: 90 }),
      run(5, { model: models[1], tokens: 60 }),
    ]
    const result = rank(runs, defaults, now)
    expect(result).toMatchObject({ total: 2, runs: 5, page: 0 })
    expect(result.rows[0]).toEqual({
      name: 'Qwen3 0.6B', model: models[0], accuracy: 1.5 / tests.length, count: 2, speed: 15,
      rates: tests.map((_, i) => [1, .5][i] ?? 0),
    })
    expect(result.rows[1]).toMatchObject({ model: models[1], count: 3, speed: 9 })
    expect(rank(runs, { ...defaults, sort: 'count' }, now).rows[0].model).toBe(models[1])
  })

  it('compares hardware separately for each model and keeps tied rows in input order', () => {
    const runs = [
      run(1), run(2, { model: models[1] }),
      run(3, { device: devices[1], tokens: 900 }), run(4),
    ]
    const result = rank(runs, { ...defaults, view: 'devices', sort: 'speed' }, now)
    expect(result.total).toBe(3)
    expect(result.rows).toMatchObject([
      { device: devices[1].name, model: models[0], count: 1, speed: 90 },
      { device: devices[0].name, model: models[0], count: 2, speed: 10 },
      { device: devices[0].name, model: models[1], count: 1, speed: 10 },
    ])
  })

  it('filters by inclusive dates, exact model, exact device and parameter band', () => {
    const runs = [
      run(1, { model: models[2], completed: now - 7 * day }),
      run(2, { model: models[2], completed: now - 7 * day - 1 }),
      run(3, { model: models[2], completed: now + 1 }),
      run(4, { model: models[2], device: devices[1] }),
      run(5, { model: models[1], completed: now }),
      run(6),
    ]
    const query: Query = { ...defaults, days: 7, device: devices[0].name }
    expect(rank(runs, { ...query, size: 'small' }, now).runs).toBe(2)
    expect(rank(runs, { ...query, size: 'large' }, now).runs).toBe(1)
    expect(rank(runs, { ...query, modelId: models[2].id }, now).runs).toBe(1)
    expect(rank(runs, { ...query, modelId: models[2].id, size: 'large' }, now))
      .toMatchObject({ total: 0, runs: 0, rows: [], page: 0 })
  })

  it('sorts and pages individual runs without modifying the source', () => {
    const runs = Object.freeze([
      ...Array.from({ length: pageSize }, (_, i) => run(i + 1)),
      run(0, { mask: 9, correct: 2, seconds: 5 }),
    ])
    const query: Query = { ...defaults, view: 'runs', sort: 'recent' }
    const first = rank(runs, { ...query, page: -1 }, now)
    expect(first).toMatchObject({ page: 0, runs: pageSize + 1, total: pageSize + 1 })
    expect(first.rows).toHaveLength(pageSize)
    expect(first.rows[0]).toMatchObject({
      run: runs[pageSize], count: 1, model: models[0], device: devices[0].name,
      speed: 20, accuracy: 2 / tests.length, rates: tests.map((_, i) => +(i === 0 || i === 3)),
    })
    for (const sort of ['speed', 'accuracy'] as const) {
      const last = rank(runs, { ...query, sort, page: 999 }, now)
      expect(last.page).toBe(1)
      expect(last.rows.map(row => row.run?.id)).toEqual([pageSize])
    }
  })

  it('counts all matching runs in the speed histogram, including the overflow bucket', () => {
    const runs = [1, 49, 50, 1949, 1950, 2400].map((tokens, i) => run(i, { tokens }))
    runs.push(run(7, { device: devices[1] }))
    const result = rank(runs, { ...defaults, device: devices[0].name }, now)
    expect(result.histogram).toHaveLength(40)
    expect(result.histogram.slice(0, 2)).toEqual([2, 1])
    expect(result.histogram.slice(-2)).toEqual([1, 2])
    expect(result.histogram.reduce((sum, n) => sum + n, 0)).toBe(result.runs)
  })
})
