import { lazy, Suspense, useEffect, useState } from 'react'
import { loadHistory, storeHistory } from './bench/history'
import { createRotation, selectQuestions } from './bench/bank'
import { estimateTime } from './bench/estimate'
import type { LocalRun, Run } from './bench/session'
import { tests, type TestCase } from './bench/suite'
import { Benchmark, type Request } from './components/Benchmark'
import { Header } from './components/Header'
import { defaultModel } from './components/ModelName'
import { Results, History } from './components/Report'
import { ChooseModel, ChooseTests, Method, Prepare } from './components/SetupDialogs'
import { layouts, resolveLayout, type Layout } from './landings'
import { models, type Model } from './inference'

const Leaderboard = lazy(() => import('./leaderboard/Leaderboard'))
const QuestionBank = lazy(() => import('./components/QuestionBank'))
const Chat = lazy(() => import('./chat/Chat'))

type Panel = 'about' | 'models' | 'change-model' | 'tests' | 'prepare' | 'history'
type Page = { kind: 'home' } | { kind: 'benchmark'; request: Request } | { kind: 'report'; run: Run }

function initialLayout() {
  const query = new URLSearchParams(location.search).get('layout')
  let saved = null
  try { saved = localStorage.getItem('webbench.layout') } catch { /* optional */ }
  return resolveLayout(query, saved)
}

function initialModel() {
  if (location.hash === '#chat') {
    try {
      const id = sessionStorage.getItem('webbench.chatModel')
      return models.find(item => item.id === id) ?? defaultModel
    } catch { /* The browser may block session storage. */ }
  }
  return defaultModel
}

export function App() {
  const [layout, setLayout] = useState(initialLayout)
  const [route, setRoute] = useState(location.hash)
  const [panel, setPanel] = useState<Panel>()
  const [page, setPage] = useState<Page>({ kind: 'home' })
  const [model, setModel] = useState<Model>(initialModel)
  const [selection, setSelection] = useState<readonly TestCase[]>(tests)
  const [rotation] = useState(() => createRotation())
  const [pool, setPool] = useState(() => rotation.draw())
  const questions = selectQuestions(pool, selection)
  const [history, setHistory] = useState(() => ({ recent: loadHistory(), saved: true }))
  const estimate = (skills: readonly TestCase[]) => estimateTime(model, selectQuestions(pool, skills), history.recent)
  const duration = estimate(selection)
  const Landing = layouts[layout].Component
  const close = () => setPanel(undefined)
  const shuffle = () => setPool(rotation.draw(pool))
  function home() {
    shuffle()
    setPage({ kind: 'home' })
  }
  const prepare = () => setPanel('prepare')
  const openModels = () => setPanel('models')
  const sample = () => start(null)

  useEffect(() => { window.scrollTo(0, 0) }, [page, layout, route])
  useEffect(() => {
    if (route !== '#chat') return
    try { sessionStorage.setItem('webbench.chatModel', model.id) } catch { /* Session only */ }
  }, [route, model])
  useEffect(() => {
    function navigate() {
      setRoute(location.hash)
      setPanel(undefined)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  function leaveSection() {
    window.history.replaceState(null, '', location.pathname + location.search)
    setRoute('')
    close()
  }

  function benchmarkModel(item: Model) {
    // Match the worker's copy to the original catalog entry used by the pickers.
    setModel(models.find(model => model.id === item.id) ?? defaultModel)
    setSelection(tests)
    leaveSection()
    prepare()
  }

  function changeLayout(next: Layout) {
    setLayout(next)
    try { localStorage.setItem('webbench.layout', next) } catch { /* keep the choice in memory */ }
    const url = new URL(location.href)
    url.searchParams.set('layout', next)
    window.history.replaceState(null, '', url)
  }

  function start(target: Model | null, items = questions) {
    if (route) leaveSection()
    close()
    rotation.remember(items)
    setPage({ kind: 'benchmark', request: { model: target, selection: items } })
  }

  function repeat(run: Run, fresh: boolean) {
    const next = fresh ? rotation.draw(pool) : pool
    setPool(next)
    if (!run.model) start(null, selectQuestions(next, selection))
    else {
      setPage({ kind: 'home' })
      prepare()
    }
  }

  function pickQuestion(test: TestCase) {
    setPool(pool.map(item => item.id === test.id ? test : item))
    setSelection(tests.filter(item => selection.includes(item) || item.id === test.id))
  }

  function showHistory(run: LocalRun) {
    setModel(run.model)
    setSelection(tests.filter(item => run.attempts.some(a => a.test.id === item.id)))
    setPool(pool.map(item => run.attempts.find(a => a.test.id === item.id)?.test ?? item))
    setPage({ kind: 'report', run })
    close()
  }

  const showBoard = route === '#leaderboard' && page.kind === 'home'
  const showBank = route === '#questions' && page.kind === 'home'
  if (route === '#chat' && page.kind === 'home') {
    return (
      <Suspense fallback={<p className="board-state" role="status">Opening chat…</p>}>
        <Chat model={model} selectModel={setModel} back={leaveSection} />
      </Suspense>
    )
  }
  const showLanding = page.kind === 'home' && !showBoard && !showBank
  return (
    <>
      <Header home={showLanding} layout={layout} setLayout={changeLayout}
        sectionBack={showBoard || showBank ? leaveSection : undefined} back={page.kind === 'report' ? home : undefined}
        about={() => setPanel('about')} history={() => setPanel('history')} />
      <main>
        {showBoard && <Suspense fallback={<p className="board-state" role="status">Loading leaderboard…</p>}>
          <Leaderboard choose={benchmarkModel} />
        </Suspense>}
        {showBank && <Suspense fallback={<p className="board-state" role="status">Opening questions…</p>}>
          <QuestionBank model={model} openModels={openModels} questions={questions} duration={duration}
            pick={pickQuestion} openTests={() => setPanel('tests')} remove={id => setSelection(selection.filter(item => item.id !== id))}
            shuffle={shuffle} run={prepare} />
        </Suspense>}
        {showLanding && <Landing model={model} selectModel={setModel} selection={selection} questions={questions} duration={duration}
          selectTests={setSelection} openModels={openModels} openTests={() => setPanel('tests')} run={prepare} sample={sample} />}
        {page.kind === 'benchmark' && <Benchmark request={page.request} modalOpen={!!panel} home={home} sample={sample} history={history.recent}
          save={run => setHistory(storeHistory([run, ...history.recent]))}
          finish={run => setPage({ kind: 'report', run })} />}
        {page.kind === 'report' && <Results run={page.run} saved={history.saved} home={home} repeat={fresh => repeat(page.run, fresh)} />}
      </main>
      {(panel === 'models' || panel === 'change-model') && <ChooseModel model={model} close={close}
        select={next => { setModel(next); setPanel(panel === 'change-model' ? 'prepare' : undefined) }} />}
      {panel === 'tests' && <ChooseTests selection={selection} estimate={estimate} close={close} apply={items => { setSelection(items); close() }} />}
      {panel === 'prepare' && <Prepare model={model} duration={duration} count={questions.length}
        close={close} start={() => start(model)} sample={sample} change={() => setPanel('change-model')} />}
      {panel === 'about' && <Method close={close} sample={page.kind === 'home' ? sample : undefined} />}
      {panel === 'history' && <History runs={history.recent} select={showHistory} close={close}
        clear={() => setHistory(storeHistory([]))} />}
    </>
  )
}
