import { useRef, useState } from 'react'
import { ArrowLeft, ChartNoAxesColumn, Check, ChevronDown, History, Info, Moon, Sun } from 'lucide-react'
import { layouts, showLayoutMenu, type Layout } from '../landings'

type Props = {
  home: boolean
  layout: Layout
  setLayout: (layout: Layout) => void
  about: () => void
  history: () => void
  back?: () => void
  boardBack?: () => void
}

function LayoutMenu({ layout, setLayout }: Pick<Props, 'layout' | 'setLayout'>) {
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="layout-trigger" popoverTarget="layouts" aria-expanded={open}
        aria-label={'Home layout, ' + layouts[layout].label}>
        {layouts[layout].label}<ChevronDown />
      </button>
      <div className="layout-menu" popover="auto" id="layouts" ref={menu}
        onToggle={e => setOpen(e.newState === 'open')}>
        <span>Home layout</span>
        {(Object.keys(layouts) as Layout[]).map(key => (
          <button key={key} className="option" aria-pressed={key === layout} onClick={() => {
            setLayout(key)
            menu.current?.hidePopover()
          }}>{layouts[key].label}{key === layout && <Check />}</button>
        ))}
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
      {props.back || props.boardBack ? <button className="brand" onClick={props.back || props.boardBack}>WebBench</button> : <span className="brand">WebBench</span>}
      {props.home && showLayoutMenu && <LayoutMenu layout={props.layout} setLayout={props.setLayout} />}
      <nav>
        {props.home && <a className="plain board-link" aria-label="Leaderboard" href="#leaderboard"><ChartNoAxesColumn /><span>Leaderboard</span></a>}
        {props.boardBack
          ? <button className="plain" onClick={props.boardBack}><ArrowLeft />Benchmark</button>
          : <button className="plain method-link" onClick={props.about} aria-label="How it works"><Info /><span>How it works</span></button>}
        {props.home && <button className="round" aria-label="Run history" title="Run history" onClick={props.history}><History /></button>}
        <button className="round appearance" aria-label="Change theme" title="Change theme" onClick={toggleTheme}>
          <Moon /><Sun />
        </button>
      </nav>
    </header>
  )
}
