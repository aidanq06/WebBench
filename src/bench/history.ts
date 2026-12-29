import { models } from '../inference'
import { tests, suiteVersion } from './suite'
import { perTest, question } from './bank'
import type { LocalRun } from './session'

const key = 'webbench.history.' + suiteVersion
const legacyKey = 'webbench.history.webbench-v1'
const limit = 15

// Store references to the versioned questions, never copies of the answer key.
function serialize(run: LocalRun) {
  return {
    modelId: run.model.id,
    version: run.version,
    completed: run.completed,
    attempts: run.attempts.map(({ test, ...rest }) => ({ testId: test.id, variant: test.variant, ...rest })),
  }
}

function restore(record: ReturnType<typeof serialize>): LocalRun | null {
  const model = models.find(item => item.id === record?.modelId)
  if (!model || !Number.isFinite(record.completed) || !Array.isArray(record.attempts)
    || !record.attempts.length || record.attempts.length > tests.length) return null
  const attempts = []
  for (const item of record.attempts) {
    const skill = tests.find(t => t.id === item?.testId)
    if (!skill || typeof item.correct !== 'boolean' || typeof item.answer !== 'string' ||
      typeof item.explanation !== 'string' || !Number.isFinite(item.performance?.seconds) ||
      !Number.isFinite(item.performance?.tokens)) return null
    if (item.variant !== undefined && (!Number.isInteger(item.variant) || item.variant < 1 || item.variant > perTest)) return null
    const test = item.variant === undefined ? skill : question(skill, item.variant)
    const { answer, correct, explanation, performance } = item
    const reasoning = model.provider === 'deepseek' && typeof item.reasoning === 'string' ? item.reasoning : ''
    attempts.push({ test, answer, correct, explanation, performance, ...(reasoning && { reasoning }) })
  }
  return { model, attempts, completed: record.completed, version: record.version ?? 'webbench-v1' }
}

export function loadHistory(): LocalRun[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) ?? localStorage.getItem(legacyKey) ?? '[]')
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
    localStorage.removeItem(legacyKey)
    return { recent, saved: true }
  } catch {
    return { recent, saved: false }
  }
}
