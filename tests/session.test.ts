import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadHistory, storeHistory } from '../src/bench/history'
import { createSession, summarize, type LocalRun, type Phase } from '../src/bench/session'
import { buildPrompt, suiteVersion, tests } from '../src/bench/suite'
import { checkDevice, createEngine, deepseek, models } from '../src/inference'

vi.mock(import('../src/inference'), async original => ({
  ...await original(),
  createEngine: vi.fn(),
  checkDevice: vi.fn(),
}))

const model = models[0]
const [spatial, arithmetic] = tests
const generation = { output: 'I moved up once.\nAnswer: C2', tokens: 10, seconds: 2 }
const completedRun: LocalRun = {
  model, completed: 1000, version: suiteVersion,
  attempts: [{
    test: spatial, correct: false, answer: 'C2', explanation: 'I moved up once.',
    performance: { tokens: 10, seconds: 2 },
  }],
}

type Engine = ReturnType<typeof createEngine>
const engine = {
  load: vi.fn<Engine['load']>(),
  generate: vi.fn<Engine['generate']>(),
  chat: vi.fn<Engine['chat']>(),
  dispose: vi.fn<Engine['dispose']>(),
}

beforeEach(() => {
  vi.mocked(createEngine).mockReturnValue(engine)
  vi.mocked(checkDevice).mockResolvedValue(null)
  engine.load.mockResolvedValue(undefined)
  engine.generate.mockResolvedValue(generation)
})

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe('benchmark sessions', () => {
  it('keeps the entire walkthrough offline and out of local history', async () => {
    vi.useFakeTimers()
    const save = vi.fn()
    const session = createSession(null, [spatial, arithmetic], save)
    await session.start(vi.fn())
    vi.runAllTimers()
    expect(session.snapshot()).toMatchObject({ index: 0, grades: [true] })
    session.next()
    session.reveal()
    session.next()
    expect(vi.getTimerCount()).toBe(0)
    const { phase } = session.snapshot()
    expect(phase.kind).toBe('results')
    if (phase.kind === 'results') {
      expect(phase.run.model).toBeNull()
      expect(summarize(phase.run.attempts)).toEqual({ correct: 2, seconds: 0, rate: null })
    }
    expect(checkDevice).not.toHaveBeenCalled()
    expect(createEngine).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it('grades actual output, saves once at the last grade and counts generation time only', async () => {
    vi.useFakeTimers()
    const save = vi.fn<(run: LocalRun) => void>()
    const phases: Phase[] = []
    const progress = { fraction: 0.4, text: 'Loading' }
    engine.load.mockImplementationOnce(async (_, report) => report(progress))
    engine.generate.mockImplementationOnce(async (_, stream) => {
      stream('<think>unfinished')
      stream('<think>hidden</think>I moved')
      return generation
    }).mockResolvedValueOnce({ output: '$10.00', tokens: 30, seconds: 3 })
    const session = createSession(model, [spatial, arithmetic], save)
    await session.start(() => phases.push(session.snapshot().phase))
    expect(checkDevice).toHaveBeenCalledWith(model)
    expect(engine.chat).not.toHaveBeenCalled()
    expect(phases[0]).toEqual({ kind: 'loading', progress: { fraction: 0, text: 'Starting the local engine…' } })
    expect(phases).toContainEqual({ kind: 'loading', progress })
    expect(session.snapshot()).toMatchObject({ phase: { kind: 'answering', ready: true }, grades: [] })
    vi.runAllTimers()
    expect(phases).toContainEqual({ kind: 'answering', text: 'I moved', ready: true })
    expect(JSON.stringify(phases)).not.toContain('<think>')
    expect(session.snapshot()).toMatchObject({ index: 0, grades: [false] })
    expect(save).not.toHaveBeenCalled()

    session.next()
    await vi.runAllTimersAsync()
    expect(engine.generate.mock.calls.map(([prompt]) => prompt)).toEqual([buildPrompt(spatial), buildPrompt(arithmetic)])
    expect(session.snapshot()).toMatchObject({ index: 1, grades: [false, true] })
    expect(engine.dispose).toHaveBeenCalled()
    expect(save).toHaveBeenCalledOnce()
    const run = save.mock.calls[0][0]
    expect(run).toMatchObject({ model, version: suiteVersion })
    expect(run.attempts[0]).toEqual(completedRun.attempts[0])
    expect(summarize(run.attempts)).toEqual({ correct: 1, seconds: 5, rate: 8 })
    session.next()
    session.next()
    expect(session.snapshot().phase).toEqual({ kind: 'results', run })
    expect(save).toHaveBeenCalledOnce()
  })

  it('streams and stores R1 reasoning separately and grades only the final answer', async () => {
    vi.useFakeTimers()
    const save = vi.fn<(run: LocalRun) => void>()
    const phases: Phase[] = []
    engine.generate.mockImplementationOnce(async (_, stream) => {
      stream('<think>Answer: C1</th')
      const output = '<think>Answer: C1</think>Changed direction.\nAnswer: C2'
      stream(output)
      return { output, tokens: 22, seconds: 1 }
    })
    const session = createSession(deepseek, [spatial], save)
    await session.start(() => phases.push(session.snapshot().phase))
    vi.runAllTimers()
    expect(phases).toContainEqual({ kind: 'answering', reasoning: 'Answer: C1', text: '', ready: true })
    expect(phases.some(phase => phase.kind === 'answering' && phase.reasoning === 'Ans')).toBe(true)
    expect(JSON.stringify(phases)).not.toContain('</th')
    const run = save.mock.calls[0][0]
    expect(run.attempts[0]).toMatchObject({
      reasoning: 'Answer: C1', correct: false, answer: 'C2', explanation: 'Changed direction.',
    })
    expect(summarize(run.attempts).rate).toBe(22)
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data), removeItem: data.delete.bind(data) })
    storeHistory([run])
    expect(loadHistory()).toEqual([run])
  })

  it('gives no credit for a correct value inside unfinished R1 reasoning', async () => {
    vi.useFakeTimers()
    const save = vi.fn<(run: LocalRun) => void>()
    engine.generate.mockResolvedValueOnce({ output: '<think>Answer: C1', tokens: 1024, seconds: 15 })
    const session = createSession(deepseek, [spatial], save)
    await session.start(vi.fn())
    vi.runAllTimers()
    expect(save.mock.calls[0][0].attempts[0]).toMatchObject({ answer: '', correct: false, reasoning: 'Answer: C1' })
  })

  it('holds a fast local answer and its grade across a pause, and skips playback on request', async () => {
    vi.useFakeTimers()
    const save = vi.fn()
    engine.generate.mockResolvedValueOnce({ output: '<think>hidden</think>C1', seconds: .04, tokens: 2 })
    const session = createSession(model, [spatial], save)
    await session.start(vi.fn())
    session.setPlayback({ paused: true, reducedMotion: false })
    vi.advanceTimersByTime(4000)
    expect(session.snapshot().phase).toEqual({ kind: 'answering', text: '', ready: true })
    session.setPlayback({ paused: false, reducedMotion: false })
    vi.advanceTimersByTime(500)
    expect(session.snapshot().phase).toEqual({ kind: 'answering', text: 'C1', ready: true })
    expect(save).not.toHaveBeenCalled()
    session.next()
    expect(session.snapshot().grades).toEqual([])
    session.reveal()
    expect(session.snapshot().grades).toEqual([true])
    expect(save).toHaveBeenCalledOnce()
    expect(summarize(save.mock.calls[0][0].attempts)).toEqual({ correct: 1, seconds: .04, rate: 50 })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops a buffered reply before grading or saving it', async () => {
    vi.useFakeTimers()
    const save = vi.fn()
    const session = createSession(model, [spatial], save)
    await session.start(vi.fn())
    vi.advanceTimersByTime(600)
    session.stop()
    vi.runAllTimers()
    expect(save).not.toHaveBeenCalled()
    expect(session.snapshot().grades).toEqual([])
  })

  it('uses native streaming without playback delays for reduced motion', async () => {
    vi.useFakeTimers()
    const session = createSession(model, [spatial], vi.fn())
    const phases: Phase[] = []
    engine.generate.mockImplementationOnce(async (_, stream) => {
      stream('I moved')
      return generation
    })
    session.setPlayback({ paused: false, reducedMotion: true })
    await session.start(() => phases.push(session.snapshot().phase))
    expect(phases).toContainEqual({ kind: 'answering', text: 'I moved', ready: false })
    expect(session.snapshot().phase.kind).toBe('graded')
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['load', 'generate'])('ignores late callbacks after cancelling during %s', async step => {
    const save = vi.fn()
    const notify = vi.fn()
    const session = createSession(model, [spatial], save)
    const stop = () => {
      session.stop()
      notify.mockClear()
    }
    if (step === 'load') {
      engine.load.mockImplementationOnce(async (_, report) => {
        stop()
        report({ fraction: 1, text: 'Ready' })
      })
    } else {
      engine.generate.mockImplementationOnce(async (_, stream) => {
        stop()
        stream(generation.output)
        return generation
      })
    }
    await session.start(notify)
    if (step === 'load') expect(engine.generate).not.toHaveBeenCalled()
    expect(engine.dispose).toHaveBeenCalled()
    expect(notify).not.toHaveBeenCalled()
    expect(session.snapshot().grades).toEqual([])
    expect(save).not.toHaveBeenCalled()
  })

  it('stops before loading weights when the device is unavailable', async () => {
    vi.mocked(checkDevice).mockResolvedValueOnce('No adapter')
    const save = vi.fn()
    const session = createSession(model, [spatial], save)
    await session.start(vi.fn())
    expect(session.snapshot().phase).toEqual({ kind: 'error', message: 'No adapter' })
    expect(engine.load).not.toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })

  it('cleans up and discards a partial run after a worker failure', async () => {
    const save = vi.fn()
    const session = createSession(model, [spatial, arithmetic], save)
    await session.start(vi.fn())
    session.reveal()
    engine.generate.mockRejectedValueOnce(new Error('GPU lost'))
    session.next()
    await vi.waitFor(() => expect(session.snapshot().phase).toEqual({ kind: 'error', message: 'GPU lost' }))
    expect(engine.dispose).toHaveBeenCalled()
    expect(save).not.toHaveBeenCalled()
  })
})

