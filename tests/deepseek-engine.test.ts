import { afterEach, expect, it, vi } from 'vitest'
import { AutoModelForCausalLM, AutoTokenizer, env, type PreTrainedModel, type PreTrainedTokenizer, type TextStreamer } from '@huggingface/transformers'
import { deepseek } from '../src/inference/catalog'
import { generateDeepSeek, loadDeepSeek } from '../src/inference/deepseek'
import type { Progress } from '../src/inference'

afterEach(() => { vi.restoreAllMocks() })

// Exercise the installed TextStreamer with a tiny vocabulary. Mock only the
// model and tokenizer loaders so the test never fetches model files.
function stubLoaders() {
  const vocabulary = ['prompt', 'Check ', 'the path.\n', '</think>', '\n', 'Answer: ', 'C1', '']
  const tokenizer = Object.assign(vi.fn((input: string) => ({ input_ids: input })), {
    apply_chat_template: vi.fn(([message]) => message.content + '<assistant>'),
    encode: (input: string) => Array.from(input),
    eos_token_id: 7,
    decode: (ids: bigint[]) => ids.map(id => vocabulary[Number(id)]).join(''),
  })
  const generate = vi.fn()
  const loadTokenizer = vi.spyOn(AutoTokenizer, 'from_pretrained')
    .mockResolvedValue(tokenizer as unknown as PreTrainedTokenizer)
  const loadModel = vi.spyOn(AutoModelForCausalLM, 'from_pretrained').mockImplementation(async (name, options) => {
    const file = 'onnx/model_q4f16.onnx'
    const report = options?.progress_callback
    report?.({ status: 'progress', file, name, loaded: 50, total: 100, progress: 50 })
    report?.({ status: 'done', file: 'config.json', name })
    report?.({ status: 'done', file, name })
    return { generate } as unknown as PreTrainedModel
  })
  return { loadTokenizer, loadModel, tokenizer, generate }
}

it('loads only the pinned WebGPU model, reports weight progress and warms up once', async () => {
  const { loadTokenizer, loadModel, generate } = stubLoaders()
  const progress: Progress[] = []
  await loadDeepSeek(value => progress.push(value))
  expect(env.allowLocalModels).toBe(false)
  expect(env.backends.onnx.wasm?.wasmPaths).toMatchObject({
    mjs: expect.stringContaining('ort-wasm-simd-threaded.jsep.mjs'),
    wasm: expect.stringContaining('ort-wasm-simd-threaded.jsep.wasm'),
  })
  expect(loadTokenizer).toHaveBeenCalledWith(deepseek.id, { revision: deepseek.revision })
  expect(loadModel).toHaveBeenCalledWith(deepseek.id, expect.objectContaining({
    revision: deepseek.revision, dtype: 'q4f16', device: 'webgpu',
  }))
  expect(progress.map(item => item.fraction)).toEqual([0, .03, .03 + .83 / 2, .9, .98, 1])
  expect(generate).toHaveBeenCalledExactlyOnceWith({ input_ids: 'Hello', max_new_tokens: 1, do_sample: false })
})

it('streams cumulative text, preserves the closing marker and counts only generated tokens', async () => {
  const { tokenizer, generate } = stubLoaders()
  await loadDeepSeek(vi.fn())
  generate.mockImplementation(({ streamer }: { streamer: TextStreamer }) => {
    streamer.put([[0n, 0n]])
    for (const token of [1n, 2n, 3n, 4n, 5n, 6n, 7n]) streamer.put([[token]])
    streamer.end()
  })
  for (const prompt of ['First', 'Second']) {
    const emit = vi.fn()
    const result = await generateDeepSeek(prompt, emit)
    expect(tokenizer.apply_chat_template).toHaveBeenLastCalledWith([{ role: 'user', content: prompt }],
      { tokenize: false, add_generation_prompt: true })
    expect(generate).toHaveBeenLastCalledWith({
      input_ids: prompt + '<assistant><think>\n', do_sample: false, max_new_tokens: 1024, streamer: expect.anything(),
    })
    expect(emit).toHaveBeenNthCalledWith(1, '<think>\nCheck ')
    expect(emit).toHaveBeenLastCalledWith(result.output)
    expect(result).toEqual({ output: '<think>\nCheck the path.\n</think>\nAnswer: C1', tokens: 7, seconds: expect.any(Number) })
  }
})

it('keeps an unfinished reasoning block open and never duplicates a template prefix', async () => {
  const { generate, tokenizer } = stubLoaders()
  await loadDeepSeek(vi.fn())
  tokenizer.apply_chat_template.mockReturnValueOnce('<assistant><think>\n')
  generate.mockImplementation(({ streamer }: { streamer: TextStreamer }) => {
    streamer.put([[0n]])
    streamer.put([[6n]])
    streamer.end()
  })
  const result = await generateDeepSeek('Question', vi.fn())
  expect(generate).toHaveBeenLastCalledWith(expect.objectContaining({ input_ids: '<assistant><think>\n' }))
  expect(result.output).toBe('<think>\nC1')
  expect(result.tokens).toBe(1)
})

it('uses the R1 template for recent turns and signals when chat history and output are shortened', async () => {
  const { generate, tokenizer } = stubLoaders()
  await loadDeepSeek(vi.fn())
  generate.mockImplementation(({ streamer, max_new_tokens }: { streamer: TextStreamer; max_new_tokens: number }) => {
    streamer.put([[0n]])
    streamer.put([Array(max_new_tokens).fill(1n)])
    streamer.end()
  })
  const result = await generateDeepSeek([
    { role: 'user', content: 'First' }, { role: 'assistant', content: 'a'.repeat(3000) },
    { role: 'user', content: 'Second' }, { role: 'assistant', content: 'Second reply' },
    { role: 'user', content: 'Follow up' },
  ], vi.fn())
  expect(tokenizer.apply_chat_template).toHaveBeenLastCalledWith([
    { role: 'user', content: 'Second' }, { role: 'assistant', content: 'Second reply' },
    { role: 'user', content: 'Follow up' },
  ], { tokenize: false, add_generation_prompt: true })
  expect(generate).toHaveBeenLastCalledWith(expect.objectContaining({
    max_new_tokens: 1536, do_sample: true, temperature: .6,
  }))
  expect(result).toMatchObject({ tokens: 1536, truncated: true, contextTrimmed: true })
})

it('propagates model loading errors without a hosted or CPU retry', async () => {
  const { loadModel, generate } = stubLoaders()
  loadModel.mockRejectedValueOnce(new Error('GPU device lost'))
  const progress = vi.fn()
  await expect(loadDeepSeek(progress)).rejects.toThrow('GPU device lost')
  expect(loadModel).toHaveBeenCalledOnce()
  expect(generate).not.toHaveBeenCalled()
  expect(progress).not.toHaveBeenCalledWith({ fraction: 1, text: 'Ready' })
})
