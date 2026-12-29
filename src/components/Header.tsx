import { useRef, useState } from 'react'
import { ArrowLeft, BookOpen, ChartNoAxesColumn, Check, ChevronDown, History, Info, Moon, PanelsTopLeft, Sun } from 'lucide-react'
import { layouts, showLayoutMenu, studioSelectors, type Layout } from '../landings'

type Props = {
  home: boolean
  layout: Layout
  setLayout: (layout: Layout) => void
  about: () => void
  history: () => void
  back?: () => void
  sectionBack?: () => void
}

function LayoutMenu({ layout, setLayout }: Pick<Props, 'layout' | 'setLayout'>) {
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
        <span>Proof Studio selectors</span>
        <div className="layout-selectors">{(Object.keys(studioSelectors) as Layout[]).map(option)}</div>
        <span>Home layouts</span>
        {(Object.keys(layouts) as Layout[]).filter(key => !Object.hasOwn(studioSelectors, key)).map(option)}
      </div>
    </>
  )
}

export function Header(props: Props) {
  function toggleTheme() {
    const choice = document.documentElement.dataset.theme
    const isDark = choice ? choice === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
    const next = isDark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('webbench.theme', next) } catch { /* Session only */ }
  }
  return (
    <header className="site-head">
      {props.back || props.sectionBack ? <button className="brand" onClick={props.back || props.sectionBack}>WebBench</button> : <span className="brand">WebBench</span>}
      {props.home && showLayoutMenu && <LayoutMenu layout={props.layout} setLayout={props.setLayout} />}
      <nav>
        {props.home && <a className="plain board-link" aria-label="Question bank" title="Question bank" href="#questions"><BookOpen /><span>Question bank</span></a>}
        {props.home && <a className="plain board-link" aria-label="Leaderboard" href="#leaderboard"><ChartNoAxesColumn /><span>Leaderboard</span></a>}
        {props.sectionBack
          ? <button className="plain" onClick={props.sectionBack}><ArrowLeft />Benchmark</button>
          : <button className="plain method-link" onClick={props.about} aria-label="How it works"><Info /><span>How it works</span></button>}
        {props.home && <button className="round" aria-label="Run history" title="Run history" onClick={props.history}><History /></button>}
        <button className="round appearance" aria-label="Change theme" title="Change theme" onClick={toggleTheme}>
          <Moon /><Sun />
        </button>
      </nav>
    </header>
  )
}
