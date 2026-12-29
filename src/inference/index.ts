import type { Model } from './catalog'

export { checkDevice, models, type Model } from './catalog'

export type Progress = { fraction: number; text: string }
export type Generation = { output: string; tokens: number; seconds: number }

export type Command = { type: 'load'; model: Model } | { type: 'generate'; prompt: string }
export type Reply =
  | { type: 'progress'; value: Progress }
  | { type: 'ready' }
  | { type: 'text'; value: string }
  | { type: 'result'; value: Generation }
  | { type: 'error'; message: string }

// One worker and one outstanding request per run. Termination also cancels
// pending downloads, even if WebLLM has not returned an engine handle yet.
export function createEngine() {
  let worker: Worker | undefined
  let pending: ((error: Error) => void) | undefined
  let stopped = false
  const abort = () => new DOMException('Run stopped', 'AbortError')

  function dispose(reason: Error = abort()) {
    stopped = true
    worker?.terminate()
    worker = undefined
    pending?.(reason)
    pending = undefined
  }

  function request<T>(command: Command, handle: (reply: Reply, done: (value: T) => void) => void) {
    return new Promise<T>((resolve, reject) => {
      if (stopped) throw abort()
      if (pending) throw new Error('Wait for the current request to finish.')
      if (command.type === 'load') {
        if (worker) throw new Error('A model is already loaded.')
        worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
        worker.onerror = () => dispose(new Error('The local engine stopped. Reload the page or try a smaller model.'))
        worker.onmessageerror = () => dispose(new Error('The local engine returned an unreadable message.'))
      }
      if (!worker) throw new Error('Load a model before starting a test.')
      pending = reject
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (stopped) return
        if (data.type === 'error') return dispose(new Error(data.message))
        handle(data, value => {
          pending = undefined
          resolve(value)
        })
      }
      worker.postMessage(command)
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
      return request<Generation>({ type: 'generate', prompt }, (reply, done) => {
        if (reply.type === 'text') onText(reply.value)
        if (reply.type === 'result') done(reply.value)
      })
    },
    dispose: () => dispose(),
  }
}
