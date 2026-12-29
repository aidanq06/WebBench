import { useEffect, useRef, useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { bankSize } from '../bench/bank'
import { grade, tests } from '../bench/suite'
import { Evidence } from './Evidence'
import { Verdict } from './Report'
import { LocalIllustration } from './LocalIllustration'
import './about.css'

function GradingExample() {
  const test = tests.find(item => item.id === 'spatial')!
  const [answer, setAnswer] = useState('')
  const result = answer ? grade(test, answer) : null
  const firstChoice = useRef<HTMLButtonElement>(null)

  return (
    <div className="about-example">
      <Evidence test={test} revealed={!!result} />
      <div>
        <h3 id="example-question">Start at B3. Move up twice, then right once. {test.question}</h3>
        <div className="example-choices" role="group" aria-labelledby="example-question">
          {['B1', 'C1', 'C2'].map((label, i) => (
            <button key={label} ref={i === 0 ? firstChoice : undefined} aria-pressed={answer === label}
              className="plain" onClick={() => setAnswer(label)}>{label}</button>
          ))}
          {result && <button className="round" aria-label="Reset example" title="Reset example"
            onClick={() => { setAnswer(''); firstChoice.current?.focus() }}><RotateCcw /></button>}
        </div>
        <div role="status" className="example-grade">
          {result && <div key={answer}><Verdict correct={result.correct} />{test.proof}</div>}
        </div>
      </div>
    </div>
  )
}

export default function About({ sample }: { sample: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const previous = document.title
    document.title = 'About WebBench'
    heading.current?.focus({ preventScroll: true })
    return () => { document.title = previous }
  }, [])

  return (
    <article className="about-page">
      <header className="about-intro">
        <div>
          <h1 ref={heading} tabIndex={-1}>About WebBench</h1>
          <p>What can a small language model do on your computer? WebBench lets you watch one solve everyday problems and check its work.</p>
          <div className="about-actions">
            <button className="btn primary" onClick={sample}>Try a sample <ArrowRight /></button>
            <span>Scripted · No download</span>
          </div>
        </div>
        <LocalIllustration />
      </header>

      <section>
        <h2>How it works</h2>
        <div>
          <p>When you start a run, your browser downloads any missing model files. WebGPU lets the model run on your computer’s graphics processor. Your prompts, replies and run history stay on this device.</p>
          <p>The <a href="#questions">question bank</a> holds {bankSize.toLocaleString('en-US')} synthetic questions across {tests.length} tests, from following instructions to tracing code. Each test starts a fresh conversation with one question.</p>
        </div>
      </section>

      <section>
        <h2>Scoring an answer</h2>
        <div>
          <p>A final answer earns one point if it matches the key and follows the required format. Speed and explanations don’t affect the score. Try the grader yourself.</p>
          <GradingExample />
        </div>
      </section>

      <section>
        <h2>Comparing models</h2>
        <div>
          <p>After a local run, choose <strong>Same questions</strong>, then <strong>Change</strong> to try another model on the same device. Compare which answers each model got right and how quickly it responded. WebBench measures speed in tokens per second, excluding setup and playback.</p>
          <p>The <a href="#leaderboard">leaderboard</a> uses simulated runs. Only completed local benchmarks appear in your run history.</p>
        </div>
      </section>
    </article>
  )
}
