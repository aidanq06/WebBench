import { AutoModelForCausalLM, AutoTokenizer, env, TextStreamer, type PreTrainedModel, type PreTrainedTokenizer } from '@huggingface/transformers'
import mjs from '../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs?url'
import wasm from '../../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url'
import { deepseek } from './catalog'
import { chatWindow } from './chat'
import type { ChatMessage, Generation, Progress } from './index'

// Each run owns a dedicated worker. Terminating it releases the session and
// cancels downloads, including those started before the model was available.
let session: { tokenizer: PreTrainedTokenizer; model: PreTrainedModel } | undefined

export async function loadDeepSeek(progress: (value: Progress) => void): Promise<void> {
  env.allowLocalModels = false
  // Serve the matching ONNX runtime from this app, even when a CDN is blocked.
  const runtime = env.backends.onnx.wasm
  if (!runtime) throw new Error('WebAssembly runtime unavailable')
  runtime.wasmPaths = { mjs: new URL(mjs, import.meta.url).href, wasm: new URL(wasm, import.meta.url).href }

  const { id, revision, dtype } = deepseek
  progress({ fraction: 0, text: 'Loading the DeepSeek tokenizer' })
  const tokenizer = await AutoTokenizer.from_pretrained(id, { revision })
  progress({ fraction: .03, text: 'Checking model files' })
  let lastUpdate = -Infinity
  const model = await AutoModelForCausalLM.from_pretrained(id, {
    revision, device: 'webgpu', dtype,
    progress_callback(event) {
      // This build has a single weights file. Config files report their own
      // 100% completion, sometimes while the weights are still downloading.
      if (event.status === 'ready' || !event.file.endsWith('.onnx')) return
      if (event.status === 'done') {
        progress({ fraction: .9, text: 'Preparing the GPU' })
      } else if (event.status === 'progress') {
        const now = performance.now()
        if (now - lastUpdate < 150) return
        lastUpdate = now
        const ratio = Math.min(1, event.loaded / (event.total || deepseek.downloadMB * 1e6))
        progress({ fraction: .03 + .83 * ratio, text: 'Loading model weights' })
      }
    },
  })
  progress({ fraction: .98, text: 'Warming up the model' })
  await model.generate({ ...tokenizer('Hello'), max_new_tokens: 1, do_sample: false })
  session = { tokenizer, model }
  progress({ fraction: 1, text: 'Ready' })
}

export async function generateDeepSeek(prompt: string | ChatMessage[], emit: (text: string) => void): Promise<Generation> {
  if (!session) throw new Error('No model loaded')
  const { tokenizer, model } = session
  const input = typeof prompt === 'string'
    ? { messages: [{ role: 'user' as const, content: prompt }], maxTokens: deepseek.maxTokens }
    : await chatWindow(prompt, text => tokenizer.encode(text, { add_special_tokens: false }).length)
  const start = performance.now()
  const chat = tokenizer.apply_chat_template(input.messages, {
    tokenize: false, add_generation_prompt: true,
  })
  if (typeof chat !== 'string') throw new Error('Invalid DeepSeek chat template')

  // R1 recommends starting the assistant turn with this prefix. Keep it in
  // the transcript so a response cut short before </think> cannot earn points.
  const prefix = '<think>\n'
  const inputs = tokenizer(chat.replace(/<think>\s*$/, '') + prefix, { add_special_tokens: false })
  let output = prefix
  let tokens = 0
  let ended = false
  const streamer = new TextStreamer(tokenizer, {
    skip_prompt: true, skip_special_tokens: true,
    token_callback_function: ids => {
      tokens += ids.length
      ended = Number(ids.at(-1)) === tokenizer.eos_token_id
    },
    callback_function: text => {
      output += text
      emit(output)
    },
  })
  const sampling = typeof prompt === 'string' ? { do_sample: false } : { do_sample: true, temperature: .6, top_k: 40 }
  await model.generate({ ...inputs, streamer, ...sampling, max_new_tokens: input.maxTokens })
  const seconds = (performance.now() - start) / 1000
  if (!tokens) throw new Error('Incomplete generation')
  const result: Generation = { output, tokens, seconds }
  if (typeof prompt !== 'string') {
    if (tokens >= input.maxTokens && !ended) result.truncated = true
    if (input.messages.length < prompt.length) result.contextTrimmed = true
  }
  return result
}
