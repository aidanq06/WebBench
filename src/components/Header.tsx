import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Aperture, ArrowLeft, BookOpen, ChartNoAxesColumn, Check, ChevronDown, CirclePlay, Ellipsis, FlaskConical, History, Info, ListChecks, MessageCircle, Moon, PanelsTopLeft, Sun } from 'lucide-react'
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

function ThemeButton({ labeled = false }: { labeled?: boolean }) {
  function toggleTheme() {
    const choice = document.documentElement.dataset.theme
    const isDark = choice ? choice === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
    const next = isDark ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('webbench.theme', next) } catch { /* Session only */ }
  }
  return (
    <button className={(labeled ? 'option' : 'round') + ' appearance'} aria-label="Change theme" title="Change theme" onClick={toggleTheme}>
      <Moon /><Sun />{labeled && 'Change theme'}
    </button>
  )
}

const pages = [
  { name: 'Free chat', href: '#chat', Icon: MessageCircle, style: 'board-link chat-link' },
  { name: 'Question bank', href: '#questions', Icon: BookOpen, style: 'board-link' },
  { name: 'Leaderboard', href: '#leaderboard', Icon: ChartNoAxesColumn, style: 'board-link' },
  { name: 'Methodology', href: '#methodology', Icon: FlaskConical, style: 'method-link' },
  { name: 'About', href: '#about', Icon: Info, style: 'method-link' },
]

function HomeLinks({ comparing, history }: Pick<Props, 'comparing' | 'history'>) {
  // Preview controls need the whole row on smaller screens.
  const query = comparing ? '(max-width: 760px)' : '(max-width: 625px)'
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const sync = () => setCompact(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [query])
  const visible = compact ? (comparing ? 0 : 3) : pages.length
  const links = pages.map(({ name, href, Icon, style }, i) => (
    <a key={href} className={i < visible ? 'plain ' + style : 'option'} href={href} aria-label={name} title={name}>
      <Icon /><span>{name}</span>
    </a>
  ))
  const actions = <>
    <button className={compact ? 'option' : 'round'} aria-label="Run history" title="Run history" onClick={history}>
      <History />{compact && 'Run history'}
    </button>
    <ThemeButton labeled={compact} />
  </>
  if (!compact) return <>{links}{actions}</>
  return <>
    {links.slice(0, visible)}
    <button className="round" aria-label="More options" popoverTarget="site-menu"><Ellipsis /></button>
    <div className="layout-menu site-menu" popover="auto" id="site-menu" onClick={e => e.currentTarget.hidePopover()}>
      {links.slice(visible)}
      {actions}
    </div>
  </>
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
        {props.home ? <HomeLinks {...props} /> : <>
          <button className="plain method-link" onClick={props.openMethod} aria-label="How it works"><Info /><span>How it works</span></button>
          <ThemeButton />
        </>}
      </nav>
    </header>
  )
}
