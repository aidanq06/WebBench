import { CreateMLCEngine, type MLCEngine } from '@mlc-ai/web-llm'
import { checkDevice, type Model } from './catalog'
import type { Command, Reply } from './index'

const send = (reply: Reply) => self.postMessage(reply)
const progress = (fraction: number, text: string) => send({ type: 'progress', value: { fraction, text } })
let session: { engine: MLCEngine; model: Model } | undefined

async function load(model: Model) {
  const issue = await checkDevice(model)
  if (issue) return send({ type: 'error', message: issue })

  const engine = await CreateMLCEngine(model.id, {
    initProgressCallback(report) {
      // WebLLM reports each phase from 0 to 1. Reserve the final 25% of the
      // estimated progress for GPU transfer, shader compilation and warmup.
      const { progress: ratio, text } = report
      if (text.startsWith('Loading model')) progress(.75 + .15 * ratio, 'Loading weights into GPU memory')
      else if (text.startsWith('Loading GPU')) progress(.9 + .08 * ratio, 'Preparing the GPU')
      else if (text.startsWith('Fetching')) progress(.75 * ratio, 'Downloading model weights')
      else if (text.startsWith('Start')) progress(0, 'Checking the model cache')
    },
  })
  progress(.98, 'Warming up the model')
  await engine.chat.completions.create({
    messages: [{ role: 'user', content: 'Hello' }],
    max_tokens: 1,
    temperature: 0,
  })
  session = { engine, model }
  progress(1, 'Ready')
  send({ type: 'ready' })
}

async function generate(prompt: string) {
  if (!session) throw new Error('No model loaded')
  const { engine, model } = session
  await engine.resetChat()
  const start = performance.now()
  const stream = await engine.chat.completions.create({
    messages: [{ role: 'user', content: prompt }],
    temperature: 0,
    seed: 42,
    top_p: 1,
    repetition_penalty: 1,
    max_tokens: 160,
    extra_body: model.provider === 'qwen' ? { enable_thinking: false } : undefined,
    stream: true,
    stream_options: { include_usage: true },
  })
  let output = ''
  let tokens: number | undefined
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta.content
    if (text) {
      output += text
      send({ type: 'text', value: output })
    }
    if (chunk.usage) tokens = chunk.usage.completion_tokens
  }
  const seconds = (performance.now() - start) / 1000
  if (tokens === undefined) throw new Error('Incomplete generation')
  send({ type: 'result', value: { output, tokens, seconds } })
}

function describeError(error: unknown) {
  const message = String(error)
  if (/quota|storage space/i.test(message)) {
    return 'There isn’t enough browser storage for this model. Free up space or choose a smaller model.'
  }
  if (/fetch|network|download|HTTP/i.test(message)) {
    return 'Couldn’t download the model or its runtime. Check your connection and try again.'
  }
  if (/device lost|memory|buffer|GPU/i.test(message)) {
    return 'The GPU couldn’t run this model. Close other GPU-heavy apps or choose a smaller model.'
  }
  return 'The local model stopped unexpectedly. Try again or choose a different model.'
}

self.onmessage = async ({ data }: MessageEvent<Command>) => {
  try {
    if (data.type === 'load') await load(data.model)
    else await generate(data.prompt)
  } catch (error) {
    send({ type: 'error', message: describeError(error) })
  }
}
