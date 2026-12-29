import { ArrowRight } from 'lucide-react'
import { models } from '../inference'
import { ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import './letter.css'

function Postage({ model, selectModel }: LandingProps) {
  const index = models.findIndex(item => item.id === model.id)
  const next = models[(index + 1) % models.length]
  const label = 'Next model, ' + next.name + ' ' + next.size

  return (
    <button className="postage" onClick={() => selectModel(next)} aria-label={label} title={label}>
      <svg viewBox="0 0 136 100" fill="none" stroke="currentColor" aria-hidden="true">
        <g key={model.id} className="stamp">
          <rect x="53" y="7" width="72" height="86" strokeWidth="4" strokeDasharray="3 2" />
          <rect x="56" y="10" width="66" height="80" strokeWidth="1.4" />
          <rect x="59" y="13" width="60" height="74" />
          <text x="64" y="28" fontFamily="Georgia,serif" fontSize="13" fill="currentColor" stroke="none">
            {model.size}
          </text>
          <circle cx={68 + (index + 3) * 11 % 42} cy={39 - index * 1.8} r="6" fill="currentColor" />
          {Array.from({ length: 20 }, (_, i) => {
            const y = 50 + i * 1.85
            const rise = Math.cos(i / 5 + index * 1.8) * (19 - i)
            return <path key={i} d={`M59 ${y} Q74 ${y - rise} 89 ${y} T119 ${y} V87 H59 Z`} fill="var(--paper)" />
          })}
        </g>
        <g opacity=".58">
          {[47, 52, 57, 62].map(y => <path key={y} d={`M3 ${y} q10 -5 20 0 t20 0 t20 0 t20 0`} />)}
        </g>
      </svg>
    </button>
  )
}

export function Letter(props: LandingProps) {
  return (
    <div className="landing letter">
      <div className="salutation">
        <p><em>Dear reader,</em></p>
        <Postage {...props} />
      </div>
      <h1>How well can a small language model solve everyday problems?</h1>
      <p>Try one in your browser. You’ll see each answer, how long it took, and how it scored.</p>
      <div className="letter-choices">
        <ModelPicker {...props} />
        <TestPicker {...props} />
      </div>
      <button className="letter-run" onClick={props.run}>Run benchmark <ArrowRight /></button>
      <SampleLink {...props} />
    </div>
  )
}
