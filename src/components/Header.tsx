import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, ChartNoAxesColumn, Ellipsis, FlaskConical, History, Info, MessageCircle, Moon, Sun } from 'lucide-react'

type Props = {
  children?: ReactNode
  lock?: ReactNode
  home: boolean
  comparing?: boolean
  openMethod: () => void
  history: () => void
  back?: () => void
  sectionBack?: () => void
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
      {props.home && props.children}
      <nav>
        {props.home ? <HomeLinks {...props} /> : <>
          <button className="plain method-link" onClick={props.openMethod} aria-label="How it works"><Info /><span>How it works</span></button>
          <ThemeButton />
        </>}
        {props.home && props.lock}
      </nav>
    </header>
  )
}
