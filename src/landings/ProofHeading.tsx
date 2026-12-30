import { useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

// The first line is the public copy. Use ?line=1 to compare alternatives in place.
const lines = [
  'The model runs entirely on your device.',
  'Your browser runs the model and grades each answer.',
  'Run and score an AI model on your device.',
  'Every model runs on your own hardware.',
  'Run a model locally and see how it scores.',
  'Your device runs the model and grades each answer.',
  'The model runs locally in your browser.',
  'Your GPU runs the model right in this tab.',
  'WebGPU runs the model directly on your device.',
  'Run an AI model locally without using the cloud.',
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