describe('device history', () => {
  it('stores only the 15 most recent runs and restores questions by reference', () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      setItem: data.set.bind(data), getItem: data.get.bind(data), removeItem: data.delete.bind(data),
    })
    const runs = Array.from({ length: 16 }, (_, i) => ({ ...completedRun, completed: 1000 - i }))
    expect(storeHistory(runs)).toEqual({ recent: runs.slice(0, 15), saved: true })
    const [key, raw] = [...data][0]
    expect(key).toContain(suiteVersion)
    expect(raw).not.toContain(spatial.proof)
    const loaded = loadHistory()
    expect(loaded).toMatchObject(runs.slice(0, 15))
    expect(loaded[0].attempts[0].test).toBe(spatial)
    const first = JSON.parse(raw)[0]
    data.set(key, JSON.stringify([null, { ...first, modelId: 'missing' }, first, { ...first, attempts: [] }]))
    expect(loadHistory()).toMatchObject([completedRun])
    data.set(key, 'invalid')
    expect(loadHistory()).toEqual([])
    storeHistory([])
    expect(data.size).toBe(0)
  })

  it('retains in-memory results when browser storage is blocked', () => {
    const blocked = () => { throw new Error('Storage blocked') }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    expect(loadHistory()).toEqual([])
    expect(storeHistory([completedRun])).toEqual({ recent: [completedRun], saved: false })
    expect(storeHistory([])).toEqual({ recent: [], saved: false })
  })
})
