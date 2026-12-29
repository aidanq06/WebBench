import { afterEach, expect, it, vi } from 'vitest'
import { CreateMLCEngine, prebuiltAppConfig } from '@mlc-ai/web-llm'
import { checkDevice, createEngine, deepseek, maxTokens, models, modelURL, type ChatMessage, type Command, type Reply } from '../src/inference'
import { chatWindow } from '../src/inference/chat'
import { generateDeepSeek, loadDeepSeek } from '../src/inference/deepseek'

vi.mock('@mlc-ai/web-llm', async importOriginal => ({
  ...await importOriginal<typeof import('@mlc-ai/web-llm')>(),
  CreateMLCEngine: vi.fn(),
}))
vi.mock('../src/inference/deepseek', () => ({ loadDeepSeek: vi.fn(), generateDeepSeek: vi.fn() }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('uses the pinned ONNX build for R1 and installed WebLLM records for other models', () => {
  expect(new Set(models.map(model => model.id)).size).toBe(7)
  expect(models).toContain(deepseek)
  for (const model of models) {
    if (model.provider === 'deepseek') {
      expect(modelURL(model)).toBe('https://huggingface.co/' + deepseek.id + '/tree/' + deepseek.revision)
      expect(maxTokens(model)).toBe(1024)
      continue
    }
    expect(maxTokens(model)).toBe(160)
    const record = prebuiltAppConfig.model_list.find(item => item.model_id === model.id)
    expect(record?.overrides?.context_window_size).toBe(4096)
    expect(record?.vram_required_MB).toBe(model.vramMB)
    expect(record?.model).toBe(modelURL(model))
    expect(model.downloadMB).toBeGreaterThan(300)
    expect(model.downloadMB).toBeLessThan(2000)
  }
})

function stubGPU(features: string[] = []) {
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', {
    gpu: { requestAdapter: async () => ({
      features: new Set(features),
      limits: { maxComputeWorkgroupStorageSize: 32768, maxStorageBuffersPerShaderStage: 10,
        maxBufferSize: 2 ** 30, maxStorageBufferBindingSize: 2 ** 30 },
    }) },
  })
}

it('checks device compatibility before any model loading', async () => {
  vi.stubGlobal('isSecureContext', false)
  expect(await checkDevice()).toContain('HTTPS')
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', {})
  expect(await checkDevice()).toContain('WebGPU')
  stubGPU()
  expect(await checkDevice(models[0])).toBeNull()
  expect(await checkDevice(models[4])).toContain('16-bit')
  expect(await checkDevice(deepseek)).toContain('DeepSeek R1 needs 16-bit')
  stubGPU(['shader-f16'])
  expect(await checkDevice(deepseek)).toBeNull()
  expect(CreateMLCEngine).not.toHaveBeenCalled()
})

it('releases the setup dialog if the browser hangs checking WebGPU', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', { gpu: { requestAdapter: () => new Promise(() => {}) } })
  const pending = checkDevice()
  await vi.advanceTimersByTimeAsync(15_000)
  expect(await pending).toMatch(/didn’t finish checking WebGPU/)
})

function stubWorker() {
  const thread = { terminate: vi.fn(), postMessage: vi.fn(), onmessage: (_event: { data: Reply }) => {} }
  vi.stubGlobal('Worker', class { constructor() { return thread } })
  return thread
}

it('terminates pending downloads and ignores late progress on cancellation', async () => {
  const thread = stubWorker()
  const engine = createEngine()
  const progress = vi.fn()
  const pending = engine.load(models[0], progress)
  expect(thread.postMessage).toHaveBeenCalledWith({ type: 'load', model: models[0] })
  engine.dispose()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  thread.onmessage({ data: { type: 'progress', value: { fraction: .4, text: 'Late' } } })
  expect(progress).not.toHaveBeenCalled()
  expect(thread.terminate).toHaveBeenCalledOnce()
})

it('reports an engine that fails to start and a download that stops progressing', async () => {
  vi.useFakeTimers()
  const thread = stubWorker()
  const startup = createEngine().load(models[0], vi.fn())
  vi.advanceTimersByTime(45_000)
  await expect(startup).rejects.toThrow(/didn’t start/)
  const download = createEngine().load(models[0], vi.fn())
  const update = () => thread.onmessage({ data: { type: 'progress', value: { fraction: .4, text: 'Loading' } } })
  update()
  vi.advanceTimersByTime(170_000)
  update()
  vi.advanceTimersByTime(170_000)
  expect(thread.terminate).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(10_000)
  await expect(download).rejects.toThrow(/No setup progress/)
  expect(thread.terminate).toHaveBeenCalledTimes(2)
})

it('removes the setup timer when the engine is ready', async () => {
  vi.useFakeTimers()
  const thread = stubWorker()
  const engine = createEngine()
  const pending = engine.load(models[0], vi.fn())
  thread.onmessage({ data: { type: 'ready' } })
  await pending
  expect(vi.getTimerCount()).toBe(0)
  engine.dispose()
})

const conversation: ChatMessage[] = [
  { role: 'user', content: 'Name a moon.' },
  { role: 'assistant', content: 'Europa.' },
  { role: 'user', content: 'Which planet does it orbit?' },
]

