import { suiteVersion, tests, type TestCase, type VariantFactory } from './suite'
import { language } from './variants/language'
import { numeric } from './variants/numeric'
import { practical } from './variants/practical'

const factories: Record<TestCase['id'], VariantFactory> = { ...language, ...numeric, ...practical }
export const perTest = 100
export const bankSize = tests.length * perTest
export const questionKey = (test: TestCase) => test.id + '-' + (test.variant ?? 0)

// A stable skill and number reconstruct the prompt, answer and illustration.
// The original twelve questions remain available for older local reports.
export function question(skill: TestCase, variant: number): TestCase {
  if (!Number.isInteger(variant) || variant < 1 || variant > perTest) throw new RangeError('Unknown question')
  return { ...skill, ...factories[skill.id](variant), variant }
}

export function allQuestions() {
  return tests.flatMap(skill => Array.from({ length: perTest }, (_, i) => question(skill, i + 1)))
}

export function selectQuestions(set: readonly TestCase[], skills: readonly TestCase[]) {
  return set.filter(item => skills.some(skill => skill.id === item.id))
}

type Seen = Partial<Record<TestCase['id'], number[]>>
const storageKey = 'webbench.rotation.' + suiteVersion

function loadSeen(): Seen {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    const seen: Seen = {}
    for (const { id } of tests) {
      const items = stored[id]
      if (Array.isArray(items)) seen[id] = [...new Set<number>(items.filter(n => Number.isInteger(n) && n > 0 && n <= perTest))]
    }
    return seen
  } catch { return {} }
}

// Draw without replacement for each skill separately. Browsing the bank
// never depletes a skill that hasn't been run.
export function createRotation(random = Math.random) {
  const seen = loadSeen()
  const numbers = Array.from({ length: perTest }, (_, i) => i + 1)
  return {
    draw(previous: readonly TestCase[] = []) {
      return tests.map(skill => {
        const last = previous.find(item => item.id === skill.id)?.variant
        const used = seen[skill.id] ?? []
        const fresh = numbers.filter(n => !used.includes(n))
        const pool = fresh.length ? fresh : numbers.filter(n => n !== used.at(-1))
        const choices = pool.length > 1 ? pool.filter(n => n !== last) : pool
        return question(skill, choices[Math.floor(random() * choices.length)])
      })
    },
    remember(questions: readonly TestCase[]) {
      for (const { id, variant } of questions) {
        if (!variant) continue
        const used = seen[id] ?? []
        seen[id] = used.length === perTest ? [variant] : [...used.filter(n => n !== variant), variant]
      }
      try { localStorage.setItem(storageKey, JSON.stringify(seen)) } catch { /* Keep rotating in this tab. */ }
    },
  }
}
