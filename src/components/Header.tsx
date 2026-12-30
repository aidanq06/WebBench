import { useRef, useState, type ReactNode } from 'react'
import { Aperture, ArrowLeft, BookOpen, ChartNoAxesColumn, Check, ChevronDown, CirclePlay, History, Info, ListChecks, MessageCircle, Moon, PanelsTopLeft, Sun } from 'lucide-react'
import { layouts, showLayoutMenu, studioSelectors, type Layout } from '../landings'

type Props = {
  children?: ReactNode
  home: boolean
  layout: Layout
  setLayout: (layout: Layout) => void
  previewMotion?: () => void
  previewSelection?: () => void
  previewDemo?: () => void
  comparing?: boolean
  openMethod: () => void
  history: () => void
  back?: () => void
  sectionBack?: () => void
}

function LayoutMenu({ layout, setLayout, previewMotion, previewSelection, previewDemo }: Props) {
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const label = (Object.hasOwn(studioSelectors, layout) ? 'Studio · ' : '') + layouts[layout].label
  function option(key: Layout) {
    return (
      <button key={key} className="option" aria-pressed={key === layout} onClick={() => {
        setLayout(key)
        menu.current?.hidePopover()
      }}>{layouts[key].label}{key === layout && <Check />}</button>
    )
  }
  return (
    <>
      <button className="layout-trigger" popoverTarget="layouts" aria-expanded={open}
        aria-label={'Home layout, ' + label}>
        <PanelsTopLeft /><span>{label}</span><ChevronDown />
      </button>
      <div className="layout-menu" popover="auto" id="layouts" ref={menu}
        onToggle={e => setOpen(e.newState === 'open')}>
        {previewMotion && <button className="option" onClick={() => {
          menu.current?.hidePopover()
          previewMotion()
        }}>Preview Fold motion<Aperture /></button>}
        {previewSelection && <button className="option" onClick={() => {
          menu.current?.hidePopover()
          previewSelection()
        }}>Preview test selection<ListChecks /></button>}
        {previewDemo && <button className="option" onClick={() => {
          menu.current?.hidePopover()
          previewDemo()
        }}>Preview question demos<CirclePlay /></button>}
        <span>Proof Studio selectors</span>
        <div className="layout-selectors">{(Object.keys(studioSelectors) as Layout[]).map(option)}</div>
        <span>Home layouts</span>
        {(Object.keys(layouts) as Layout[]).filter(key => !Object.hasOwn(studioSelectors, key)).map(option)}
      </div>
    </>
  )
}

function ThemeButton() {
  function toggleTheme() {
    const choice = document.documentElement.dataset.theme
    const isDark = choice ? choice === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
    const next = isDark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('webbench.theme', next) } catch { /* Session only */ }
  }
  return (
    <button className="round appearance" aria-label="Change theme" title="Change theme" onClick={toggleTheme}>
      <Moon /><Sun />
    </button>
  )
}

export function SectionHeader({ back, children }: { back: () => void; children?: ReactNode }) {
  return (
    <header className="site-head">
      {children ?? <button className="brand" onClick={back}>WebBench</button>}
      <nav>
        <button className="plain section-back" onClick={back} aria-label="Benchmark"><ArrowLeft /><span>Benchmark</span></button>
        <ThemeButton />
      </nav>
    </header>
  )
}

export function Header(props: Props) {
  if (props.sectionBack) return <SectionHeader back={props.sectionBack} />
  return (
    <header className="site-head">
      {props.back ? <button className="brand" onClick={props.back}>WebBench</button> : <span className="brand">WebBench</span>}
      {props.home && showLayoutMenu && !props.comparing && <LayoutMenu {...props} />}
      {props.home && props.children}
      {props.home && showLayoutMenu && !props.comparing && props.previewMotion &&
        <button className="motion-entry" onClick={props.previewMotion}><Aperture />Motion</button>}
      <nav>
        {props.home && <a className="plain board-link chat-link" aria-label="Free chat" title="Free chat" href="#chat"><MessageCircle /><span>Free chat</span></a>}
        {props.home && <a className="plain board-link" aria-label="Question bank" title="Question bank" href="#questions"><BookOpen /><span>Question bank</span></a>}
        {props.home && <a className="plain board-link" aria-label="Leaderboard" href="#leaderboard"><ChartNoAxesColumn /><span>Leaderboard</span></a>}
        {props.home
          ? <a className="plain method-link" href="#about" aria-label="About" title="About WebBench"><Info /><span>About</span></a>
          : <button className="plain method-link" onClick={props.openMethod} aria-label="How it works"><Info /><span>How it works</span></button>}
        {props.home && <button className="round" aria-label="Run history" title="Run history" onClick={props.history}><History /></button>}
        <ThemeButton />
      </nav>
    </header>
  )
}
