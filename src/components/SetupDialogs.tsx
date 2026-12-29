import { useEffect, useState } from 'react'
import { ArrowRight, Check, ChevronRight, CircleCheck, Clock3, Cpu, Download } from 'lucide-react'
import { groups, tests, type TestCase } from '../bench/suite'
import { checkDevice, modelURL, models, type Model } from '../inference'
import { testLabel } from '../landings/controls'
import { Dialog } from './Dialog'
import { Evidence } from './Evidence'
import { ModelChoice, ModelName, sizeText } from './ModelName'

type Close = { close: () => void }

export function ChooseModel({ model, select, close }: Close & { model: Model; select: (m: Model) => void }) {
  return (
    <Dialog title="Choose a model" close={close}>
      {models.map(item => (
        <button key={item.id} className="option" onClick={() => select(item)} aria-pressed={model === item}>
          <ModelChoice model={item} />
          <span className="end">{sizeText(item.downloadMB)}</span>
          <Check style={{ visibility: model === item ? 'visible' : 'hidden' }} />
        </button>
      ))}
      <p className="note">Sizes show the approximate first download. B stands for billions of parameters.</p>
    </Dialog>
  )
}

type ChooseTestsProps = Close & {
  selection: readonly TestCase[]
  estimate: (items: readonly TestCase[]) => string
  apply: (tests: readonly TestCase[]) => void
}

export function ChooseTests({ selection, apply, close, estimate }: ChooseTestsProps) {
  const [draft, setDraft] = useState(selection)
  const full = draft.length === tests.length
  return (
    <Dialog title="Choose benchmarks" close={close} wide>
      <div className="groups">
        {groups.map(group => (
          <fieldset key={group}>
            <legend>{group}</legend>
            {tests.filter(test => test.group === group).map(test => (
              <label className="test-choice" key={test.id}>
                <input type="checkbox" checked={draft.includes(test)} onChange={e => setDraft(e.target.checked
                  ? [...draft, test] : draft.filter(item => item !== test))} />
                {test.name} <span className="end">≈ {estimate([test])}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <div className="row note">
        <button className="plain" onClick={() => setDraft(full ? [] : tests)}>{full ? 'Clear all' : 'Select all'}</button>
        <button className="btn primary" disabled={!draft.length} onClick={() => apply(tests.filter(t => draft.includes(t)))}>
          Use {testLabel(draft.length)}{draft.length > 0 && ' · ≈ ' + estimate(draft)}
        </button>
      </div>
    </Dialog>
  )
}

type PrepareProps = Close & { model: Model; duration: string; count: number; start: () => void; sample: () => void; change: () => void }

export function Prepare({ model, duration, count, close, start, sample, change }: PrepareProps) {
  const [issue, setIssue] = useState<string | null>()
  useEffect(() => {
    let active = true
    checkDevice(model).then(problem => { if (active) setIssue(problem) })
      .catch(() => { if (active) setIssue('Unable to check this device for WebGPU support.') })
    return () => { active = false }
  }, [model])

  return (
    <Dialog title={issue ? 'WebGPU unavailable' : 'Run on this device'} close={close}>
      <button className="option model-option" onClick={change}>
        <ModelName model={model} /><span className="end">Change</span><ChevronRight />
      </button>
      {issue ? <p className="issue" role="alert">{issue}</p> : <>
        <div className="specs">
          <div className="row"><span><Download />First download</span>≈ {sizeText(model.downloadMB)}</div>
          <div className="row"><span><Cpu />Estimated GPU memory</span>≈ {sizeText(model.vramMB)}</div>
          <div className="row"><span><Clock3 />{testLabel(count)} with Auto-next</span>≈ {duration}</div>
        </div>
        {model.provider === 'deepseek' && <p className="reasoning-note">DeepSeek R1 Distill Qwen runs in Transformers.js. Each reply gets up to {model.maxTokens.toLocaleString('en-US')} tokens including reasoning. Only the final answer is graded.</p>}
        <p>Estimated time includes reading pauses and excludes model setup.</p>
        <p>Starting the run downloads any missing <a href={modelURL(model)} target="_blank"
          rel="noreferrer">model files</a> into this browser’s cache. Progress appears here. Answers and results stay on this device.</p>
      </>}
      <div className="dialog-actions">
        {issue ? (
          <button className="btn primary" onClick={sample}>Try a sample <ArrowRight /></button>
        ) : (
          <button className="btn primary" disabled={issue === undefined} onClick={start}>
            {issue === undefined ? 'Checking WebGPU…' : 'Load model and run'} <ArrowRight />
          </button>
        )}
        <button className="plain" onClick={close}>Cancel</button>
      </div>
    </Dialog>
  )
}

export function Method({ close, sample }: Close & { sample?: () => void }) {
  const test = tests[4]
  const [show, setShow] = useState(false)
  return (
    <Dialog title="How it works" close={close}>
      <p>WebBench runs the model in your browser with WebGPU. Each test starts fresh. Replies appear at a reading pace, including a short explanation when the task allows it. Typing time doesn’t affect the measured speed.</p>
      <p>Each run draws one question per selected test. Browse the question bank to choose specific questions. Time estimates adapt to recent runs on this device.</p>
      <div className="example">
        <h3>{test.question}</h3>
        <Evidence test={test} revealed={show} />
        <div className="row">
          <span>Sample answer <strong>10:30 AM</strong></span>
          <button className="btn soft" onClick={() => setShow(!show)}>{show ? 'Reset' : 'Check answer'}</button>
        </div>
        {show && <p className="example-proof" role="status">That overlaps Maya’s meeting. The first shared opening starts at 10:45 AM.</p>}
      </div>
      <p>Each final answer earns one point if it matches a fixed key. Some tests also require a specific format. Speed and explanations don’t affect the grade.</p>
      {sample && <button className="plain method-sample" onClick={sample}><CircleCheck /> Try a scripted sample</button>}
    </Dialog>
  )
}
