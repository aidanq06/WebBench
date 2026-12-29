import { checkDevice, createEngine, models, type ChatMessage, type Generation, type Model, type Progress } from '../inference'

export type Turn = {
  prompt: string
  modelId: string
  answer: string
  reasoning?: string
  error?: string
  stopped?: boolean
  stats?: Omit<Generation, 'output'>
}
export type Thread = { id: number; updated: number; turns: Turn[] }
type History = { threads: Thread[]; current: number | null }
type Snapshot = History & {
  saved: boolean
  ready?: string
  active?: Turn
  replacing?: boolean
  progress?: Progress
}

const key = 'webbench.chats.v1'
const blank: History = { threads: [], current: null }

function validTurn(turn: Turn) {
  return typeof turn?.prompt === 'string' && typeof turn.answer === 'string' &&
    models.some(model => model.id === turn.modelId) &&
    (turn.reasoning === undefined || typeof turn.reasoning === 'string') &&
    (turn.error === undefined || typeof turn.error === 'string') &&
    (!turn.stats || (Number.isFinite(turn.stats.seconds) && Number.isFinite(turn.stats.tokens)))
}

function restore(): History {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (!Array.isArray(data?.threads)) return blank
    const threads: Thread[] = data.threads.filter((item: Thread) =>
      Number.isFinite(item?.id) && Number.isFinite(item.updated) &&
      Array.isArray(item.turns) && item.turns.length && item.turns.every(validTurn))
    return { threads, current: threads.some(t => t.id === data.current) ? data.current : null }
  } catch {
    return blank
  }
}

// Only parse the model's leading reasoning block. Keep literal tags in code examples.
function splitOutput(raw: string) {
  let text = raw.trimStart()
  const blocks: string[] = []
  while (text.startsWith('<think>')) {
    const end = text.indexOf('</think>')
    const body = end === -1 ? text.slice(7) : text.slice(7, end)
    const tail = body.lastIndexOf('<')
    const partial = end === -1 && tail >= 0 && '</think>'.startsWith(body.slice(tail))
    blocks.push((partial ? body.slice(0, tail) : body).replaceAll('<think>', '').trim())
    text = end === -1 ? '' : text.slice(end + 8).trimStart()
  }
  return { answer: '<think>'.startsWith(text) ? '' : text, reasoning: blocks.filter(Boolean).join('\n\n') || undefined }
}

export function selectedThread(state: History) {
  return state.threads.find(thread => thread.id === state.current)
}

export function priorTurns(state: Snapshot) {
  const turns = selectedThread(state)?.turns ?? []
  return state.replacing ? turns.slice(0, -1) : turns
}

function messages(turns: Turn[], prompt: string) {
  const result: ChatMessage[] = []
  for (const turn of turns) {
    if (turn.error || turn.stopped || !turn.answer) continue
    result.push({ role: 'user', content: turn.prompt }, { role: 'assistant', content: turn.answer })
  }
  result.push({ role: 'user', content: prompt })
  return result
}

// A chat owns at most one warm worker. Persist completed turns only, keeping
// token updates out of browser storage and chat data out of benchmark history.
export function createChat() {
  let state: Snapshot = { ...restore(), saved: true }
  let engine: ReturnType<typeof createEngine> | undefined
  let request = 0
  const listeners = new Set<() => void>()

  function update(changes: Partial<Snapshot>, persist = false) {
    state = { ...state, ...changes }
    if (persist) {
      const { current, threads } = state
      try {
        if (threads.length) sessionStorage.setItem(key, JSON.stringify({ current, threads }))
        else sessionStorage.removeItem(key)
        state.saved = true
      } catch {
        state.saved = false
      }
    }
    listeners.forEach(listener => listener())
  }

  function finish(turn: Turn) {
    request++
    const now = Date.now()
    const previous = selectedThread(state)
    let id = previous?.id ?? now
    while (!previous && state.threads.some(t => t.id === id)) id++
    const thread = { id, updated: now, turns: [...priorTurns(state), turn] }
    update({
      threads: [thread, ...state.threads.filter(item => item.id !== id)],
      current: id, active: undefined, progress: undefined, replacing: false,
    }, true)
  }

  function release() {
    if (!engine) return
    engine.dispose()
    engine = undefined
    update({ ready: undefined })
    if (state.active) finish({ ...state.active, stopped: true })
  }

  function fail(error: unknown) {
    const message = error instanceof Error ? error.message : 'Couldn’t finish this reply.'
    if (state.active) finish({ ...state.active, error: message })
    release()
  }

  async function send(model: Model, text: string, replace = false) {
    const prompt = text.trim()
    if (!prompt || state.active) return
    if (state.ready !== model.id) release()
    const worker = engine ??= createEngine()
    const ticket = ++request
    const turn = { modelId: model.id, prompt, answer: '' }
    update({ active: turn, replacing: replace })
    const turns = priorTurns(state)
    try {
      if (!state.ready) {
        update({ progress: { fraction: 0, text: 'Checking WebGPU' } })
        const issue = await checkDevice(model)
        if (ticket !== request) return
        if (issue) throw new Error(issue)
        await worker.load(model, progress => {
          if (ticket === request) update({ progress })
        })
        if (ticket !== request) return
        update({ ready: model.id, progress: undefined })
      }
      const { output, ...stats } = await worker.chat(messages(turns, prompt), raw => {
        if (ticket === request) update({ active: { ...turn, ...splitOutput(raw) } })
      })
      if (ticket !== request) return
      const reply = splitOutput(output)
      const error = reply.answer.trim() ? undefined : reply.reasoning
        ? 'The model ran out of room before giving a final answer.'
        : 'The model returned an empty reply. Try again or change models.'
      finish({ ...turn, ...reply, stats, error })
    } catch (error) {
      if (ticket !== request) return
      fail(error)
    }
  }

  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    send,
    release,
    open(current: number | null) {
      if (state.active) release()
      update({ current }, true)
    },
    remove(id: number) {
      if (state.active && id === state.current) release()
      const threads = state.threads.filter(thread => thread.id !== id)
      update({ threads, current: state.current === id ? null : state.current }, true)
    },
  }
}
