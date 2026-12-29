import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronDown, CodeXml, Feather, Lightbulb, LockKeyhole, Orbit, Pencil, RotateCcw, Shuffle, Square, SquarePen, Trash2, X } from 'lucide-react'
import { Dialog } from '../components/Dialog'
import { SectionHeader } from '../components/Header'
import { ModelName, sizeText } from '../components/ModelName'
import { Reasoning } from '../components/Report'
import { ChooseModel } from '../components/SetupDialogs'
import { models, type Model, type Progress } from '../inference'
import { CopyButton, MessageBody } from './MessageBody'
import { createChat, priorTurns, type Thread, type Turn } from './session'
import { Resonance } from './Resonance'
import './chat.css'

const ideas = [
  [
    [Orbit, 'Explain a paradox', 'Explain the ship of Theseus paradox using a bicycle. Then ask me what I think.'],
    [Feather, 'Write a story', 'Write a six-sentence story about a lighthouse that only appears at dawn.'],
    [CodeXml, 'Build a timer', 'Write a simple countdown timer in JavaScript. Explain how to stop it.'],
  ],
  [
    [Lightbulb, 'Give me a riddle', 'Give me a short riddle. Wait for my guess before you reveal the answer.'],
    [Orbit, 'Explore space', 'What would a sunset look like on Mars? Explain it in everyday language.'],
    [Feather, 'Write a haiku', 'Write a haiku about the sound of rain on a train window.'],
  ],
  [
    [CodeXml, 'Learn Python', 'Show me a tiny Python program that rolls two dice and prints their sum.'],
    [Lightbulb, 'Brainstorm ideas', 'Suggest three playful weekend projects I could build with a camera and a laptop.'],
    [Orbit, 'Take a field trip', 'Imagine we are diving into the deep sea. Describe three creatures we might meet.'],
  ],
] as const

type Props = { model: Model; selectModel: (model: Model) => void; back: () => void }

function author(turn: Turn) {
  return models.find(item => item.id === turn.modelId)!
}

