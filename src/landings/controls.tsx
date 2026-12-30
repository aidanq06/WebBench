import { ArrowRight, ChevronDown, Clock3, SlidersHorizontal } from 'lucide-react'
import { ModelName } from '../components/ModelName'
import { tests, type TestCase } from '../bench/suite'
import type { Model } from '../inference'
import type { Art } from './art'
import type { Motion } from './motion/studies'
import type { SelectionStudy } from './selection/studies'

export type LandingProps = {
  art?: Art
  motion?: Motion
  motionPaused?: boolean
  selectionStudy?: SelectionStudy
  model: Model
  selectModel: (model: Model) => void
  selection: readonly TestCase[]
  questions?: readonly TestCase[]
  duration?: string
  selectTests: (tests: readonly TestCase[]) => void
  openModels: () => void
  openTests: () => void
  run: () => void
  sample: () => void
}

export function testLabel(count: number) {
  return count + (count === 1 ? ' test' : ' tests')
}

export function ModelPicker({ model, openModels }: Pick<LandingProps, 'model' | 'openModels'>) {
  return (
    <button className="picker" onClick={openModels} aria-haspopup="dialog"
      aria-label={'Choose model, ' + model.name + ' ' + model.size}>
      <ModelName model={model} /> <ChevronDown />
    </button>
  )
}

export function TestPicker({ selection, openTests, selectionStudy }: LandingProps) {
  const edit = selectionStudy && selectionStudy !== 'original'
  return (
    <button className="picker" onClick={openTests} aria-haspopup="dialog"
      aria-label={(edit ? 'Edit tests, ' : 'Choose benchmarks, ') + testLabel(selection.length) + ' selected'}>
      <SlidersHorizontal />
      {edit ? <span>Edit tests</span> : <span>{selection.length === tests.length && 'All '}{testLabel(selection.length)}</span>}
      <ChevronDown />
    </button>
  )
}

export function Launch({ run, selection, selectionStudy }: LandingProps) {
  if (selectionStudy && selectionStudy !== 'original') {
    return (
      <button className="btn primary" onClick={run}>
        <span key={selection.length} className="selection-total">Run {testLabel(selection.length)}</span> <ArrowRight />
      </button>
    )
  }
  return (
    <button className="btn primary" aria-label="Run benchmark" onClick={run}>
      <span>Run<span className="run-suffix"> benchmark</span></span> <ArrowRight />
    </button>
  )
}

export function SampleLink({ sample, duration }: LandingProps) {
  return (
    <div className="sample-link">
      {duration && <span title="Estimated run time with Auto-next, excluding setup"><Clock3 />≈ {duration}</span>}
      <button className="text-link" onClick={sample}>Try a sample without downloading</button>
    </div>
  )
}
