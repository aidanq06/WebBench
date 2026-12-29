import type { Model } from './catalog'

export { checkDevice, deepseek, maxTokens, models, modelURL, type Model } from './catalog'

export type Progress = { fraction: number; text: string }
export type Generation = { output: string; tokens: number; seconds: number; truncated?: boolean; contextTrimmed?: boolean }
export type ChatMessage = { role: 'user' | 'assistant'; content: string }

type Completion = { type: 'generate'; prompt: string } | { type: 'chat'; messages: ChatMessage[] }
export type Command = { type: 'load'; model: Model } | Completion
export type Reply =
  | { type: 'progress'; value: Progress }
  | { type: 'ready' }
  | { type: 'text'; value: string }
  | { type: 'result'; value: Generation }
  | { type: 'error'; message: string }

// One worker and one outstanding request per engine. Termination also cancels
// pending downloads, even if WebLLM has not returned an engine handle yet.
export function createEngine() {
  let worker: Worker | undefined
  let pending: ((error: Error) => void) | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  const abort = () => new DOMException('Run stopped', 'AbortError')

  function dispose(reason: Error = abort()) {
    clearTimeout(timer)
    stopped = true
    worker?.terminate()
    worker = undefined
    pending?.(reason)
    pending = undefined
  }

  // A worker may stall while importing its bundle or waiting for a remote
  // file. Reset on activity rather than imposing a total model download limit.
  function watchLoad(starting: boolean) {
    clearTimeout(timer)
    timer = setTimeout(() => dispose(new Error(starting
      ? 'The local engine didn’t start. Check that WebBench is still running and reload this page.'
      : 'No setup progress for three minutes. Check your connection and retry. Cached files can be reused.'
    )), starting ? 45_000 : 180_000)
  }

  function request<T>(command: Command, handle: (reply: Reply, done: (value: T) => void) => void) {
    return new Promise<T>((resolve, reject) => {
      if (stopped) throw abort()
      if (pending) throw new Error('Wait for the current request to finish.')
      if (command.type === 'load') {
        if (worker) throw new Error('A model is already loaded.')
        try {
          worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
        } catch {
          throw new Error('This browser couldn’t start a worker. Open WebBench in a regular browser tab over HTTPS or localhost.')
        }
        worker.onerror = () => dispose(new Error('The local engine stopped. Check that WebBench is running, then reload this page.'))
        worker.onmessageerror = () => dispose(new Error('The local engine returned an unreadable message.'))
      }
      if (!worker) throw new Error('Load a model before sending a prompt.')
      pending = reject
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (stopped || !pending) return
        if (data.type === 'error') return dispose(new Error(data.message))
        if (data.type === 'progress') watchLoad(false)
        handle(data, value => {
          clearTimeout(timer)
          pending = undefined
          resolve(value)
        })
      }
      if (command.type === 'load') watchLoad(true)
      try {
        worker.postMessage(command)
      } catch {
        dispose(new Error('Couldn’t reach the local engine. Reload this page and try again.'))
      }
    })
  }

  function complete(command: Completion, onText: (output: string) => void) {
    return request<Generation>(command, (reply, done) => {
      if (reply.type === 'text') onText(reply.value)
      if (reply.type === 'result') done(reply.value)
    })
  }

  return {
    load(model: Model, onProgress: (value: Progress) => void) {
      return request<void>({ type: 'load', model }, (reply, done) => {
        if (reply.type === 'progress') onProgress(reply.value)
        if (reply.type === 'ready') done()
      })
    },
    generate(prompt: string, onText: (output: string) => void) {
      return complete({ type: 'generate', prompt }, onText)
    },
    chat(messages: ChatMessage[], onText: (output: string) => void) {
      return complete({ type: 'chat', messages }, onText)
    },
    dispose: () => dispose(),
  }
}
