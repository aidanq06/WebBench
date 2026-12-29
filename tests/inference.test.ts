import { afterEach, expect, it, vi } from 'vitest'
import { CreateMLCEngine, prebuiltAppConfig } from '@mlc-ai/web-llm'
import { checkDevice, createEngine, models, type Command, type Reply } from '../src/inference'

vi.mock('@mlc-ai/web-llm', async importOriginal => ({
  ...await importOriginal<typeof import('@mlc-ai/web-llm')>(),
  CreateMLCEngine: vi.fn(),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('only offers IDs and memory estimates present in the installed WebLLM release', () => {
  expect(new Set(models.map(model => model.id)).size).toBe(6)
  for (const model of models) {
    const record = prebuiltAppConfig.model_list.find(item => item.model_id === model.id)
    expect(record?.vram_required_MB).toBe(model.vramMB)
    expect(record?.model).toBe('https://huggingface.co/mlc-ai/' + model.id)
    expect(model.downloadMB).toBeGreaterThan(300)
    expect(model.downloadMB).toBeLessThan(2000)
  }
})

function stubGPU() {
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', {
    gpu: { requestAdapter: async () => ({
      features: new Set(),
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
  expect(CreateMLCEngine).not.toHaveBeenCalled()
})

it('terminates pending downloads and ignores late progress on cancellation', async () => {
  const thread = { terminate: vi.fn(), postMessage: vi.fn(), onmessage: (_event: { data: Reply }) => {} }
  vi.stubGlobal('Worker', class { constructor() { return thread } })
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

it('warms up once, resets context and streams cumulative text with measured token counts', async () => {
  stubGPU()
  const replies: Reply[] = []
  const scope = {
    postMessage: (reply: Reply) => replies.push(reply),
    onmessage: async (_event: { data: Command }) => {},
  }
  vi.stubGlobal('self', scope)
  const resetChat = vi.fn()
  const create = vi.fn().mockResolvedValueOnce({}).mockResolvedValue([
    { choices: [{ delta: { content: 'Answer' } }] },
    { choices: [{ delta: { content: ': C1' } }] },
    { choices: [], usage: { completion_tokens: 4 } },
  ])
  vi.mocked(CreateMLCEngine).mockResolvedValue({
    resetChat,
    chat: { completions: { create } },
  } as unknown as Awaited<ReturnType<typeof CreateMLCEngine>>)

  await import('../src/inference/worker')
  await scope.onmessage({ data: { type: 'load', model: models[0] } })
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