function Chats({ threads, current, choose, remove, close }: {
  threads: Thread[]; current: number | null; choose: (thread: Thread) => void; remove: (id: number) => void; close: () => void
}) {
  const [deleting, setDeleting] = useState<number>()
  return (
    <Dialog title="Your chats" close={close}>
      {threads.length === 0 && <p>Start a conversation and it will appear here.</p>}
      {threads.map(thread => {
        const title = thread.turns[0].prompt
        const last = thread.turns.at(-1)!
        return (
          <div className="chat-saved" key={thread.id}>
            {deleting === thread.id ? <>
              <span>Delete this chat?</span>
              <button className="plain" onClick={() => setDeleting(undefined)}>Cancel</button>
              <button className="plain" onClick={() => remove(thread.id)}>Delete</button>
            </> : <>
              <button className="option" aria-pressed={thread.id === current} onClick={() => choose(thread)}>
                <span><span>{title}</span><small>{author(last).name} · {new Date(thread.updated).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</small></span>
                {thread.id === current && <Check />}
              </button>
              <button className="round" aria-label={'Delete chat, ' + title.slice(0, 50)}
                title="Delete chat" onClick={() => setDeleting(thread.id)}><Trash2 /></button>
            </>}
          </div>
        )
      })}
      <p className="note">Chats stay in this browser tab and are separate from your benchmark history.</p>
    </Dialog>
  )
}

const Exchange = memo(function Exchange({ turn, live = false, progress, retry, edit }: {
  turn: Turn; live?: boolean; progress?: Progress; retry?: () => void; edit?: () => void
}) {
  const thinking = live && !!turn.reasoning && !turn.answer
  const pending = live && !turn.reasoning && !turn.answer
  const stats = turn.stats
  return (
    <article className="chat-exchange">
      <div className="chat-question">
        {edit && <button className="round" aria-label="Edit message" title="Edit message" onClick={edit}><Pencil /></button>}
        <p dir="auto">{turn.prompt}</p>
      </div>
      <div className="chat-reply" aria-busy={live} aria-live="polite">
        <ModelName model={author(turn)} />
        {pending && <div className="chat-loading" role="status">
          {progress ? <>
            <span>{progress.text}</span>
            {progress.fraction > 0 && <span>{Math.round(progress.fraction * 100)}%</span>}
            <progress aria-label="Model setup" value={progress.fraction || undefined} max={1} />
          </> : <span>Generating…</span>}
        </div>}
        {turn.reasoning && <Reasoning text={turn.reasoning} active={thinking} />}
        {turn.answer && <div dir="auto"><MessageBody text={turn.answer} /></div>}
        {turn.stopped && <p className="chat-note">Stopped</p>}
        {turn.error && <p className="chat-note" role="alert">{turn.error}</p>}
        {!turn.error && stats?.truncated && <p className="chat-note">Reply length reached. Ask the model to continue.</p>}
        {!live && <div className="chat-actions">
          {turn.answer && <CopyButton text={turn.answer} />}
          {retry && <button className={turn.error || turn.stopped ? 'plain' : 'round'} onClick={retry}
            title="Retry with selected model" aria-label="Retry with selected model">
            <RotateCcw />{(turn.error || turn.stopped) && 'Retry'}
          </button>}
          {stats && <span title={stats.tokens + ' generated tokens in ' + stats.seconds.toFixed(2) + ' seconds'}>
            {stats.seconds > 0 && Math.round(stats.tokens / stats.seconds) + ' tok/s'}
          </span>}
        </div>}
      </div>
    </article>
  )
})

export default function Chat({ model, selectModel, back }: Props) {
  const [chat] = useState(createChat)
  const state = useSyncExternalStore(chat.subscribe, chat.snapshot, chat.snapshot)
  const { active, progress, current, threads } = state
  const turns = priorTurns(state)
  const empty = !turns.length && !active
  const [panel, setPanel] = useState<'history' | 'model'>()
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(false)
  const [idea, setIdea] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const origin = useRef<number | null>(null)

  useEffect(() => {
    const leave = () => chat.release()
    window.addEventListener('pagehide', leave)
    if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [chat])

  useLayoutEffect(() => {
    const field = input.current!
    field.style.height = 'auto'
    field.style.height = field.scrollHeight + 'px'
    if (origin.current !== null && form.current) {
      const dy = origin.current - form.current.getBoundingClientRect().top
      origin.current = null
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        form.current.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }],
          { duration: 380, easing: 'cubic-bezier(.2,.78,.16,1)' })
      }
    }
  }, [draft, empty])

  useLayoutEffect(() => {
    if (follow.current && log.current) log.current.scrollTop = log.current.scrollHeight
  }, [state, draft, editing])

  function bottom() {
    follow.current = true
    setScrolled(false)
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }

  function compose(value: string, edit = false) {
    setDraft(value)
    setEditing(edit)
    input.current?.focus({ preventScroll: true })
  }

  function submit() {
    if (active || !draft.trim()) return
    if (empty) origin.current = form.current!.getBoundingClientRect().top
    bottom()
    void chat.send(model, draft, editing)
    compose('')
  }

  function changeModel(next: Model) {
    if (model !== next) {
      chat.release()
      selectModel(next)
    }
    setPanel(undefined)
  }

  function open(thread?: Thread) {
    if (thread?.id === current) {
      setPanel(undefined)
      return
    }
    chat.open(thread?.id ?? null)
    if (thread) changeModel(author(thread.turns.at(-1)!))
    setPanel(undefined)
    compose('')
    bottom()
  }

  return (
    <>
      <SectionHeader back={back}>
        <div className="chat-tools">
          <button className="plain" title="Chat history" aria-label="Free chat, chat history" aria-haspopup="dialog"
            onClick={() => setPanel('history')}>Free chat <ChevronDown /></button>
          <button className="round" title="New chat" aria-label="New chat" onClick={() => open()}><SquarePen /></button>
        </div>
      </SectionHeader>
      <main className={'chat-page' + (empty ? ' chat-empty' : '')}>
        {empty ? (
          <div className="chat-welcome">
            <Resonance active={!!draft.trim()} />
            <h1>What’s on your mind?</h1>
          </div>
        ) : (
          <div className="chat-scroll" ref={log} role="region" aria-label="Conversation" tabIndex={0}
            onScroll={e => {
              const node = e.currentTarget
              follow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 48
              setScrolled(!follow.current)
            }}>
            <div className="chat-log" key={current}>
              {turns.map((turn, index) => {
                const last = !active && index === turns.length - 1
                return <Exchange key={index} turn={turn}
                  retry={last && !editing ? () => { bottom(); void chat.send(model, turn.prompt, true) } : undefined}
                  edit={last && !editing ? () => compose(turn.prompt, true) : undefined} />
              })}
              {active && <Exchange key={turns.length} turn={active} live progress={progress} />}
            </div>
          </div>
        )}
        <div className="chat-dock">
          {!empty && scrolled && <button className="round chat-bottom" aria-label="Scroll to latest message" onClick={bottom}><ArrowDown /></button>}
          <form className="chat-composer" ref={form} onSubmit={e => { e.preventDefault(); submit() }}>
            {editing && <div className="chat-edit">
              Editing last message
              <button type="button" className="round" aria-label="Cancel edit" onClick={() => compose('')}><X /></button>
            </div>}
            <textarea aria-label="Message" placeholder="Ask anything" rows={1} ref={input}
              value={draft} onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  submit()
                }
              }} />
            <div className="chat-controls">
              <button type="button" className="plain chat-model" onClick={() => setPanel('model')} disabled={!!active}
                aria-label={'Choose model, ' + model.name + ' ' + model.size} aria-haspopup="dialog">
                <ModelName model={model} /><ChevronDown />
              </button>
              {state.ready !== model.id && !active &&
                <span className="chat-size">{sizeText(model.downloadMB)} first download</span>}
              {active ? (
                <button type="button" className="round chat-send" key="stop" onClick={chat.release}
                  aria-label="Stop generating" title="Stop"><Square fill="currentColor" /></button>
              ) : (
                <button type="submit" className="round chat-send" key="send" disabled={!draft.trim()}
                  title="Send message" aria-label="Send message"><ArrowUp /></button>
              )}
            </div>
          </form>
          {empty && <div className="chat-ideas" aria-label="Conversation starters" role="group">
            {ideas[idea].map(([Icon, label, text]) => (
              <button className="plain" key={label} onClick={() => compose(text)} title={text}><Icon />{label}</button>
            ))}
            <button className="round" aria-label="More ideas" title="More ideas"
              onClick={() => setIdea((idea + 1) % ideas.length)}><Shuffle /></button>
          </div>}
        </div>
        <div className="chat-foot">
          {!state.saved ? <span role="alert">Chat storage unavailable. Copy replies before leaving.</span>
            : !empty && turns.at(-1)?.stats?.contextTrimmed ? 'This model is using only the most recent messages.'
            : <><LockKeyhole /> Messages stay on this device</>}
        </div>
      </main>
      {panel === 'model' && <ChooseModel model={model} select={changeModel} close={() => setPanel(undefined)} />}
      {panel === 'history' && <Chats threads={threads} current={current} choose={open} remove={id => {
        if (id === current) compose('')
        chat.remove(id)
      }} close={() => setPanel(undefined)} />}
    </>
  )
}
