import { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

// The first line is the public copy. Use ?line=1 to compare alternatives in place.
const lines = [
  'Measure a model’s speed and accuracy on your device.',
  'Your browser runs the model and grades each answer.',
  'Run and score an AI model in your browser.',
  'See what a model gets right and how fast it answers.',
  'Watch a model solve problems on your device.',
  'Choose a model and see how it scores.',
  'Choose a model and a set of tasks.',
  'Run a model locally and check its answers.',
  'WebGPU runs the model directly on your device.',
  'See how an AI model performs on your computer.',
]

function initialLine() {
  if (typeof window === 'undefined') return
  const number = Number(new URLSearchParams(window.location.search).get('line'))
  if (Number.isInteger(number) && number >= 1 && number <= lines.length) return number - 1
}

export function ProofHeading() {
  const [index, setIndex] = useState(initialLine)
  function select(next?: number) {
    const url = new URL(window.location.href)
    if (next === undefined) url.searchParams.delete('line')
    else url.searchParams.set('line', String(next + 1))
    window.history.replaceState(null, '', url)
    setIndex(next)
  }

  return (
    <>
      {index !== undefined && (
        <div className="line-preview" role="group" aria-label="Subtitle preview">
          <button className="round" aria-label="Previous line" onClick={() => select((index + lines.length - 1) % lines.length)}><ChevronLeft /></button>
          <span>{index + 1} / {lines.length}</span>
          <button className="round" aria-label="Next line" onClick={() => select((index + 1) % lines.length)}><ChevronRight /></button>
          <button className="round" aria-label="Exit subtitle preview" onClick={() => select()}><X /></button>
        </div>
      )}
      <h1>What should we test?</h1>
      <p className="proof-subtitle" aria-live={index === undefined ? undefined : 'polite'}>{lines[index ?? 0]}</p>
    </>
  )
}
