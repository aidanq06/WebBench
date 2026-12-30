import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowUpRight, Check, Plus, X } from 'lucide-react'
import { bankSize, perTest, question } from '../bench/bank'
import { buildPrompt, grade, groups, tests } from '../bench/suite'
import { deepseek, maxTokens, models, modelURL } from '../inference'
import { ReviewCalendar } from '../landings/walkthrough/QuestionDiagram'
import { Dialog } from './Dialog'
import { ModelName } from './ModelName'
import './methodology.css'

const test = question(tests.find(item => item.id === 'scheduling')!, 12)
const times = [
  { start: '10:00', end: '10:30', tick: 4, reason: 'Kai is busy from 10:15 to 10:30. The first gap is only 15 minutes.' },
  { start: '10:30', end: '11:00', tick: 6, reason: 'Both are free until 11:15. This is the first opening long enough for the review.' },
  { start: '10:45', end: '11:15', tick: 7, reason: 'This time works, but both were already free at 10:30. The question asks for the earliest start.' },
]

function GradingExample() {
  const [index, setIndex] = useState(1)
  const [prompt, setPrompt] = useState(false)
  const { start, end, tick, reason } = times[index]
  const { correct } = grade(test, start)
  const Mark = correct ? Check : X
  const color = correct ? 'var(--good)' : 'var(--bad)'

  return (
    <section className="method-example" aria-label="Grading example">
      <div className="row">
        <span>Try the grader</span>
        <button className="text-link" onClick={() => setPrompt(true)} aria-haspopup="dialog">View prompt</button>
      </div>
      <h2>{test.question}</h2>
      <svg className="question-diagram" viewBox="0 0 320 130" textAnchor="middle" fill="currentColor"
        role="img" aria-label={test.context + ' Selected time ' + start + ' to ' + end + '.'}>
        <ReviewCalendar start={tick} span={2} label={start + '–' + end} color={color} />
      </svg>
      <div className="method-times" role="group" aria-label="Try a start time"
        style={{ '--choice': index } as CSSProperties}>
        {times.map((time, i) => (
          <button key={time.start} aria-pressed={index === i} onClick={() => setIndex(i)}>{time.start} AM</button>
        ))}
      </div>
      <div className="method-grade" role="status" aria-atomic="true">
        <div key={index}>
          <strong style={{ color }}><Mark aria-hidden="true" />{correct ? 'Correct · 1 point' : 'Incorrect · 0 points'}</strong>
          <p>{reason}</p>
        </div>
      </div>
      {prompt && <Dialog title="Model prompt" close={() => setPrompt(false)}>
        <p className="method-prompt">{buildPrompt(test)}</p>
      </Dialog>}
    </section>
  )
}

const readings = [
  {
    title: 'Holistic Evaluation of Language Models',
    by: 'Liang et al. · 2022',
    note: 'Why accuracy and efficiency deserve separate measurements.',
    href: 'https://arxiv.org/abs/2211.09110',
  },
  {
    title: 'Instruction-Following Evaluation for Large Language Models',
    by: 'Zhou et al. · 2023',
    note: 'How IFEval checks whether a reply follows verifiable instructions.',
    href: 'https://arxiv.org/abs/2311.07911',
  },
  {
    title: 'Open LLM Leaderboard',
    by: 'Hugging Face',
    note: 'How a public benchmark suite selects tasks and scores responses.',
    href: 'https://huggingface.co/docs/leaderboards/en/open_llm_leaderboard/about',
  },
  {
    title: 'WebLLM: A High-Performance In-Browser LLM Inference Engine',
    by: 'Ruan et al. · 2024',
    note: 'The browser inference engine for Qwen, Llama and Gemma.',
    href: 'https://arxiv.org/abs/2412.15803',
  },
  {
    title: 'Running models on WebGPU',
    by: 'Hugging Face',
    note: 'A guide to Transformers.js, the runtime WebBench uses for DeepSeek.',
    href: 'https://huggingface.co/docs/transformers.js/en/guides/webgpu',
  },
]

