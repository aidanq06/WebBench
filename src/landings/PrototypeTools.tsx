import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Aperture, Check, ChevronDown, CirclePlay, ListChecks, PanelsTopLeft, Type } from 'lucide-react'
import { Header } from '../components/Header'
import type { LandingProps } from './controls'
import { useSubtitles } from './subtitles'
import { SubtitlePreview } from './ProofHeading'
import { layouts, resolveLayout, studioSelectors, type Layout } from '.'
import { resolveArt, type Art } from './art'
import { ArtPicker } from './art/ArtPicker'
import { MotionPicker } from './motion/MotionPicker'
import { resolveMotion, type Motion } from './motion/studies'
import { DemoPicker, SelectionPicker } from './selection/SelectionPicker'
import { resolveSelectionStudy, selectionKeys, type SelectionStudy } from './selection/studies'
import { resolveDemo, type Demo } from './walkthrough/studies'

type Study =
  | { kind: 'motion'; value: Motion }
  | { kind: 'selection'; value: SelectionStudy }
  | { kind: 'demo'; value: Demo }

function initialStudy(): Study | undefined {
  const params = new URLSearchParams(location.search)
  const demo = resolveDemo(params.get('demo'))
  if (demo) return { kind: 'demo', value: demo }
  const selection = resolveSelectionStudy(params.get('selection'))
  if (selection) return { kind: 'selection', value: selection }
  const motion = resolveMotion(params.get('motion'))
  if (motion) return { kind: 'motion', value: motion }
}

function initialChoice<T>(key: string, resolve: (query: string | null, saved: string | null) => T) {
  let saved = null
  try { saved = localStorage.getItem('webbench.' + key) } catch { /* optional */ }
  return resolve(new URLSearchParams(location.search).get(key), saved)
}

function rememberChoice(key: string, next: string, layout?: Layout) {
  try { localStorage.setItem('webbench.' + key, next) } catch { /* keep the choice in memory */ }
  const url = new URL(location.href)
  if (layout) url.searchParams.set('layout', layout)
  url.searchParams.set(key, next)
  window.history.replaceState(null, '', url)
}

type Props = {
  layout: Layout
  setLayout: (layout: Layout) => void
  previewMotion?: () => void
  previewSelection?: () => void
  previewDemo?: () => void
  previewSubtitles: () => void
}

function LayoutMenu({ layout, setLayout, previewMotion, previewSelection, previewDemo, previewSubtitles }: Props) {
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
        {(layout.startsWith('proof') || previewMotion) && <button className="option" onClick={() => {
          menu.current?.hidePopover()
          previewSubtitles()
        }}>Preview subtitles<Type /></button>}
        <span>Proof Studio selectors</span>
        <div className="layout-selectors">{(Object.keys(studioSelectors) as Layout[]).map(option)}</div>
        <span>Home layouts</span>
        {(Object.keys(layouts) as Layout[]).filter(key => !Object.hasOwn(studioSelectors, key)).map(option)}
      </div>
    </>
  )
}

type WorkspaceProps = {
  setup: LandingProps
  actions: { history: () => void; openMethod: () => void }
  lock: ReactNode
  route: string
  leaveSection: () => void
}

export default function PrototypeTools({ setup, actions, lock, route, leaveSection }: WorkspaceProps) {
  const [layout, setLayout] = useState(() => initialChoice('layout', resolveLayout))
  const [art, setArt] = useState(() => initialChoice('art', resolveArt))
  const [study, setStudy] = useState(initialStudy)
  const [paused, setPaused] = useState(false)
  const subtitles = useSubtitles()
  useEffect(() => { window.scrollTo(0, 0) }, [layout])

  function changeLayout(next: Layout) {
    setLayout(next)
    rememberChoice('layout', next)
  }

  function changeArt(next: Art) {
    setArt(next)
    rememberChoice('art', next, layout)
    if (route === '#illustrations') leaveSection()
  }

  function browseArt() {
    location.hash = 'illustrations'
  }

  // Only one preview at a time. Keep the saved artwork untouched.
  function previewStudy(next?: Study) {
    const url = new URL(location.href)
    url.searchParams.delete('motion')
    url.searchParams.delete('selection')
    url.searchParams.delete('demo')
    if (next) {
      url.searchParams.set('layout', layout)
      url.searchParams.set(next.kind, next.value)
    }
    window.history.replaceState(null, '', url)
    setPaused(false)
    setStudy(next)
  }

  const studio = layout === 'proof-studio' || layout.startsWith('studio-')
  const notebook = layout === 'notebook'
  const canPreview = studio || notebook
  const preview = canPreview ? study : undefined
  // Use Studio for the other studies, then restore Notebook when the preview closes.
  const Landing = layouts[notebook && preview ? 'studio-dial' : layout].Component
  const previewMotion = (value?: Motion) => previewStudy(value && { kind: 'motion', value })
  const previewSelection = (value?: SelectionStudy) => previewStudy(value && { kind: 'selection', value })
  const previewDemo = (value?: Demo) => previewStudy(value && { kind: 'demo', value })
  return (
    <>
      <Header home {...actions} comparing={!!preview} lock={lock}>
        {!preview && <LayoutMenu layout={layout} setLayout={changeLayout}
          previewSubtitles={subtitles.start}
          previewMotion={canPreview ? () => previewMotion('shuffle') : undefined}
          previewSelection={canPreview ? () => previewSelection(selectionKeys[0]) : undefined}
          previewDemo={canPreview ? () => previewDemo('notebook') : undefined} />}
        {preview?.kind === 'demo' ? <DemoPicker demo={preview.value} select={previewDemo} onOpenChange={setPaused} />
          : preview?.kind === 'selection' ? <SelectionPicker study={preview.value} select={previewSelection} />
          : preview?.kind === 'motion' ? <MotionPicker motion={preview.value} select={previewMotion} paused={paused} toggle={() => setPaused(!paused)} />
          : (layout.startsWith('proof') || studio) &&
          <ArtPicker art={art} select={changeArt} browsing={route === '#illustrations'} open={browseArt} close={leaveSection} />}
      </Header>
      <main>
        <SubtitlePreview value={subtitles.preview}>
          <Landing {...setup} art={preview ? 'fold' : art} motionPaused={paused || setup.motionPaused || route === '#illustrations'}
            motion={preview?.kind === 'motion' ? preview.value : undefined}
            selectionStudy={preview?.kind === 'selection' ? preview.value : undefined}
            demo={preview?.kind === 'demo' ? preview.value : undefined} />
        </SubtitlePreview>
      </main>
    </>
  )
}
