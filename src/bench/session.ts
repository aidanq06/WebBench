import { buildPrompt, grade, suiteVersion, visibleOutput, type TestCase } from './suite'
import { checkDevice, createEngine, type Generation, type Model, type Progress } from '../inference'

export type Attempt = ReturnType<typeof grade> & {
  test: TestCase
  performance: Pick<Generation, 'tokens' | 'seconds'> | null
}

export type Run = { model: Model | null; attempts: Attempt[]; completed: number; version: string }
export type LocalRun = Run & { model: Model }

export type Phase =
  | { kind: 'loading'; progress: Progress }
  | { kind: 'answering'; text: string }
  | { kind: 'graded'; result: Attempt }
  | { kind: 'results'; run: Run }
  | { kind: 'error'; message: string }

const preparing: Phase = { kind: 'loading', progress: { fraction: 0, text: 'Checking WebGPU…' } }
function scriptedReply({ demo: { explanation, answer } }: TestCase) {
  return explanation ? explanation + '\nAnswer: ' + answer : answer
}

// The UI controls the time between questions. Only a complete local run
// reaches onComplete. Each session owns and disposes its own worker.
export function createSession(
  model: Model | null,
  questions: readonly TestCase[],
  onComplete: (run: LocalRun) => void,
) {
  if (!questions.length) throw new Error('Select at least one test.')
  const engine = model ? createEngine() : null
  const attempts: Attempt[] = []
  let phase: Phase = preparing
  let finished: Run | undefined
  let stopped = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let notify: () => void

  function update(next: Phase) {
    if (stopped) return
    phase = next
    notify()
  }

  function record(test: TestCase, output: string, performance: Attempt['performance']) {
    if (stopped) return
    const result = { test, ...grade(test, output), performance }
    attempts.push(result)
    if (attempts.length === questions.length) {
      engine?.dispose()
      finished = { model, attempts, version: suiteVersion, completed: Date.now() }
      if (model) onComplete({ ...finished, model })
    }
    update({ kind: 'graded', result })
  }

  function sample(test: TestCase) {
    const text = scriptedReply(test)
    let end = 0
    function tick() {
      if (end >= text.length) return record(test, text, null)
      end += 3
      update({ kind: 'answering', text: text.slice(0, end) })
      timer = setTimeout(tick, end >= text.length ? 520 : 68)
    }
    timer = setTimeout(tick, 470)
  }

  function fail(error: unknown) {
    engine?.dispose()
    update({ kind: 'error', message: error instanceof Error ? error.message : 'The model could not finish this run.' })
  }

  async function ask() {
    const test = questions[attempts.length]
    update({ kind: 'answering', text: '' })
    if (!engine) return sample(test)
    try {
      const { output, tokens, seconds } = await engine.generate(buildPrompt(test), text => {
        update({ kind: 'answering', text: visibleOutput(text) })
      })
      record(test, output, { tokens, seconds })
    } catch (error) {
      fail(error)
    }
  }

  return {
    async start(listener: () => void) {
      notify = listener
      if (model && engine) {
        try {
          const unavailable = await checkDevice(model)
          if (stopped) return
          if (unavailable) throw new Error(unavailable)
          update({ kind: 'loading', progress: { fraction: 0, text: 'Starting the local engine…' } })
          await engine.load(model, progress => update({ kind: 'loading', progress }))
        } catch (error) {
          return fail(error)
        }
      }
      if (!stopped) await ask()
    },
    next() {
      if (stopped || phase.kind !== 'graded') return
      if (finished) update({ kind: 'results', run: finished })
      else void ask()
    },
    reveal() {
      if (model || phase.kind !== 'answering') return
      clearTimeout(timer)
      const test = questions[attempts.length]
      record(test, scriptedReply(test), null)
    },
    snapshot: () => ({
      phase,
      index: Math.max(0, attempts.length - (phase.kind === 'graded' ? 1 : 0)),
      grades: attempts.map(a => a.correct),
    }),
    stop() {
      stopped = true
      clearTimeout(timer)
      engine?.dispose()
    },
  }
}

export function summarize(attempts: Attempt[]) {
  let correct = 0, tokens = 0, seconds = 0
  for (const attempt of attempts) {
    if (attempt.correct) correct++
    seconds += attempt.performance?.seconds ?? 0
    tokens += attempt.performance?.tokens ?? 0
  }
  return { correct, seconds, rate: seconds ? tokens / seconds : null }
}
