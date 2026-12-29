import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import './sentence.css'

export function Sentence(props: LandingProps) {
  return (
    <div className="landing sentence">
      <svg className="flourish" viewBox="0 0 124 68" aria-hidden="true" fill="none" stroke="currentColor"
        strokeLinecap="round" strokeWidth={2.15}>
        <path pathLength={1} d="M6 56C35 58 44 -12 27 18C8 56 81 48 74 11C70 -11 22 71 63 57C86 49 103 14 88 17C74 19 66 58 116 33" />
        <path pathLength={1} d="M108 32L118 32L113 41" />
      </svg>
      <h1>Run <TestPicker {...props} /><br />with <ModelPicker {...props} /></h1>
      <Launch {...props} />
      <SampleLink {...props} />
    </div>
  )
}
