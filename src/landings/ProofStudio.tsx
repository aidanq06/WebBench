import type { ComponentType } from 'react'
import { Check } from 'lucide-react'
import { ModelChoice, modelDescription, sizeText } from '../components/ModelName'
import { models } from '../inference'
import { Launch, SampleLink, TestPicker, type LandingProps } from './controls'
import { ProofSkills } from './Proof'
import { ProofHeading } from './ProofHeading'
import { Dial } from './studio/Dial'
import { defaultArt } from './art'
import { Divider } from './motion/Divider'
import { SelectionPanel } from './selection/SelectionPanel'
import { Walkthrough } from './walkthrough/Walkthrough'
import './art/paper-trail.css'

const largestDownload = Math.max(...models.map(model => model.downloadMB))

function Comparison(props: LandingProps) {
  return (
    <div className="studio-models" role="radiogroup" aria-label="Local models">
      <div className="studio-columns" aria-hidden="true">
        <span>Local model</span>
        <span>First download <strong>{sizeText(props.model.downloadMB)}</strong></span>
      </div>
      {models.map(model => (
        <label key={model.id}>
          <input type="radio" name="model" value={model.id} checked={props.model === model}
            aria-label={modelDescription(model)} onChange={() => props.selectModel(model)} />
          <ModelChoice model={model} />
          <span className="studio-scale" aria-hidden="true">
            <span style={{ width: 100 * model.downloadMB / largestDownload + '%' }} />
          </span>
          <span className="studio-size">{sizeText(model.downloadMB)}</span>
          <Check aria-hidden="true" />
        </label>
      ))}
    </div>
  )
}

export function studioWith(Selector: ComponentType<LandingProps>) {
  return function Studio(props: LandingProps) {
    if (props.demo) {
      const withDial = props.demo === 'ribbon' || props.demo === 'outline'
      return <Walkthrough {...props} demo={props.demo} dial={withDial && <Dial {...props} />} />
    }
    const motion = props.motion ?? ((props.art ?? defaultArt) === 'fold' ? 'shuffle' : undefined)
    const skills = props.selectionStudy && props.selectionStudy !== 'original'
      ? <SelectionPanel key={props.selectionStudy} {...props} study={props.selectionStudy} />
      : <ProofSkills {...props} motion={motion} />
    return (
      <div className="landing proof proof-studio proof-compact">
        <ProofHeading />
        <div className="studio-setup" data-motion={motion} data-paused={props.motionPaused || undefined}>
          {skills}
          <div className="studio-panel">
            {props.motion && <Divider motion={props.motion} />}
            <Selector {...props} />
          </div>
        </div>
        <div className="launch studio-launch">
          <TestPicker {...props} />
          <Launch {...props} />
        </div>
        <SampleLink {...props} />
      </div>
    )
  }
}

export const ProofStudio = studioWith(Comparison)
