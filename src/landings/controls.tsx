import { ArrowRight, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { ModelName } from '../components/ModelName'
import { tests, type TestCase } from '../bench/suite'
import type { Model } from '../inference'

export type LandingProps = {
  model: Model
  selectModel: (model: Model) => void
  selection: readonly TestCase[]
  selectTests: (tests: readonly TestCase[]) => void
  openModels: () => void
  openTests: () => void
  run: () => void
  sample: () => void
}

export function testLabel(count: number) {
  return count + (count === 1 ? ' test' : ' tests')
}

export function ModelPicker({ model, openModels }: LandingProps) {
  return (
    <button className="picker" onClick={openModels} aria-haspopup="dialog"
      aria-label={'Choose model, ' + model.name + ' ' + model.size}>
      <ModelName model={model} /> <ChevronDown />
    </button>
  )
}

export function TestPicker({ selection, openTests }: LandingProps) {
  return (
    <button className="picker" onClick={openTests} aria-haspopup="dialog"
      aria-label={'Choose benchmarks, ' + testLabel(selection.length) + ' selected'}>
      <SlidersHorizontal />
      <span>{selection.length === tests.length && 'All '}{testLabel(selection.length)}</span>
      <ChevronDown />
    </button>
  )
}

export function Launch({ run }: LandingProps) {
  return (
    <button className="btn primary" aria-label="Run benchmark" onClick={run}>
      <span>Run<span className="run-suffix"> benchmark</span></span> <ArrowRight />
    </button>
  )
}

export function SampleLink({ sample }: LandingProps) {
  return <button className="text-link sample-link" onClick={sample}>Try a sample without downloading</button>
}
