import { tests } from '../bench/suite'
import type { Model } from '../inference/catalog'
import type { SyntheticRun } from './synthetic'

export const pageSize = 10
export const binSize = 5

export type Query = {
  view: 'models' | 'devices' | 'runs'
  sort: 'accuracy' | 'speed' | 'count' | 'recent'
  days: 7 | 30 | 90
  modelId: string
  device: string
  size: 'all' | 'small' | 'large'
  page: number
}

export type RankRow = {
  name: string
  model: Model
  device?: string
  accuracy: number
  speed: number
  count: number
  rates: number[]
  run?: SyntheticRun
}

export type Ranking = { rows: RankRow[]; total: number; runs: number; page: number; histogram: number[] }

function paginate<T>(items: T[], requested: number) {
  const total = items.length
  const page = Math.max(0, Math.min(Math.trunc(requested) || 0, Math.ceil(total / pageSize) - 1))
  return { total, page, rows: items.slice(page * pageSize, (page + 1) * pageSize) }
}

function speed(run: SyntheticRun) {
  return run.tokens / run.seconds
}

function individual(run: SyntheticRun): RankRow {
  return {
    name: run.device.name, model: run.model, device: run.device.name, run,
    accuracy: run.correct / tests.length, speed: speed(run), count: 1,
    rates: tests.map((_, i) => (run.mask >>> i) & 1),
  }
}

function aggregate(runs: SyntheticRun[], byDevice: boolean): RankRow[] {
  const groups = new Map<string, { row: RankRow; speeds: number[] }>()
  for (const run of runs) {
    const { model, device } = run
    const key = byDevice ? model.id + ':' + device.name : model.id
    let group = groups.get(key)
    if (!group) {
      const row = {
        model, accuracy: 0, count: 0, speed: 0, rates: tests.map(() => 0),
        ...(byDevice ? { name: device.name, device: device.name } : { name: model.name + ' ' + model.size }),
      }
      group = { row, speeds: [] }
      groups.set(key, group)
    }
    const { row, speeds } = group
    row.count++
    row.accuracy += run.correct
    for (let i = 0; i < tests.length; i++) row.rates[i] += (run.mask >>> i) & 1
    speeds.push(speed(run))
  }

  return Array.from(groups.values(), ({ row, speeds }) => {
    row.accuracy /= row.count * tests.length
    row.rates = row.rates.map(total => total / row.count)
    speeds.sort((a, b) => a - b)
    const mid = Math.floor(row.count / 2)
    row.speed = row.count % 2 ? speeds[mid] : (speeds[mid - 1] + speeds[mid]) / 2
    return row
  })
}

export function rank(runs: readonly SyntheticRun[], query: Query, now: number): Ranking {
  const { days, modelId, device, size, sort, view } = query
  const start = now - days * 86_400_000
  const filtered = runs.filter(run =>
    run.completed >= start && run.completed <= now &&
    (!modelId || run.model.id === modelId) &&
    (!device || run.device.name === device) &&
    (size === 'all' || (parseFloat(run.model.size) <= 1) === (size === 'small')),
  )
  // Include all overflow in the final bucket.
  const histogram = Array<number>(40).fill(0)
  for (const run of filtered) histogram[Math.min(histogram.length - 1, Math.floor(speed(run) / binSize))]++

  // Sort the filtered references, then decode test outcomes only for the visible page.
  if (view === 'runs') {
    if (sort === 'speed') filtered.sort((a, b) => speed(b) - speed(a))
    if (sort === 'accuracy') filtered.sort((a, b) => b.correct - a.correct)
    if (sort === 'recent') filtered.sort((a, b) => b.completed - a.completed)
    const page = paginate(filtered, query.page)
    return { ...page, rows: page.rows.map(individual), runs: filtered.length, histogram }
  }

  const rows = aggregate(filtered, view === 'devices')
  if (sort !== 'recent') rows.sort((a, b) => b[sort] - a[sort])
  return { ...paginate(rows, query.page), runs: filtered.length, histogram }
}
