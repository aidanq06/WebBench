import type { AppConfig, MLCEngine } from '@mlc-ai/web-llm'
import { checkDevice, maxTokens, type Model } from './catalog'
import { ChatInputError, chatWindow, tooLong } from './chat'
import type { ChatMessage, Command, Generation, Reply } from './index'

const send = (reply: Reply) => self.postMessage(reply)
const progress = (fraction: number, text: string) => send({ type: 'progress', value: { fraction, text } })
type Generate = (prompt: string | ChatMessage[], emit: (text: string) => void) => Promise<Generation>
let generate: Generate | undefined

// Some browsers allow WebGPU and IndexedDB in a worker but deny CacheStorage.
// Pick one backend before WebLLM starts so a retry can reuse partial downloads.
async function storageConfig(prebuiltAppConfig: AppConfig): Promise<AppConfig> {
  try {
    await caches.open('webllm/config')
    return prebuiltAppConfig
  } catch {
    if (!globalThis.indexedDB) throw new DOMException('Browser storage unavailable', 'SecurityError')
    return { ...prebuiltAppConfig, cacheBackend: 'indexeddb' }
  }
}

async function load(model: Model) {
  progress(0, 'Checking the GPU in the local engine')
  const issue = await checkDevice(model)
  if (issue) return send({ type: 'error', message: issue })

  // One engine per worker. Keep the other runtime out of this download.
  if (model.provider === 'deepseek') {
    progress(0, 'Starting Transformers.js')
    const { loadDeepSeek, generateDeepSeek } = await import('./deepseek')
    await loadDeepSeek(value => send({ type: 'progress', value }))
    generate = generateDeepSeek
  } else {
    progress(0, 'Starting WebLLM')
    const engine = await loadWebLLM(model)
    generate = (prompt, emit) => generateWebLLM(engine, model, prompt, emit)
  }
  send({ type: 'ready' })
}

async function loadWebLLM(model: Model) {
  const { CreateMLCEngine, prebuiltAppConfig } = await import('@mlc-ai/web-llm')
  progress(0, 'Opening browser storage')
  const appConfig = await storageConfig(prebuiltAppConfig)
  // WebLLM downloads the config, runtime and tokenizer before it emits its
  // first progress event. Show an indeterminate state until that event.
  progress(0, 'Loading model settings and runtime')
  const engine = await CreateMLCEngine(model.id, {
    appConfig,
    initProgressCallback(report) {
      // WebLLM reports 0 to 1 separately for shards, transfer and shaders.
      const { progress: ratio, text } = report
      if (text.startsWith('Start')) progress(.05, 'Checking model files')
      else if (text.startsWith('Fetching')) {
        const files = text.match(/\[(\d+)\/(\d+)\]/)
        const count = files ? ' · ' + files[1] + ' of ' + files[2] + ' files' : ''
        progress(.05 + .7 * ratio, 'Downloading model weights' + count)
      } else if (text.startsWith('Loading model')) progress(.75 + .15 * ratio, 'Loading weights into GPU memory')
      else if (text.startsWith('Loading GPU')) progress(.9 + .08 * ratio, 'Preparing the GPU')
    },
  })
  progress(.98, 'Warming up the model')
  await engine.chat.completions.create({
    messages: [{ role: 'user', content: 'Hello' }],
    max_tokens: 1,
    temperature: 0,
  })
  progress(1, 'Ready')
  return engine
}

async function generateWebLLM(engine: MLCEngine, model: Model, prompt: string | ChatMessage[], emit: (text: string) => void) {
  // WebLLM reuses its cache only if the supplied history exactly matches.
  // Measured benchmark questions always start in isolation.
  if (typeof prompt === 'string') await engine.resetChat()
  const input = typeof prompt === 'string'
    ? { messages: [{ role: 'user' as const, content: prompt }], maxTokens: maxTokens(model) }
    : await chatWindow(prompt, async text => (await engine.tokenize(text)).length)
  const start = performance.now()
  const stream = await engine.chat.completions.create({
    messages: input.messages,
    ...(typeof prompt === 'string'
      ? { temperature: 0, seed: 42, top_p: 1, repetition_penalty: 1 }
      : { temperature: .65, top_p: .9, repetition_penalty: 1.05 }),
    max_tokens: input.maxTokens,
    extra_body: model.provider === 'qwen' ? { enable_thinking: false } : undefined,
    stream: true,
    stream_options: { include_usage: true },
  })
  let output = ''
  let tokens: number | undefined
  let truncated = false
  for await (const chunk of stream) {
    if (chunk.choices[0]?.finish_reason === 'length') truncated = true
    const text = chunk.choices[0]?.delta.content
    if (text) {
      output += text
      emit(output)
    }
    if (chunk.usage) tokens = chunk.usage.completion_tokens
  }
  const seconds = (performance.now() - start) / 1000
  if (tokens === undefined) throw new Error('Incomplete generation')
  const result: Generation = { output, tokens, seconds }
  if (typeof prompt !== 'string') {
    if (truncated) result.truncated = true
    if (input.messages.length < prompt.length) result.contextTrimmed = true
  }
  return result
}

function describeError(error: unknown) {
  if (error instanceof ChatInputError) return error.message
  if (error instanceof Error && error.name === 'ContextWindowSizeExceededError') return tooLong
  const message = String(error)
  if (/quota|storage space/i.test(message)) {
    return 'There isn’t enough browser storage for this model. Free up space or choose a smaller model.'
  }
  if (/securityerror|notallowederror|caches is not defined|indexeddb is not defined|access to storage/i.test(message)) {
    return 'The browser blocked storage for model files. Allow site data for WebBench and retry in a regular browser window.'
  }
  // Cache.add() wraps HTTP errors as "Request failed" in Chromium.
  if (/fetch|network|download|HTTP|request failed|load failed|cache\.add|locate file|remote file/i.test(message)) {
    return 'Couldn’t download the model or runtime. Check your connection and access to Hugging Face, then retry.'
  }
  if (/WebAssembly|CompileError/i.test(message)) {
    return 'The browser couldn’t load the WebAssembly runtime. Try a current version of Chrome or Edge with WebAssembly enabled.'
  }
  if (/device lost|memory|buffer|GPU/i.test(message)) {
    return 'The GPU couldn’t run this model. Close other GPU-heavy apps or choose a smaller model.'
  }
  return 'The local model stopped unexpectedly. Try again or choose a different model.'
}

self.onmessage = async ({ data }: MessageEvent<Command>) => {
  try {
    if (data.type === 'load') await load(data.model)
    else {
      if (!generate) throw new Error('No model loaded')
      const prompt = data.type === 'chat' ? data.messages : data.prompt
      const value = await generate(prompt, text => send({ type: 'text', value: text }))
      send({ type: 'result', value })
    }
  } catch (error) {
    console.error('Local inference failed', error)
    send({ type: 'error', message: describeError(error) })
  }
}