function References() {
  return (
    <section className="method-sources" aria-labelledby="references">
      <h2 id="references" tabIndex={-1}>References</h2>
      <div>
        <h3>Models on Hugging Face</h3>
        <p>These are the builds WebBench downloads to your device.</p>
        {models.map(model => (
          <a key={model.id} href={modelURL(model)} target="_blank" rel="noopener noreferrer">
            <ModelName model={model} /><ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
      <div>
        <h3>Research and documentation</h3>
        <p>These sources provide context. WebBench generates its own questions and scores them with its own rules.</p>
        {readings.map(item => (
          <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer">
            <span>{item.title}<small>{item.by}</small><span className="method-source-note">{item.note}</span></span>
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  )
}

function RunDetails() {
  return (
    <section className="method-details" aria-label="Benchmark details">
      <details>
        <summary>How to compare models<Plus /></summary>
        <p>In your results, choose <strong>Same questions</strong>, then <strong>Change</strong> beside the model name. Use the same device and browser. Repeat with fresh sets to see whether the difference holds up.</p>
        <p>A full run covers just {tests.length} questions. A single formatting mistake costs as much as a reasoning error. Open a result to inspect the prompt, reply and answer key.</p>
      </details>
      <details>
        <summary>Model settings and output limits<Plus /></summary>
        <p>Each question starts with a fresh conversation. The model receives a text prompt with the question, context and answer format. The diagrams illustrate those inputs for you.</p>
        <p>WebLLM runs Qwen, Llama and Gemma at temperature 0 with seed 42 and a limit of {maxTokens(models[0])} output tokens. Qwen’s thinking mode is off.</p>
        <p>DeepSeek R1 uses Transformers.js and greedy decoding with a limit of {maxTokens(deepseek).toLocaleString('en-US')} tokens. Its reasoning counts toward that limit and the speed measurement. If it never gives a final answer, it earns zero points.</p>
      </details>
      <details>
        <summary>Time estimates and measured speed<Plus /></summary>
        <p>The Auto-next estimate includes time to display and read replies. It uses the median of up to five recent response estimates per test on the selected model. Without a local history, WebBench uses a rough estimate based on the model and task.</p>
        <p>Measured time excludes downloads, warmup, playback and reading. Models can split the same words into different tokens. To compare devices, use the same model and runtime on each.</p>
      </details>
      <details>
        <summary>Run history and sample data<Plus /></summary>
        <p>WebBench keeps up to 15 completed local runs in this browser. Scripted samples and the grading example on this page never enter your history.</p>
        <p>The <a href="#leaderboard">leaderboard</a> uses simulated data. WebBench doesn’t upload your results to it.</p>
      </details>
    </section>
  )
}

export default function Methodology() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const previous = document.title
    document.title = 'Methodology · WebBench'
    heading.current?.focus({ preventScroll: true })
    return () => { document.title = previous }
  }, [])

  function showReferences() {
    const references = document.getElementById('references')
    references?.focus({ preventScroll: true })
    references?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return (
    <article className="methodology">
      <div className="method-copy">
        <h1 ref={heading} tabIndex={-1}>Methodology</h1>
        <p>WebBench runs a model on your device with WebGPU and measures accuracy and speed separately.</p>
        <h2>Questions</h2>
        <p>The bank contains {bankSize.toLocaleString('en-US')} synthetic questions across {groups.length} categories. A full run draws one question for each of {tests.length} tests, rotating through {perTest} variations per test.</p>
        <div className="method-links">
          <a href="#questions">Question bank <ArrowUpRight aria-hidden="true" /></a>
          <button onClick={showReferences}>References <ArrowDown aria-hidden="true" /></button>
        </div>
        <h2>Accuracy</h2>
        <p>Each final answer earns one point if it matches a fixed key. The grader accepts equivalent times like 10:30 and 10:30 AM, but requires an exact match for a tracking ID. Model size and explanations carry no weight.</p>
        <h2>Speed</h2>
        <p>WebBench divides total generated tokens by total response time in seconds. Timing starts with prompt processing and ends at the last token.</p>
      </div>
      <GradingExample />
      <RunDetails />
      <References />
    </article>
  )
}
