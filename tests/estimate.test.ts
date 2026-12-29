import { expect, it, vi } from 'vitest'
import { estimateTime, readingTimeMs } from '../src/bench/estimate'
import { createPlayback, gradeDelayMs, typingTimeMs } from '../src/bench/playback'
import type { LocalRun } from '../src/bench/session'
import { suiteVersion, tests, type TestCase } from '../src/bench/suite'
import { deepseek, models, type Model } from '../src/inference'

const [spatial, , ordering] = tests
const small = models[0], large = models[3]

function run(seconds: number, model: Model = small, test: TestCase = spatial): LocalRun {
  return {
    model, completed: 1, version: suiteVersion,
    attempts: [{ test, correct: true, answer: test.expected, explanation: '', performance: { seconds, tokens: 3 } }],
  }
}

it('matches the automatic reading pause, including its floor and ceiling', () => {
  expect(readingTimeMs('', '')).toBe(5000)
  expect(readingTimeMs('word '.repeat(23), 'C1')).toBe(6000)
  expect(readingTimeMs('word '.repeat(200), 'C1')).toBe(20000)
})

it('uses the same playback delays as real bursts, including punctuation and backlog catch-up', () => {
  vi.useFakeTimers()
  try {
    for (const text of ['', 'Yes!\nAnswer: C1', 'Slow, then quick. 📒 '.repeat(20)]) {
      const start = Date.now()
      const done = vi.fn()
      createPlayback(() => {}, done).finish(text)
      vi.runAllTimers()
      expect(done).toHaveBeenCalledOnce()
      expect(Date.now() - start).toBe(typingTimeMs(text) + gradeDelayMs)
    }
  } finally {
    vi.useRealTimers()
  }
})

it('uses the model size and response shape until the same model and skill have local history', () => {
  const cold = estimateTime(small, [spatial])
  expect(parseInt(cold)).toBeLessThan(parseInt(estimateTime(large, [spatial])))
  expect(parseInt(cold)).toBeGreaterThan(parseInt(estimateTime(small, [ordering])))
  expect(estimateTime(small, [spatial], [run(21, large), run(33, small, ordering)])).toBe(cold)
  expect(estimateTime(small, [spatial], [run(21, small, { ...spatial, variant: 8 })])).toBe('27s')
  expect(estimateTime(null, [spatial], [run(21)])).toBe(estimateTime(null, [spatial]))
})

it('overlaps generation and typing, then adds the grade and reading pauses', () => {
  const fast = run(0.01)
  fast.attempts[0].explanation = 'word '.repeat(30).trim()
  expect(estimateTime(small, [spatial], [fast])).toBe('14s')
  expect(estimateTime(small, [spatial], [run(12), run(75), run(11)])).toBe('18s')
  expect(estimateTime(small, [spatial], [run(10), run(20)])).toBe('21s')
})

it('rounds longer selections and handles minute boundaries', () => {
  expect(estimateTime(small, [])).toBe('0s')
  expect(estimateTime(small, [spatial], [run(54)])).toBe('1 min')
  expect(estimateTime(small, [spatial, ordering], [run(35), run(20, small, ordering)])).toBe('1m 5s')
})

it('allows extra time for R1 reasoning until there is device history', () => {
  expect(estimateTime(deepseek, [spatial])).toBe('26s')
  expect(estimateTime(deepseek, [spatial], [run(5, deepseek)])).toBe('11s')
  const long = run(5, deepseek)
  long.attempts[0].reasoning = 'a longer reply '.repeat(60)
  expect(parseInt(estimateTime(deepseek, [spatial], [long]))).toBeGreaterThan(11)
})
