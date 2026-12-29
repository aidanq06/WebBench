import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play, RotateCw } from 'lucide-react'
import { createSession, type LocalRun, type Run } from '../bench/session'
import { estimateMs, formatDuration, readingTimeMs } from '../bench/estimate'
import type { TestCase } from '../bench/suite'
import { models, type Model } from '../inference'
import { Sculpture } from './Sculpture'
import { ModelName } from './ModelName'
import { Question } from './Report'

export type Request = { model: Model | null; selection: readonly TestCase[] }
type Props = {
  request: Request
  history: LocalRun[]
  modalOpen: boolean
  home: () => void
  sample: () => void
  save: (run: LocalRun) => void
  finish: (run: Run) => void
}

type Session = ReturnType<typeof createSession>

function TimeLeft({ budget, paused }: { budget: number; paused: boolean }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (paused) return
    const timer = setInterval(() => {
      if (!document.hidden) setElapsed(value => value + 1000)
    }, 1000)
    return () => clearInterval(timer)
  }, [paused])
  if (elapsed >= budget) return null
  return <> · ≈ {formatDuration(Math.max(1000, budget - elapsed))} left</>
}

export function Benchmark({ request, history, modalOpen, home, sample, save, finish }: Props) {
  const { model, selection } = request
  const [view, setView] = useState<ReturnType<Session['snapshot']>>()
  const [automatic, setAutomatic] = useState(true)
  const [retry, setRetry] = useState(0)
  const session = useRef<Session | null>(null)
  const complete = useEffectEvent(save)
  const showResults = useEffectEvent(finish)

  useEffect(() => {
    const active = createSession(model, selection, complete)
    session.current = active
    setView(active.snapshot())
    void active.start(() => {
      const snapshot = active.snapshot()
      if (snapshot.phase.kind === 'results') showResults(snapshot.phase.run)
      else setView(snapshot)
    })
    return () => active.stop()
  }, [model, selection, retry])

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    function syncPlayback() {
      session.current?.setPlayback({ paused: document.hidden || modalOpen, reducedMotion: motion.matches })
    }
    syncPlayback()
    document.addEventListener('visibilitychange', syncPlayback)
    motion.addEventListener('change', syncPlayback)
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback)
      motion.removeEventListener('change', syncPlayback)
    }
  }, [model, selection, retry, modalOpen])

  const phase = view?.phase
  const position = view?.index ?? 0
  const result = phase?.kind === 'graded' ? phase.result : undefined
  const remaining = useMemo(() => result
    ? readingTimeMs(result.explanation, result.answer) + estimateMs(model, selection.slice(position + 1), history)
    : estimateMs(model, selection.slice(position), history), [model, selection, history, position, result])
  useEffect(() => { window.scrollTo(0, 0) }, [view?.index])
  useEffect(() => {
    if (phase?.kind !== 'graded' || !automatic || modalOpen) return
    const readingTime = readingTimeMs(phase.result.explanation, phase.result.answer)
    let timer: ReturnType<typeof setTimeout>
    function schedule() {
      clearTimeout(timer)
      if (!document.hidden) timer = setTimeout(() => session.current?.next(), readingTime)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [phase, automatic, modalOpen])

  if (!view || !phase) return null
  if (phase.kind === 'error') return (
    <div className="run-status">
      <h1>Couldn’t finish the run</h1>
      <p role="alert">{phase.message}</p>
      <div className="row">
        <button className="plain" onClick={home}><ArrowLeft />Back to setup</button>
        <button className="btn primary" onClick={() => setRetry(value => value + 1)}><RotateCw />Retry run</button>
      </div>
      <button className="text-link" onClick={sample}>Try a sample without downloading</button>
    </div>
  )
  if (phase.kind === 'loading' || phase.kind === 'results') {
    if (!model || phase.kind !== 'loading') return null
    return (
      <div className="run-status">
        <Sculpture active index={models.indexOf(model)} />
        <ModelName model={model} />
        <progress aria-label="Model setup" value={phase.progress.fraction || undefined} max={1} />
        <p role="status">{phase.progress.text}{phase.progress.fraction > 0 && ' · ' + Math.round(100 * phase.progress.fraction) + '%'}</p>
        <button className="plain" onClick={home}>Cancel</button>
      </div>
    )
  }

  const { index, grades } = view
  const test = selection[index]
  const thinking = model?.provider === 'deepseek' && phase.kind === 'answering' && !phase.text
  return (
    <div className="report live">
      <div className="row">
        <span>{test.name}</span>
        <span className="muted">{index + 1} of {selection.length}
          {automatic && <TimeLeft key={index + phase.kind} budget={remaining} paused={modalOpen} />}
        </span>
      </div>
      <div className="steps" aria-hidden="true">
        {selection.map((item, i) => <span key={item.id}
          className={i < grades.length ? (grades[i] ? 'pass' : 'miss') : index === i ? 'here' : ''} />)}
      </div>
      <div className="question" key={test.id}>
        <Question test={test} result={result} model={model} thinking={thinking}
          reasoning={phase.kind === 'answering' ? phase.reasoning : result?.reasoning}>
          {phase.kind === 'answering' && !thinking && <p className="stream">{phase.text}<span className="cursor" /></p>}
        </Question>
      </div>
      <div className="row controls">
        <button className="plain" onClick={home}><ArrowLeft />End run</button>
        <div className="actions">
          <button className="plain auto" aria-pressed={automatic} onClick={() => setAutomatic(!automatic)}
            title={automatic ? 'Stay on this question after grading' : 'Continue automatically after grading'}>
            {automatic ? <Pause /> : <Play />}Auto-next
          </button>
          {result ? <button className="btn primary" onClick={() => session.current?.next()}>
            {index === selection.length - 1 ? 'View results' : 'Next test'}<ArrowRight />
          </button> : phase.kind === 'answering' && phase.ready && <button className="btn primary" onClick={() => session.current?.reveal()}>
            Show answer<ArrowRight />
          </button>}
        </div>
      </div>
    </div>
  )
}
