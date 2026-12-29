import { afterEach, expect, it, vi } from 'vitest'
import { allQuestions, createRotation, perTest, question, questionKey, selectQuestions } from '../src/bench/bank'
import { buildPrompt, tests, suiteVersion, grade } from '../src/bench/suite'
import { loadHistory, storeHistory } from '../src/bench/history'
import { models } from '../src/inference'

afterEach(() => vi.unstubAllGlobals())

function storage() {
  const rows = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: rows.get.bind(rows), setItem: rows.set.bind(rows), removeItem: rows.delete.bind(rows) })
  return rows
}

it('provides 1,200 unique, gradable prompts and stable keys', () => {
  const bank = allQuestions()
  expect(bank).toHaveLength(1200)
  expect(new Set(bank.map(questionKey)).size).toBe(bank.length)
  expect(new Set(bank.map(buildPrompt)).size).toBe(bank.length)
  for (const test of bank) {
    expect(grade(test, test.expected).correct, questionKey(test)).toBe(true)
    expect(grade(test, '').correct).toBe(false)
    expect(buildPrompt(test)).not.toContain(test.proof)
  }
})

it('accepts equivalent morning times while rejecting the same time in the evening', () => {
  const morning = question(tests[4], 1)
  expect(morning.expected).toBe('7:30 AM')
  for (const time of ['07:30 AM', '07:30', '7:30 a.m.']) expect(grade(morning, time).correct).toBe(true)
  expect(grade(morning, '07:30 PM').correct).toBe(false)
})

it('draws without replacement by skill across reloads and avoids a repeat at rollover', () => {
  storage()
  const keys = []
  for (let i = 0; i <= perTest; i++) {
    const rotation = createRotation(() => .999)
    const set = selectQuestions(rotation.draw(), [tests[0]])
    expect(set).toHaveLength(1)
    keys.push(questionKey(set[0]))
    rotation.remember(set)
  }
  expect(new Set(keys.slice(0, perTest)).size).toBe(perTest)
  expect(keys.at(-1)).not.toBe(keys.at(-2))
  expect(createRotation(() => .999).draw()[1].variant).toBe(perTest)
})

it('keeps preview and run records aligned without storing solutions or diagrams', () => {
  const rows = storage()
  const test = createRotation().draw()[5]
  const model = models[1]
  const attempt = { test, correct: false, answer: 'no', explanation: '', performance: { tokens: 1, seconds: .3 } }
  storeHistory([{ attempts: [attempt], model, completed: 123, version: suiteVersion }])
  const restored = loadHistory()[0].attempts[0].test
  expect(questionKey(restored)).toBe(questionKey(test))
  expect(buildPrompt(restored)).toBe(buildPrompt(test))
  expect(restored.diagram).toBeTypeOf('function')
  const [key, raw] = [...rows][0]
  expect(raw).not.toContain(test.proof)
  const [record] = JSON.parse(raw)
  record.attempts[0].variant = 1000
  rows.set(key, JSON.stringify([record]))
  expect(loadHistory()).toEqual([])
})

it('preserves v1 history when the new bank is introduced', () => {
  const rows = storage()
  rows.set('webbench.history.webbench-v1', JSON.stringify([{
    completed: 47, modelId: models[0].id, attempts: [{ testId: 'spatial', correct: true, answer: 'C1',
      explanation: '', performance: { tokens: 1, seconds: .25 } }],
  }]))
  const original = loadHistory()
  expect(original[0].attempts[0].test).toBe(tests[0])
  storeHistory(original)
  expect(loadHistory()).toEqual(original)
  storeHistory([])
  expect(loadHistory()).toEqual([])
})