it('keeps one chat worker across turns and ignores late tokens after stop', async () => {
  const thread = stubWorker()
  const engine = createEngine()
  const pending = engine.load(models[0], vi.fn())
  thread.onmessage({ data: { type: 'ready' } })
  await pending
  const onText = vi.fn()
  const first = engine.chat(conversation.slice(0, 1), onText)
  const result = { output: 'Europa.', tokens: 2, seconds: .2 }
  thread.onmessage({ data: { type: 'text', value: 'Europa.' } })
  thread.onmessage({ data: { type: 'result', value: result } })
  await expect(first).resolves.toEqual(result)
  const second = engine.chat(conversation, onText)
  expect(thread.postMessage).toHaveBeenCalledTimes(3)
  expect(thread.postMessage).toHaveBeenLastCalledWith({ type: 'chat', messages: conversation })
  engine.dispose()
  await expect(second).rejects.toMatchObject({ name: 'AbortError' })
  thread.onmessage({ data: { type: 'text', value: 'Late' } })
  expect(onText).toHaveBeenCalledExactlyOnceWith('Europa.')
})

it('keeps the latest intact pairs when a thread outgrows the model window', async () => {
  const history = Array.from({ length: 500 }, () => conversation.slice(0, 2)).flat()
  const messages = [...history, ...conversation]
  const count = vi.fn(async () => 850)
  const input = await chatWindow(messages, count)
  expect(input.messages).toEqual(conversation)
  expect(input.maxTokens).toBeGreaterThanOrEqual(1024)
  expect(input.maxTokens + input.messages.length * 850).toBeLessThan(4096)
  expect(count).toHaveBeenCalledTimes(5)
  expect(messages).toHaveLength(1003)
  const long = await chatWindow(conversation, () => 3500)
  expect(long.messages).toEqual(conversation.slice(-1))
  expect(long.maxTokens).toBeGreaterThanOrEqual(256)
  expect(long.maxTokens + 3500).toBeLessThan(4096)
})

async function workerScope() {
  stubGPU()
  const replies: Reply[] = []
  const scope = {
    postMessage: (reply: Reply) => replies.push(reply),
    onmessage: async (_event: { data: Command }) => {},
  }
  vi.stubGlobal('self', scope)
  vi.stubGlobal('caches', { open: vi.fn().mockResolvedValue({}) })
  vi.resetModules()
  await import('../src/inference/worker')
  return { scope, replies }
}

it('routes R1 to Transformers.js with the same streaming worker protocol', async () => {
  const { scope, replies } = await workerScope()
  stubGPU(['shader-f16'])
  const progress = { fraction: .7, text: 'Loading model weights' }
  const result = { output: '<think>Steps</think>C1', tokens: 9, seconds: 1 }
  vi.mocked(loadDeepSeek).mockImplementationOnce(async report => report(progress))
  vi.mocked(generateDeepSeek).mockImplementationOnce(async (_, emit) => { emit(result.output); return result })
  await scope.onmessage({ data: { type: 'load', model: { ...deepseek } } })
  await scope.onmessage({ data: { type: 'generate', prompt: 'Question' } })
  expect(replies.slice(-4)).toEqual([{ type: 'progress', value: progress }, { type: 'ready' },
    { type: 'text', value: result.output }, { type: 'result', value: result }])
  expect(CreateMLCEngine).not.toHaveBeenCalled()
  expect(caches.open).not.toHaveBeenCalled()
})

it('routes an ungraded R1 conversation to the local chat template', async () => {
  const { scope, replies } = await workerScope()
  stubGPU(['shader-f16'])
  const result = { output: '<think>Steps</think>Jupiter.', tokens: 9, seconds: 1 }
  vi.mocked(generateDeepSeek).mockResolvedValueOnce(result)
  await scope.onmessage({ data: { type: 'load', model: deepseek } })
  await scope.onmessage({ data: { type: 'chat', messages: conversation } })
  expect(generateDeepSeek).toHaveBeenCalledWith(conversation, expect.any(Function))
  expect(replies.at(-1)).toEqual({ type: 'result', value: result })
})

