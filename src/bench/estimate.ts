import type { Model } from '../inference'
import { gradeDelayMs, typingTimeMs } from './playback'
import type { LocalRun } from './session'
import type { TestCase } from './suite'

export function readingTimeMs(explanation: string, answer: string) {
  const words = (explanation + ' ' + answer).trim().split(/\s+/).length
  return Math.min(20000, Math.max(5000, words * 250))
}

function questionTimeMs({ explanation, answer, reasoning }: TestCase['demo'] & { reasoning?: string }, generationMs: number) {
  const reply = explanation ? explanation + '\nAnswer: ' + answer : answer
  const playback = reasoning ? '<think>\n' + reasoning + '\n</think>\n' + reply : reply
  // Generation and playback overlap. The grade and Auto-next pauses follow both.
  return Math.max(generationMs, typingTimeMs(playback)) + gradeDelayMs + readingTimeMs(explanation, answer)
}

export function estimateMs(model: Model | null, selection: readonly TestCase[], history: readonly LocalRun[] = []) {
  const attempts = history.filter(run => run.model.id === model?.id).flatMap(run => run.attempts)
  return selection.reduce((sum, test) => {
    if (!model) return sum + questionTimeMs(test.demo, 0)

    // Use the median of up to five recent responses to this skill on the same model.
    const times = attempts.filter(item => item.test.id === test.id && item.performance && item.performance.seconds > 0)
      .slice(0, 5).map(item => questionTimeMs(item, item.performance!.seconds * 1000)).sort((a, b) => a - b)
    if (times.length) {
      const mid = Math.floor(times.length / 2)
      return sum + (times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2)
    }

    // Cold estimates use the example's response shape and a rough size-based time budget.
    const billions = parseFloat(model.size)
    // Allow roughly 300 reasoning tokens at 15 tokens/s until we have local measurements.
    const budget = model.provider === 'deepseek' ? 20000
      : test.demo.explanation ? 1800 + 1100 * billions : 500 + 450 * billions
    return sum + questionTimeMs(test.demo, budget)
  }, 0)
}

export function formatDuration(total: number) {
  const seconds = total < 60000 ? Math.round(total / 1000) : Math.round(total / 5000) * 5
  if (seconds < 60) return seconds + 's'
  const minutes = Math.floor(seconds / 60)
  return seconds % 60 ? `${minutes}m ${seconds % 60}s` : `${minutes} min`
}

export function estimateTime(model: Model | null, selection: readonly TestCase[], history: readonly LocalRun[] = []) {
  return formatDuration(estimateMs(model, selection, history))
}
