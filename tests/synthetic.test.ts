import { describe, expect, it } from 'vitest'
import { tests } from '../src/bench/suite'
import { maxTokens, models } from '../src/inference/catalog'
import { pageSize, rank, type Query } from '../src/leaderboard/rank'
import { devices, generateRuns, runCount } from '../src/leaderboard/synthetic'

const now = Date.UTC(2026, 11, 28)
const day = 86_400_000

describe('synthetic leaderboard data', () => {
  it('reproduces a preview from its clock without sharing random state', () => {
    const sample = generateRuns(120, now)
    expect(generateRuns(0, now)).toEqual([])
    expect(generateRuns(120, now)).toEqual(sample)
    expect(generateRuns(120, now + day)).toEqual(sample.map(run => ({ ...run, completed: run.completed + day })))
  })

  it('keeps 94,562 full, labeled runs in descending date order across all devices and models', () => {
    const runs = generateRuns(undefined, now)
    expect(runCount).toBe(94_562)
    expect(runs).toHaveLength(runCount)
    expect(runs[0].completed).toBeGreaterThan(now - day)
    expect(runs.at(-1)!.completed).toBeLessThan(now - 89 * day)
    expect(new Set(runs.map(run => run.device))).toEqual(new Set(devices))
    expect(new Set(runs.map(run => run.model))).toEqual(new Set(models))
    expect(new Set(runs.map(run => run.id)).size).toBe(runCount)
    expect(runs.every((run, i) => run.kind === 'synthetic' && run.completed >= now - 90 * day
      && run.completed <= (i ? runs[i - 1].completed : now)
      && (run.os === 'macOS') === (run.device.family === 'Apple silicon')
      && (run.browser !== 'Edge' || run.os === 'Windows')
      && run.mask >= 0 && run.mask < (1 << tests.length)
      && run.correct === run.mask.toString(2).split('1').length - 1
      && run.tokens > 0 && run.tokens <= maxTokens(run.model) * tests.length
      && run.seconds > 0 && Number.isFinite(run.seconds)
    )).toBe(true)
  })

  it('counts every simulated run in the standings, histogram and partial last page', () => {
    const runs = generateRuns(undefined, now)
    const query: Query = {
      view: 'models', sort: 'accuracy', days: 90, modelId: '', device: '', size: 'all', page: 0,
    }
    const board = rank(runs, query, now)
    expect(board.runs).toBe(runCount)
    expect(board.rows.reduce((sum, row) => sum + row.count, 0)).toBe(runCount)
    expect(board.histogram.reduce((sum, count) => sum + count, 0)).toBe(runCount)

    const page = Math.ceil(runCount / pageSize) - 1
    const last = rank(runs, { ...query, view: 'runs', sort: 'recent', page }, now)
    expect(last.total).toBe(runCount)
    expect(last.rows.map(row => row.run)).toEqual(runs.slice(page * pageSize))
  })

  it('repeats common answer patterns and varies throughput with hardware and model size', () => {
    const runs = generateRuns(5000, now)
    const typicalSpeed = (model: typeof models[number], family: typeof devices[number]['family']) => {
      const selected = runs.filter(run => run.model === model && run.device.family === family)
      const speeds = selected.map(run => run.tokens / run.seconds).sort((a, b) => a - b)
      return speeds[Math.floor(speeds.length / 2)]
    }
    const small = typicalSpeed(models[0], 'Discrete')
    expect(small).toBeGreaterThan(typicalSpeed(models[0], 'Integrated'))
    expect(small).toBeGreaterThan(typicalSpeed(models[3], 'Discrete'))
    for (const model of models) {
      const frequencies = new Map<number, number>()
      let count = 0
      for (const run of runs) {
        if (run.model !== model) continue
        frequencies.set(run.mask, (frequencies.get(run.mask) ?? 0) + 1)
        count++
      }
      expect(frequencies.size).toBeGreaterThan(1)
      expect(Math.max(...frequencies.values())).toBeGreaterThan(.4 * count)
    }
  })
})
