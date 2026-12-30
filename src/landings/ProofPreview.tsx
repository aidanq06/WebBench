import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { TestCase } from '../bench/suite'
import { Evidence } from '../components/Evidence'
import type { LandingProps } from './controls'
import { ProofLaunch, ProofSkills } from './Proof'
import { ProofHeading } from './ProofHeading'
import './proof-preview.css'

export function ProofPreview(props: LandingProps) {
  const { selection } = props
  // Keep the same question when an earlier test is removed in the picker.
  const [current, setCurrent] = useState(selection[0])
  const index = Math.max(0, selection.indexOf(current))
  const test = (props.questions ?? selection)[index]

  function preview(group: TestCase['group']) {
    const first = selection.find(item => item.group === group)
    if (first && test.group !== group) setCurrent(first)
  }

  function choose(next: readonly TestCase[]) {
    const added = next.find(item => !selection.includes(item))
    setCurrent(added ?? (next.includes(selection[index]) ? selection[index] : next[0]))
    props.selectTests(next)
  }

  function step(by: number) {
    setCurrent(selection[(index + by + selection.length) % selection.length])
  }

  return (
    <div className="landing proof proof-preview proof-compact">
      <ProofHeading />
      <ProofSkills {...props} onPreview={preview} selectTests={choose} />
      <section className="question-preview" aria-label="Question preview">
        <header>
          <span>{test.name}</span>
          <div className="question-pager">
            <button className="round" aria-label="Previous question" disabled={selection.length === 1}
              onClick={() => step(-1)}><ChevronLeft /></button>
            <span>{index + 1} of {selection.length}</span>
            <button className="round" aria-label="Next question" disabled={selection.length === 1}
              onClick={() => step(1)}><ChevronRight /></button>
          </div>
        </header>
        <div className="question-copy" aria-live="polite" aria-atomic="true">
          <div key={test.id}>
            <h2>{test.question}</h2>
            <p>{test.context}</p>
          </div>
        </div>
        <div className="question-art" key={test.id} aria-hidden="true">
          <Evidence test={test} revealed={false} />
        </div>
      </section>
      <ProofLaunch {...props} />
    </div>
  )
}
