import { useState } from 'react'
import { ArrowUp, BriefcaseBusiness, Layers, Zap } from 'lucide-react'
import { tests, type TestCase } from '../bench/suite'
import { ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import './composer.css'

const quickCheck = tests.filter((test, i) => i === tests.findIndex(item => item.group === test.group))
const presets = [
  { label: 'Full suite', Icon: Layers, items: tests },
  { label: 'Quick check', Icon: Zap, items: quickCheck },
  { label: 'Everyday tasks', Icon: BriefcaseBusiness, items: tests.filter(test => test.group === 'Practical') },
]

// Each question gets a segment, with one bar per word scaled by its length.
const segments = tests.map(test => ({
  test,
  words: test.question.replace(/\?$/, '').split(' '),
}))

export function Composer(props: LandingProps) {
  const { selection, selectTests } = props
  const [preview, setPreview] = useState<TestCase>()
  return (
    <div className="landing composer">
      <h1>Compose a benchmark</h1>
      <p className="composer-hint">
        {preview
          ? <>{preview.name} · {selection.includes(preview) ? 'Included' : 'Excluded'}</>
          : 'Tap the waveform to add or remove tests.'}
      </p>
      <div className="composer-box">
        <div className="composer-wave" role="group" aria-label="Toggle individual tests">
          {segments.map(({ test, words }, index) => {
            const selected = selection.includes(test)
            const locked = selected && selection.length === 1
            return (
              <button key={test.id} aria-pressed={selected} aria-label={test.name} aria-disabled={locked}
                onFocus={() => setPreview(test)} onBlur={() => setPreview(undefined)}
                onPointerEnter={() => setPreview(test)}
                onPointerLeave={event => { if (event.pointerType !== 'touch') setPreview(undefined) }}
                onClick={event => {
                  event.currentTarget.focus({ preventScroll: true })
                  if (!locked) selectTests(tests.filter(item => item === test ? !selected : selection.includes(item)))
                }}>
                <span className="composer-bars" aria-hidden="true" style={{ animationDelay: index * 20 + 'ms' }}>
                  {words.map((word, i) => (
                    <span key={i} style={{ height: Math.min(100, 8 + word.length * 10) + '%' }} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
        <div className="composer-actions">
          <ModelPicker {...props} />
          <TestPicker {...props} />
          <button className="round primary" onClick={props.run} aria-label="Run benchmark" title="Run benchmark">
            <ArrowUp />
          </button>
        </div>
      </div>
      <div className="composer-presets" role="group" aria-label="Test presets">
        {presets.map(({ label, Icon, items }) => (
          <button key={label} onClick={() => selectTests(items)}
            aria-pressed={selection.length === items.length && items.every(item => selection.includes(item))}>
            <Icon />{label}
          </button>
        ))}
      </div>
      <SampleLink {...props} />
    </div>
  )
}
