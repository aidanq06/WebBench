import { buildPrompt, grade, suiteVersion, visibleOutput, type TestCase } from './suite'
import { checkDevice, createEngine, type Generation, type Model, type Progress } from '../inference'
import { createPlayback } from './playback'

export type Attempt = ReturnType<typeof grade> & {
  test: TestCase
  reasoning?: string
  performance: Pick<Generation, 'tokens' | 'seconds'> | null
}

export type Run = { model: Model | null; attempts: Attempt[]; completed: number; version: string }
export type LocalRun = Run & { model: Model }

export type Phase =
  | { kind: 'loading'; progress: Progress }
  | { kind: 'answering'; text: string; ready: boolean; reasoning?: string }
  | { kind: 'graded'; result: Attempt }
  | { kind: 'results'; run: Run }
  | { kind: 'error'; message: string }

const preparing: Phase = { kind: 'loading', progress: { fraction: 0, text: 'Checking WebGPU…' } }

// Only R1's explicitly delimited model output belongs in the reasoning panel.
// A partial closing tag can straddle two chunks. The grader reads the final
// answer separately using visibleOutput, even when the model runs out of tokens.
function reasoningText(output: string) {
  if (!output.startsWith('<think>')) return ''
  const [body, answer] = output.slice('<think>'.length).split('</think>', 2)
  const marker = body.lastIndexOf('<')
  const partial = answer === undefined && marker >= 0 && '</think>'.startsWith(body.slice(marker))
  return (partial ? body.slice(0, marker) : body).replaceAll('<think>', '').trim()
}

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
  let playback: ReturnType<typeof createPlayback> | undefined
  let paused = false
  let reducedMotion = false
  let notify: () => void

  function update(next: Phase) {
    if (stopped) return
    phase = next
    notify()
  }

  function record(test: TestCase, output: string, performance: Attempt['performance']) {
    if (stopped) return
    const reasoning = model?.provider === 'deepseek' ? reasoningText(output) : ''
    const result = { test, ...grade(test, output), performance, ...(reasoning && { reasoning }) }
    attempts.push(result)
    if (attempts.length === questions.length) {
      engine?.dispose()
      finished = { model, attempts, version: suiteVersion, completed: Date.now() }
      if (model) onComplete({ ...finished, model })
    }
    update({ kind: 'graded', result })
  }

  function fail(error: unknown) {
    playback?.stop()
    engine?.dispose()
    update({ kind: 'error', message: error instanceof Error ? error.message : 'The model could not finish this run.' })
  }

  async function ask() {
    const test = questions[attempts.length]
    let output = ''
    let performance: Attempt['performance'] = null
    let ready = false
    const isR1 = model?.provider === 'deepseek'
    // Pace R1's reasoning and final response on one timeline. Other models
    // strip any reasoning tags before their output enters playback.
    const forPlayback = (raw: string) => isR1 ? raw : visibleOutput(raw)
    let shown = ''
    const show = (chunk: string) => {
      shown = chunk
      const reasoning = isR1 ? reasoningText(chunk) : ''
      const text = isR1 ? visibleOutput(chunk) : chunk
      update({ kind: 'answering', text, ready, ...(reasoning && { reasoning }) })
    }
    const current = createPlayback(show, () => record(test, output, performance))
    playback = current
    current.pause(paused)
    if (reducedMotion) current.reveal()
    show('')
    try {
      if (engine) {
        const response = await engine.generate(buildPrompt(test), text => current.push(forPlayback(text)))
        if (stopped) return
        output = response.output
        performance = { tokens: response.tokens, seconds: response.seconds }
      } else {
        output = scriptedReply(test)
      }
      ready = true
      if (phase.kind === 'answering') show(shown)
      current.finish(forPlayback(output))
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
      if (phase.kind === 'answering') playback?.reveal()
    },
    setPlayback(options: { paused: boolean; reducedMotion: boolean }) {
      paused = options.paused
      reducedMotion = options.reducedMotion
      playback?.pause(paused)
      if (reducedMotion) playback?.reveal()
    },
    snapshot: () => ({
      phase,
      index: Math.max(0, attempts.length - (phase.kind === 'graded' ? 1 : 0)),
      grades: attempts.map(a => a.correct),
    }),
    stop() {
      stopped = true
      playback?.stop()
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
