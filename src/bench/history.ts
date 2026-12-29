import { models } from '../inference'
import { tests, suiteVersion } from './suite'
import type { LocalRun } from './session'

const key = 'webbench.history.' + suiteVersion
const limit = 15

// Store references to the versioned questions, never copies of the answer key.
function serialize(run: LocalRun) {
  return {
    modelId: run.model.id,
    completed: run.completed,
    attempts: run.attempts.map(({ test, ...rest }) => ({ testId: test.id, ...rest })),
  }
}

function restore(record: ReturnType<typeof serialize>): LocalRun | null {
  const model = models.find(item => item.id === record?.modelId)
  if (!model || !Number.isFinite(record.completed) || !Array.isArray(record.attempts)
    || !record.attempts.length || record.attempts.length > tests.length) return null
  const attempts = []
  for (const item of record.attempts) {
    const test = tests.find(t => t.id === item?.testId)
    if (!test || typeof item.correct !== 'boolean' || typeof item.answer !== 'string' ||
      typeof item.explanation !== 'string' || !Number.isFinite(item.performance?.seconds) ||
      !Number.isFinite(item.performance?.tokens)) return null
    const { answer, correct, explanation, performance } = item
    attempts.push({ test, answer, correct, explanation, performance })
  }
  return { model, attempts, completed: record.completed, version: suiteVersion }
}

export function loadHistory(): LocalRun[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(rows)) return []
    return rows.map(restore).filter((run): run is LocalRun => run !== null).slice(0, limit)
  } catch {
    return []
  }
}

export function storeHistory(runs: LocalRun[]) {
  const recent = runs.slice(0, limit)
  try {
    if (recent.length) localStorage.setItem(key, JSON.stringify(recent.map(serialize)))
    else localStorage.removeItem(key)
    return { recent, saved: true }
  } catch {
    return { recent, saved: false }
  }
}
