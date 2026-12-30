import type { ComponentProps } from 'react'
import { Launch, ModelPicker, SampleLink, TestPicker, type LandingProps } from './controls'
import { Illustration } from './art'
import { ProofHeading } from './ProofHeading'
import { Drawing, Skill, Skills } from './Skills'

// The owner previews supply the full illustration registry. The public page
// uses the same controls with their built-in Fold drawings.
export function ProofDrawing(props: ComponentProps<typeof Drawing>) {
  return <Drawing {...props} Illustration={Illustration} />
}

export function ProofSkill(props: ComponentProps<typeof Skill>) {
  return <Skill {...props} Illustration={Illustration} />
}

export function ProofSkills(props: ComponentProps<typeof Skills>) {
  return <Skills {...props} Illustration={Illustration} />
}

export function ProofLaunch(props: LandingProps) {
  return (
    <>
      <div className="launch">
        <ModelPicker {...props} />
        <TestPicker {...props} />
        <Launch {...props} />
      </div>
      <SampleLink {...props} />
    </>
  )
}

export function Proof(props: LandingProps) {
  return (
    <div className="landing proof">
      <ProofHeading />
      <ProofSkills {...props} />
      <ProofLaunch {...props} />
    </div>
  )
}
