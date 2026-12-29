import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createChat, priorTurns, selectedThread } from '../src/chat/session'
import { checkDevice, createEngine, deepseek, models } from '../src/inference'

vi.mock(import('../src/inference'), async original => ({
  ...await original(),
  createEngine: vi.fn(),
  checkDevice: vi.fn(),
}))

const qwen = models[0]
const stats = { tokens: 8, seconds: 0.5 }
const storage = new Map<string, string>()

function queueWorker(output = 'Europa') {
  type Engine = ReturnType<typeof createEngine>
  const worker = {
    load: vi.fn<Engine['load']>().mockResolvedValue(undefined),
    chat: vi.fn<Engine['chat']>().mockResolvedValue({ output, ...stats }),
    generate: vi.fn<Engine['generate']>(),
    dispose: vi.fn<Engine['dispose']>(),
  }
  vi.mocked(createEngine).mockReturnValueOnce(worker)
  return worker
}

beforeEach(() => {
  vi.mocked(checkDevice).mockResolvedValue(null)
  vi.stubGlobal('sessionStorage', {
    getItem: storage.get.bind(storage), setItem: storage.set.bind(storage), removeItem: storage.delete.bind(storage),
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
  storage.clear()
})

describe('local chat', () => {
  it('keeps consecutive reasoning blocks out of the next model’s context', async () => {
    const chat = createChat()
    const worker = queueWorker('<think>First</think>\n<think>Second</think>\nMars')
    await chat.send(deepseek, 'Name a planet')
    expect(priorTurns(chat.snapshot())[0]).toMatchObject({ answer: 'Mars', reasoning: 'First\n\nSecond' })
    await chat.send(deepseek, 'How many moons?')
    expect(worker.chat.mock.calls[1][0][1]).toEqual({ role: 'assistant', content: 'Mars' })
  })

  it('retains the thread title while regenerating the first reply', async () => {
    const chat = createChat()
    const worker = queueWorker()
    await chat.send(qwen, 'First')
    worker.chat.mockImplementationOnce(async () => {
      expect(selectedThread(chat.snapshot())?.turns[0].prompt).toBe('First')
      expect(priorTurns(chat.snapshot())).toEqual([])
      return { output: 'Second response', ...stats }
    })
    await chat.send(qwen, 'Revised', true)
    expect(priorTurns(chat.snapshot())).toMatchObject([{ prompt: 'Revised', answer: 'Second response' }])
  })

  it('streams reasoning separately and sends only completed answers to a warm model', async () => {
    const chat = createChat()
    const worker = queueWorker('Jupiter')
    const notify = vi.fn()
    const unsubscribe = chat.subscribe(notify)
    worker.chat.mockImplementationOnce(async (_, emit) => {
      emit('<thi')
      expect(chat.snapshot().active?.answer).toBe('')
      emit('<think>Recall a moon</th')
      expect(chat.snapshot().active).toMatchObject({ reasoning: 'Recall a moon', answer: '' })
      const output = '<think>Recall a moon</think> Europa'
      emit(output)
      expect(chat.snapshot().active?.answer).toBe('Europa')
      expect(storage.size).toBe(0)
      return { output, ...stats }
    })
    await chat.send(deepseek, '  ')
    expect(createEngine).not.toHaveBeenCalled()
    const first = chat.send(deepseek, ' Name a moon. ')
    await chat.send(deepseek, 'Duplicate')
    await first
    expect(notify).toHaveBeenCalled()
    unsubscribe()
    notify.mockClear()
    await chat.send(deepseek, 'Which planet?')
    expect(notify).not.toHaveBeenCalled()
    expect(worker.chat.mock.calls[1][0]).toEqual([
      { role: 'user', content: 'Name a moon.' },
      { role: 'assistant', content: 'Europa' },
      { role: 'user', content: 'Which planet?' },
    ])
    expect(selectedThread(chat.snapshot())?.turns[0]).toMatchObject({ reasoning: 'Recall a moon', answer: 'Europa', stats })
    expect(worker.generate).not.toHaveBeenCalled()
    expect(worker.load).toHaveBeenCalledOnce()
    expect(checkDevice).toHaveBeenCalledOnce()
    expect(chat.snapshot().ready).toBe(deepseek.id)
    chat.release()
    chat.release()
    expect(worker.dispose).toHaveBeenCalledOnce()
    expect(chat.snapshot().ready).toBeUndefined()
  })

  it('unloads the previous model when a different one continues the conversation', async () => {
    const chat = createChat()
    const first = queueWorker()
    const second = queueWorker('Jupiter')
    await chat.send(qwen, 'Name a moon.')
    await chat.send(deepseek, 'Which planet?')
    expect(first.dispose).toHaveBeenCalledOnce()
    expect(second.load).toHaveBeenCalledWith(deepseek, expect.any(Function))
    expect(second.chat.mock.calls[0][0]).toHaveLength(3)
    expect(selectedThread(chat.snapshot())?.turns.map(t => t.modelId)).toEqual([qwen.id, deepseek.id])
  })

  it('cancels setup and ignores late progress and errors from the cancelled download', async () => {
    const chat = createChat()
    const first = queueWorker()
    queueWorker()
    first.load.mockImplementationOnce(async (_, report) => {
      report({ fraction: .2, text: 'Fetching' })
      expect(chat.snapshot().progress?.fraction).toBe(.2)
      chat.release()
      await chat.send(qwen, 'Try again')
      report({ fraction: .8, text: 'Late' })
      throw new Error('Late failure')
    })
    await chat.send(deepseek, 'Cancel this')
    expect(first.dispose).toHaveBeenCalledOnce()
    expect(first.chat).not.toHaveBeenCalled()
    expect(chat.snapshot()).toMatchObject({ ready: qwen.id, active: undefined, progress: undefined })
    expect(selectedThread(chat.snapshot())?.turns).toMatchObject([{ stopped: true }, { answer: 'Europa' }])
  })

  it('cancels a pending device check when opening a new chat', async () => {
    const chat = createChat()
    const worker = queueWorker()
    const pending = chat.send(qwen, 'Cancel before loading')
    chat.open(null)
    await pending
    expect(worker.dispose).toHaveBeenCalledOnce()
    expect(worker.load).not.toHaveBeenCalled()
    expect(chat.snapshot()).toMatchObject({ current: null, active: undefined, progress: undefined })
  })

  it('keeps a partial reply after stopping but excludes it and late tokens from future turns', async () => {
    const chat = createChat()
    const first = queueWorker()
    const second = queueWorker()
    first.chat.mockImplementationOnce(async (_, emit) => {
      emit('Partial')
      chat.release()
      await chat.send(qwen, 'Another question')
      emit('Late')
      return { output: 'Stale answer', ...stats }
    })
    await chat.send(qwen, 'Stop this')
    expect(first.dispose).toHaveBeenCalledOnce()
    expect(second.chat.mock.calls[0][0]).toEqual([{ role: 'user', content: 'Another question' }])
    expect(selectedThread(chat.snapshot())?.turns).toMatchObject([{ answer: 'Partial', stopped: true }, { answer: 'Europa' }])
    expect(chat.snapshot().active).toBeUndefined()
  })

  it('replaces a failed turn on retry and keeps the conversation before it intact', async () => {
    const chat = createChat()
    const first = queueWorker()
    const second = queueWorker('Jupiter')
    await chat.send(qwen, 'Name a moon')
    first.chat.mockRejectedValueOnce(new Error('Device lost'))
    await chat.send(qwen, 'Which planet?')
    expect(first.dispose).toHaveBeenCalledOnce()
    expect(selectedThread(chat.snapshot())?.turns[1].error).toBe('Device lost')
    await chat.send(qwen, 'Which planet?', true)
    expect(second.chat.mock.calls[0][0]).toEqual(first.chat.mock.calls[1][0])
    expect(selectedThread(chat.snapshot())?.turns.map(t => t.answer)).toEqual(['Europa', 'Jupiter'])
  })

  it('omits unfinished reasoning and failed prompts from subsequent context', async () => {
    const chat = createChat()
    const worker = queueWorker('For example, `<think>`')
    worker.chat.mockResolvedValueOnce({ output: '<think>Not done', ...stats, truncated: true })
    await chat.send(deepseek, 'Unfinished')
    expect(selectedThread(chat.snapshot())?.turns[0]).toMatchObject({ answer: '', reasoning: 'Not done', error: expect.any(String) })
    await chat.send(deepseek, 'Example')
    expect(worker.chat.mock.calls[1][0]).toEqual([{ role: 'user', content: 'Example' }])
    expect(selectedThread(chat.snapshot())?.turns[1].answer).toBe('For example, `<think>`')
  })

  it('rejects unsupported devices before loading and allows another attempt', async () => {
    const chat = createChat()
    vi.mocked(checkDevice).mockResolvedValueOnce('No WebGPU')
    const blocked = queueWorker()
    queueWorker()
    await chat.send(qwen, 'Hello')
    expect(blocked.load).not.toHaveBeenCalled()
    expect(blocked.dispose).toHaveBeenCalledOnce()
    expect(selectedThread(chat.snapshot())?.turns[0].error).toBe('No WebGPU')
    await chat.send(qwen, 'Hello', true)
    expect(selectedThread(chat.snapshot())?.turns).toMatchObject([{ answer: 'Europa' }])
  })

  it('ignores late events from a previous turn on the same worker', async () => {
    const chat = createChat()
    const worker = queueWorker()
    await chat.send(qwen, 'First')
    const emitFirst = worker.chat.mock.calls[0][1]
    worker.chat.mockImplementationOnce(async (_, emit) => {
      emit('Second answer')
      emitFirst('Stale')
      expect(chat.snapshot().active?.answer).toBe('Second answer')
      return { output: 'Second answer', ...stats }
    })
    await chat.send(qwen, 'Second')
    expect(selectedThread(chat.snapshot())?.turns[1].answer).toBe('Second answer')
  })
})

describe('chat history', () => {
  it('restores independent threads in the tab and removes the storage key after the last deletion', async () => {
    vi.useFakeTimers()
    const chat = createChat()
    const worker = queueWorker()
    await chat.send(qwen, 'One')
    const first = chat.snapshot().current!
    chat.open(null)
    await chat.send(qwen, 'Two')
    const second = chat.snapshot().current!
    expect(second).not.toBe(first)
    expect(worker.chat.mock.calls[1][0]).toEqual([{ role: 'user', content: 'Two' }])
    chat.open(first)
    const restored = createChat()
    expect(restored.snapshot().ready).toBeUndefined()
    expect(selectedThread(restored.snapshot())?.turns[0].prompt).toBe('One')
    restored.remove(second)
    expect(restored.snapshot().current).toBe(first)
    restored.remove(first)
    expect(restored.snapshot()).toMatchObject({ current: null, threads: [] })
    expect(storage.size).toBe(0)
  })

  it('discards invalid history and missing models without losing valid chats', async () => {
    const chat = createChat()
    queueWorker()
    await chat.send(qwen, 'Keep me')
    const [key, raw] = [...storage][0]
    const { threads } = JSON.parse(raw)
    const invalid = { id: 1, updated: 1, turns: [{ modelId: 'unknown', prompt: 'p', answer: 'a' }] }
    storage.set(key, JSON.stringify({ current: 1, threads: [null, invalid, ...threads] }))
    expect(createChat().snapshot()).toMatchObject({ current: null, threads })
    storage.set(key, '{')
    expect(createChat().snapshot()).toMatchObject({ current: null, threads: [] })
  })

  it('keeps the chat usable in memory when storage is blocked', async () => {
    const blocked = () => { throw new Error('Storage blocked') }
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
    const chat = createChat()
    queueWorker()
    await chat.send(qwen, 'Hello')
    expect(chat.snapshot().saved).toBe(false)
    expect(selectedThread(chat.snapshot())?.turns[0].answer).toBe('Europa')
    chat.remove(chat.snapshot().current!)
    expect(chat.snapshot()).toMatchObject({ current: null, threads: [], saved: false })
  })

  it('stops an active turn when deleting its chat without resurrecting it', async () => {
    const chat = createChat()
    const worker = queueWorker()
    await chat.send(qwen, 'One')
    worker.chat.mockImplementationOnce(async (_, emit) => {
      chat.remove(chat.snapshot().current!)
      emit('Too late')
      return { output: 'Stale', ...stats }
    })
    await chat.send(qwen, 'Two')
    expect(worker.dispose).toHaveBeenCalledOnce()
    expect(chat.snapshot()).toMatchObject({ current: null, threads: [], active: undefined })
    expect(storage.size).toBe(0)
  })
})