it('streams a multi-turn WebLLM reply and explains an oversized message without generating', async () => {
  const { scope, replies } = await workerScope()
  const tokenize = vi.fn(async (text: string) => new Int32Array(text.length))
  const create = vi.fn().mockResolvedValueOnce({}).mockResolvedValue([
    { choices: [{ delta: { content: 'Jupiter' } }] },
    { choices: [{ delta: { content: '.' } }] },
    { choices: [], usage: { completion_tokens: 2 } },
  ])
  vi.mocked(CreateMLCEngine).mockResolvedValueOnce({
    tokenize, chat: { completions: { create } },
  } as unknown as Awaited<ReturnType<typeof CreateMLCEngine>>)
  await scope.onmessage({ data: { type: 'load', model: models[0] } })
  await scope.onmessage({ data: { type: 'chat', messages: conversation } })
  expect(create).toHaveBeenLastCalledWith(expect.objectContaining({
    messages: conversation, stream: true, max_tokens: 1536, extra_body: { enable_thinking: false },
  }))
  expect(tokenize).toHaveBeenCalledTimes(3)
  expect(replies.slice(-3)).toEqual([
    { type: 'text', value: 'Jupiter' }, { type: 'text', value: 'Jupiter.' },
    { type: 'result', value: { output: 'Jupiter.', tokens: 2, seconds: expect.any(Number) } },
  ])
  create.mockResolvedValueOnce([
    { choices: [{ delta: { content: 'An incomplete reply' } }] },
    { choices: [{ delta: {}, finish_reason: 'length' }] },
    { choices: [], usage: { completion_tokens: 1536 } },
  ])
  await scope.onmessage({ data: { type: 'chat', messages: [
    { role: 'user', content: 'Earlier' }, { role: 'assistant', content: 'b'.repeat(3000) }, ...conversation,
  ] } })
  expect(create).toHaveBeenLastCalledWith(expect.objectContaining({ messages: conversation }))
  expect(replies.at(-1)).toMatchObject({ type: 'result', value: { contextTrimmed: true, truncated: true } })
  await scope.onmessage({ data: { type: 'chat', messages: [{ role: 'user', content: 'a'.repeat(5000) }] } })
  expect(replies.at(-1)).toEqual({ type: 'error', message: expect.stringContaining('smaller parts') })
  expect(create).toHaveBeenCalledTimes(3)
})

it('falls back to IndexedDB and explains Cache.add network failures', async () => {
  const { scope, replies } = await workerScope()
  vi.stubGlobal('caches', { open: vi.fn().mockRejectedValue(new Error('Access denied')) })
  vi.stubGlobal('indexedDB', {})
  vi.mocked(CreateMLCEngine).mockRejectedValueOnce(new TypeError("Failed to execute 'add' on 'Cache': Request failed"))
  await scope.onmessage({ data: { type: 'load', model: models[0] } })
  expect(vi.mocked(CreateMLCEngine).mock.calls[0][1]?.appConfig?.cacheBackend).toBe('indexeddb')
  expect(replies.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('Hugging Face') })
})

it('explains blocked browser storage before starting any downloads', async () => {
  const { scope, replies } = await workerScope()
  vi.stubGlobal('caches', { open: vi.fn().mockRejectedValue(new DOMException('Access denied', 'SecurityError')) })
  vi.stubGlobal('indexedDB', undefined)
  await scope.onmessage({ data: { type: 'load', model: models[0] } })
  expect(CreateMLCEngine).not.toHaveBeenCalled()
  expect(replies.at(-1)).toMatchObject({ type: 'error', message: expect.stringContaining('Allow site data') })
})

it('reports setup progress, warms up once, resets context and streams cumulative text with token counts', async () => {
  const { scope, replies } = await workerScope()
  const resetChat = vi.fn()
  const create = vi.fn().mockResolvedValueOnce({}).mockResolvedValue([
    { choices: [{ delta: { content: 'Answer' } }] },
    { choices: [{ delta: { content: ': C1' } }] },
    { choices: [], usage: { completion_tokens: 4 } },
  ])
  vi.mocked(CreateMLCEngine).mockImplementationOnce(async (_, config) => {
    const report = config!.initProgressCallback!
    report({ text: 'Start to fetch params', progress: 0, timeElapsed: 0 })
    report({ text: 'Fetching param cache[2/8]', progress: .25, timeElapsed: 3 })
    report({ text: 'Loading model from cache[1/8]', progress: .125, timeElapsed: 7 })
    report({ text: 'Loading GPU shader modules[4/4]', progress: 1, timeElapsed: 9 })
    return { resetChat, chat: { completions: { create } } } as unknown as Awaited<ReturnType<typeof CreateMLCEngine>>
  })

  await scope.onmessage({ data: { type: 'load', model: models[0] } })
  const progress = replies.filter(reply => reply.type === 'progress').map(reply => reply.value)
  expect(progress[0].fraction).toBe(0)
  expect(progress.at(-1)?.fraction).toBe(1)
  expect(progress.some(p => p.text.includes('2 of 8 files'))).toBe(true)
  expect(progress.every((p, i) => !i || p.fraction >= progress[i - 1].fraction)).toBe(true)
  expect(replies.at(-1)).toEqual({ type: 'ready' })
  for (const prompt of ['First', 'Second']) {
    await scope.onmessage({ data: { type: 'generate', prompt } })
    expect(create).toHaveBeenLastCalledWith(expect.objectContaining({
      messages: [{ role: 'user', content: prompt }],
      stream: true, temperature: 0, seed: 42, max_tokens: 160,
      extra_body: { enable_thinking: false },
    }))
    expect(replies.slice(-3)).toEqual([
      { type: 'text', value: 'Answer' },
      { type: 'text', value: 'Answer: C1' },
      { type: 'result', value: { output: 'Answer: C1', tokens: 4, seconds: expect.any(Number) } },
    ])
  }
  expect(create).toHaveBeenCalledTimes(3)
  expect(resetChat).toHaveBeenCalledTimes(2)
})
