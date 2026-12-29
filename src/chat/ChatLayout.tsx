import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Menu, PanelLeft, Search, SquarePen, Trash2, X } from 'lucide-react'
import { SectionHeader } from '../components/Header'
import { Dialog } from '../components/Dialog'
import { models } from '../inference'
import type { Thread } from './session'
import './sidebar.css'

const compact = '(max-width: 760px)'
const preference = 'webbench.chatSidebar'
const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' })

type Props = {
  threads: Thread[]
  current: number | null
  pending?: string
  choose: (thread?: Thread) => void
  remove: (id: number) => void
  back: () => void
  children: ReactNode
}

function startsCollapsed() {
  try { return localStorage.getItem(preference) === 'collapsed' } catch { return false }
}

function Drawer({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const drawer = ref.current!
    drawer.showModal()
    return () => drawer.close()
  }, [])
  return (
    <dialog className="history-drawer" aria-label="Chat history" ref={ref}
      onCancel={close} onClick={e => { if (e.target === ref.current) close() }}>
      {children}
    </dialog>
  )
}

function History({ threads, current, pending, choose, remove, back, close }: Omit<Props, 'children'> & { close: () => void }) {
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState<Thread>()
  const term = query.trim().toLowerCase()
  const matches = useMemo(() => term
    ? threads.filter(thread => thread.turns.some(turn =>
      turn.prompt.toLowerCase().includes(term) || turn.answer.toLowerCase().includes(term)))
    : threads, [threads, term])
  const showPending = current === null && pending && pending.toLowerCase().includes(term)

  return (
    <aside className="chat-history" id="chat-history" aria-label="Chat history">
      <div className="history-top">
        <button className="brand" onClick={back}>WebBench</button>
        <button className="round" onClick={close} title="Close sidebar" aria-label="Close sidebar"><PanelLeft /></button>
      </div>
      <button className="history-new" onClick={() => { setQuery(''); choose() }} aria-label="New chat">
        <SquarePen />New chat
      </button>
      <div className="history-search">
        <label>
          <Search />
          <input aria-label="Search chats" placeholder="Search chats" value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape' && query) {
                e.preventDefault()
                setQuery('')
              }
            }} />
        </label>
        {query && <button className="round" aria-label="Clear search" onClick={() => setQuery('')}><X /></button>}
      </div>
      <h2>{term ? 'Search results' : 'Your chats'}</h2>
      <div className="history-list">
        {showPending && <div className="history-item history-pending" aria-current="true">
          <span>{pending}</span><i className="cursor" />
        </div>}
        {matches.map(thread => {
          const title = thread.turns[0].prompt
          const last = thread.turns.at(-1)!
          const model = models.find(item => item.id === last.modelId)!
          const date = timestamp.format(thread.updated)
          return (
            <div className="history-item" key={thread.id}>
              <button aria-current={current === thread.id} title={title + '\n' + model.name + ' ' + model.size + ' · ' + date}
                onClick={() => { setQuery(''); choose(thread) }}><span dir="auto">{title}</span></button>
              <button className="round" title="Delete chat" aria-label={'Delete chat, ' + title.slice(0, 50)}
                onClick={() => setDeleting(thread)}><Trash2 /></button>
            </div>
          )
        })}
        {!matches.length && !showPending && <p>{term ? 'No chats found.' : 'Chats from this tab will appear here.'}</p>}
      </div>
      {deleting && <Dialog title="Delete chat?" close={() => setDeleting(undefined)}>
        <p className="history-remove-title">{deleting.turns[0].prompt}</p>
        <div className="history-confirm">
          <button className="plain" onClick={() => setDeleting(undefined)}>Cancel</button>
          <button className="btn" onClick={() => { remove(deleting.id); setDeleting(undefined) }}>Delete</button>
        </div>
      </Dialog>}
    </aside>
  )
}

export function ChatLayout({ children, ...props }: Props) {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia(compact).matches)
  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useState(startsCollapsed)
  const expanded = !mobile && !collapsed

  useEffect(() => {
    const media = matchMedia(compact)
    const resize = () => { setMobile(media.matches); setDrawer(false) }
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])

  function toggle() {
    if (mobile) return setDrawer(!drawer)
    setCollapsed(!collapsed)
    try { localStorage.setItem(preference, collapsed ? 'open' : 'collapsed') } catch { /* In memory only */ }
  }

  return (
    <div className="chat-layout" data-expanded={expanded}>
      <div className="history-slot">
        {expanded && <History {...props} close={toggle} />}
        {mobile && drawer && <Drawer close={toggle}>
          <History {...props} close={toggle} choose={thread => { setDrawer(false); props.choose(thread) }} />
        </Drawer>}
      </div>
      <div className="chat-room">
        <SectionHeader back={props.back}>
          {!expanded && <button className="round" onClick={toggle} aria-label="Open sidebar" title="Open sidebar"
            aria-expanded={drawer}>{mobile ? <Menu /> : <PanelLeft />}</button>}
          {expanded ? <span className="chat-title">Free chat</span> :
            <button className="brand" onClick={props.back}>WebBench</button>}
          {!expanded && <button className="round" title="New chat" aria-label="New chat"
            onClick={() => props.choose()}><SquarePen /></button>}
        </SectionHeader>
        {children}
      </div>
    </div>
  )
}
