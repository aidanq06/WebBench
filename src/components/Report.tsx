import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ChevronDown, ChevronRight, CircleCheck, CircleX, RotateCw, Trash2 } from 'lucide-react'
import { summarize, type Attempt, type LocalRun, type Run } from '../bench/session'
import { answerFormat, buildPrompt, type TestCase } from '../bench/suite'
import type { Model } from '../inference'
import { Dialog } from './Dialog'
import { Evidence } from './Evidence'
import { ModelName } from './ModelName'
import './report.css'

export function Verdict({ correct }: { correct: boolean }) {
  return correct
    ? <span className="verdict good"><CircleCheck />Correct</span>
    : <span className="verdict bad"><CircleX />Incorrect</span>
}

export function Reasoning({ text, active }: { text: string; active: boolean }) {
  const body = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  useEffect(() => {
    const panel = body.current
    if (panel && follow.current) panel.scrollTop = active ? panel.scrollHeight : 0
  }, [active, text])
  return (
    <details className="reasoning" open={active}>
      <summary>{active ? 'Thinking' : 'Model reasoning'}<ChevronDown /></summary>
      <div ref={body} tabIndex={0} onScroll={event => {
        const panel = event.currentTarget
        follow.current = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 18
      }}>
        {text}{active && <span className="cursor" />}
      </div>
    </details>
  )
}

export function Question({ test, result, model, children, thinking = false, reasoning = result?.reasoning }: {
  test: TestCase; result?: Attempt; model: Model | null; children?: ReactNode; thinking?: boolean; reasoning?: string
}) {
  return (
    <>
      <div className="problem">
        <div>
          <h1>{test.question}</h1>
          <p className={test.id === 'code' ? 'code' : undefined}>{test.context}</p>
        </div>
        <Evidence test={test} revealed={!!result} />
      </div>
      <div className="response">
        <div className="row">
          {model ? <ModelName model={model} /> : <span>Sample response</span>}
          <span className="muted">{result?.performance
            ? result.performance.tokens + ' tokens · ' + result.performance.seconds.toFixed(2) + ' s'
            : model ? 'Local output' : 'Scripted'}</span>
        </div>
        {(thinking || reasoning) && <Reasoning active={thinking} text={reasoning ?? ''} />}
        {result ? <>
          {result.explanation && <p className="explanation">{result.explanation}</p>}
          <div className="row answer" role="status">
            <strong className={result.answer.length > 60 || result.answer.includes('\n') ? 'long' : undefined}>
              {result.answer || 'No final answer'}
            </strong>
            <Verdict correct={result.correct} />
          </div>
          <div className="reference">
            <h3>Answer key <span>{test.expected}</span></h3>
            <p>{test.proof}</p>
            {!result.correct && <p className="format-note">{model?.provider === 'deepseek' && result.performance?.tokens === model.maxTokens && !result.answer
              ? 'The model reached its 1,024-token limit before giving a final answer.'
              : answerFormat(test)}</p>}
          </div>
        </> : children}
      </div>
    </>
  )
}

type ResultsProps = { run: Run; home: () => void; repeat: (fresh: boolean) => void; saved: boolean }

export function Results({ run, home, repeat, saved }: ResultsProps) {
  const [review, setReview] = useState<Attempt>()
  const { model, attempts } = run
  const { correct, seconds, rate } = summarize(attempts)
  return (
    <div className="report">
      <div className="row">
        {model ? <ModelName model={model} /> : <span>Sample results</span>}
        <span className="muted">{model ? (saved ? 'Saved on this device' : 'In this tab only') : 'Scripted walkthrough'}</span>
      </div>
      <h1>{correct} of {attempts.length} correct</h1>
      {rate !== null && <p className="muted">{rate.toFixed(1)} tokens/s · {seconds.toFixed(1)} s total response time</p>}
      {model?.provider === 'deepseek' && <p className="muted">Speed includes reasoning. Only final answers count toward accuracy.</p>}
      <div className="scores">
        {attempts.map(attempt => (
          <button key={attempt.test.id} onClick={() => setReview(attempt)} className="option">
            {attempt.test.name}
            <Verdict correct={attempt.correct} />
            <ChevronRight />
          </button>
        ))}
      </div>
      <div className="row controls report-actions">
        <button className="plain" onClick={home}><ArrowLeft /> Change setup</button>
        <button className="plain" onClick={() => repeat(false)}><RotateCw />Same questions</button>
        <button className="btn primary" onClick={() => repeat(true)}>New questions <ChevronRight /></button>
      </div>
      {review && <Dialog title={review.test.name} close={() => setReview(undefined)} wide>
        <Question model={model} test={review.test} result={review} />
        <details className="prompt">
          <summary>View prompt</summary>
          <p>{buildPrompt(review.test)}</p>
        </details>
      </Dialog>}
    </div>
  )
}

type HistoryProps = { runs: LocalRun[]; select: (run: LocalRun) => void; clear: () => void; close: () => void }

export function History({ runs, select, clear, close }: HistoryProps) {
  const [confirm, setConfirm] = useState(false)
  return (
    <Dialog title="Run history" close={close}>
      <p>Up to 15 completed local runs are saved in this browser. Sample runs are excluded.</p>
      {runs.length > 0 && <>
        <div className="history-rows">
          {runs.map(run => (
            <button key={run.completed} className="option" onClick={() => select(run)}>
              <span><ModelName model={run.model} />
                <span className="when">{new Date(run.completed).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </span>
              <span className="end">{summarize(run.attempts).correct} / {run.attempts.length}</span>
              <ChevronRight />
            </button>
          ))}
        </div>
        {confirm ? <div className="row">
          <button className="plain" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="btn soft bad" onClick={clear}>Delete all runs</button>
        </div> : <button className="text-link" onClick={() => setConfirm(true)}><Trash2 /> Clear history</button>}
      </>}
    </Dialog>
  )
}
